import { join, dirname, basename } from 'path'
import { fileURLToPath } from 'url'
import { mkdir, unlink, readdir, rmdir, copyFile, rm, rename } from 'fs/promises'
import { createWriteStream } from 'fs'
import { pipeline } from 'stream/promises'
import { randomUUID } from 'crypto'
import { Worker } from 'worker_threads'

import sharp from 'sharp'
import { parseFileName } from '../common/utils/files.utils'

import type { MultipartFile } from "@fastify/multipart"

const isProd = process.env.NODE_ENV === 'production'

// ES modules замена для __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const defaultPath = join(__dirname, '..', '..', isProd ? 'app/public' : 'public', 'upload')

//Имя производного размера: 100x75.webp — единственный источник правды.
//По нему собирается список размеров и по нему же разрешается удаление.
const IMAGE_SIZE_FILE = /^(\d+)x(\d+)\.webp$/

//Потолок на одну генерацию размера: обычный ресайз укладывается в доли секунды,
//поэтому всё, что дольше — это зависший воркер, а не медленный.
const RESIZE_TIMEOUT_MS = 30_000

//Сколько воркеров sharp может жить одновременно. Каждый — отдельный поток
//со своим libvips, поэтому потолок низкий: генерация фоновая и никого не ждёт.
const MAX_PARALLEL_RESIZE = 2
let activeResizeCount = 0

//Насколько размеры должны разойтись, чтобы считаться разными
//0.2 => 20% => 100 и 110 одинковые, 100 и 130 разные.
const RESIZE_CLOSE_PERCENT = 0.2

async function saveFile(file: MultipartFile, path: string) {
  const folderChunkName = new Date().toISOString().split('T')[0] //yyyy-mm-dd
  const { extension } = parseFileName(file.filename)

  const uuid = randomUUID()
  const savedFileName = `${uuid}${extension ? '.' : ''}${extension}`
  const folderPath = join(defaultPath, path, folderChunkName)

  await mkdir(folderPath, { recursive: true })
  await pipeline(file.file, createWriteStream(join(folderPath, savedFileName)))

  return { uuidFileName: savedFileName, folderPath: join('/upload/', path, folderChunkName) }
}

const webpOptions: sharp.WebpOptions = {
  quality: 80,
}

export type SaveFileOptions = {
  //Потолок стороны картинки: больше — ужимаем с сохранением пропорций,
  //меньше — не трогаем. Не задан — сохраняем как есть (админский storage)
  maxSide?: number
}

async function saveImage(file: MultipartFile, path: string, options: SaveFileOptions = {}) {
  const folderChunkName = new Date().toISOString().split('T')[0] //yyyy-mm-dd

  const uuid = randomUUID()
  const savedFileName = 'original.webp'
  const folderPath = join(defaultPath, path, folderChunkName, uuid)

  await mkdir(folderPath, { recursive: true })

  //Ресайз в том же проходе, что и перевод в webp: одно кодирование вместо двух
  const transform = sharp()
  if (options.maxSide) {
    transform.resize(options.maxSide, options.maxSide, { fit: 'inside', withoutEnlargement: true })
  }

  await pipeline(file.file, transform.webp(webpOptions), createWriteStream(join(folderPath, savedFileName)))

  const fullPath = join(folderPath, savedFileName)

  const { width, height } = await sharp(fullPath).metadata()

  await copyFile(fullPath, join(folderPath, `${width}x${height}.webp`))

  return { uuidFileName:savedFileName, folderPath:join('/upload/',path, folderChunkName, uuid) }
}



type ResizeTask = {
  width: number
  height: number
  promise: Promise<{ width: number; height: number }>
}

//Что сейчас генерируется, сгруппировано по картинке
const resizeInProgress = new Map<string, ResizeTask[]>()

//Размер считается уже заказанным, если для этой картинки генерируется что-то
//в пределах 20% от него. Сравнение по полосе, а не точное: иначе перебор
//width по единице занимал бы все слоты почти одинаковыми размерами
function findCloseResize(imagePath: string, width: number, height: number) {
  const taskList = resizeInProgress.get(imagePath)
  if (!taskList) return null

  return taskList.find(task =>
    Math.abs(1 - task.width / width) < RESIZE_CLOSE_PERCENT &&
    Math.abs(1 - task.height / height) < RESIZE_CLOSE_PERCENT
  ) ?? null
}

export function fsStorageService() {

  return {
    async ensureBaseSize(imagePath: string, maxSize?:{ width: number; height: number }) {
      //самолечение, если что-то пошло не так при первой загрузке файла.
      //создаём оригинальный размер, для дальнейшей работы
      const folderPath = join(defaultPath, imagePath.replace('original.webp', ''))
      const originalPath = join(folderPath, 'original.webp')
      const tempPath = join(folderPath, `_temp_${randomUUID()}.webp`)

      try {
        const { width, height } = await sharp(originalPath).metadata()
        if (!width || !height) return null
        //если оригинал больше чем maxSize, то создаём новый WxH.webp 
        if( maxSize && (width <= maxSize.width && height <= maxSize.height) ) return { width, height }

        await copyFile(originalPath, tempPath)
        await rename(tempPath, join(folderPath, `${width}x${height}.webp`))

        return { width, height }
      } catch {
        await unlink(tempPath).catch(() => {})
        return null
      }
    },
    
    async getImageSizeListSort(imagePath: string) {
      const folderPath = join(defaultPath, imagePath.replace('original.webp', ''))
      const files = await readdir(folderPath).catch(() => ['fake'])
      if(files.length === 0) return []
      //original.webp и _temp_* отсеиваются сами — они не подходят под шаблон
      const sizeList = files
        .map(f => f.match(IMAGE_SIZE_FILE))
        .filter(m => m !== null)
        .map(m => ({
          width: +m[1],
          height: +m[2],
        }))

      if (sizeList.length === 0) {
        const baseSize = await this.ensureBaseSize(imagePath)
        return baseSize ? [baseSize] : []
      }

      return sizeList.sort((a,b) => a.width - b.width)
    },

    async createNewImageSize(imagePath: string, width: number, height: number) {
      const closeResize = findCloseResize(imagePath, width, height)
      if (closeResize) return closeResize.promise

      //Ответ пользователю от этой работы не зависит — он уже ушёл с диска.
      //Поэтому лишние заказы не копим в очереди, а отбрасываем: размер закажут
      //следующие запросы, когда воркеры освободятся
      if (activeResizeCount >= MAX_PARALLEL_RESIZE) return null

      activeResizeCount++

      const promise = (async () => {
        const originalPath = join(defaultPath, imagePath)
        const folderPath = dirname(originalPath)
        const tempOutputPath = join(folderPath, `_temp_${width}x${height}.webp`)
        const workerPath = join(__dirname,  isProd ?  '/services/imageResize.worker.js': 'imageResize.worker.ts' )
        // const workerPath = join(__dirname,  'imageResize.worker.js')

        try {
          const { width: actualW, height: actualH } = await new Promise<{ width: number; height: number }>((resolve, reject) => {
            const worker = new Worker(workerPath, {
              workerData: { inputPath: originalPath, outputPath: tempOutputPath, width, height },
              ...(isProd ? {} : { execArgv: ['--import', 'tsx'] }),
            })

            //Воркер может зависнуть — тогда не придёт ни message, ни exit
            const timer = setTimeout(() => {
              worker.terminate().catch(() => {})
              reject(new Error(`imageResize worker timeout: ${imagePath} ${width}x${height}`))
            }, RESIZE_TIMEOUT_MS)

            worker.on('message', (msg) => {
              clearTimeout(timer)
              if (msg.error) reject(new Error(msg.error))
              else resolve(msg)
            })
            worker.on('error', (err) => {
              clearTimeout(timer)
              reject(err)
            })
            //Воркер мог умереть молча (например, по нехватке памяти).
            //Без этого промис не завершится никогда и ключ навсегда застрянет в resizeInProgress
            worker.on('exit', (code) => {
              clearTimeout(timer)
              reject(new Error(`imageResize worker exited with code ${code}`))
            })
          })

          const finalPath = join(folderPath, `${actualW}x${actualH}.webp`)
          await copyFile(tempOutputPath, finalPath)
          await unlink(tempOutputPath)

          return { width: actualW, height: actualH }
        } catch (err) {
          //После обрыва остаётся недописанный _temp_ — убираем, иначе он копится в папке
          await unlink(tempOutputPath).catch(() => {})
          throw err
        }
      })()
        .finally(() => {
          activeResizeCount--

          const taskList = (resizeInProgress.get(imagePath) ?? []).filter(task => task.promise !== promise)
          if (taskList.length) resizeInProgress.set(imagePath, taskList)
          else resizeInProgress.delete(imagePath)
        })

      resizeInProgress.set(imagePath, [
        ...(resizeInProgress.get(imagePath) ?? []),
        { width, height, promise },
      ])

      return promise
    },

    //Удаляет один производный размер WxH.webp — оригинал и папку картинки не трогает,
    //этим занимаются deleteFile и deleteFolder.
    //Зовётся только из вытеснения: после создания нового размера убирает соседа,
    //оказавшегося ближе 20%, иначе перебор width плодит файлы тысячами.
    //Путь собирает вызывающий, поэтому проверяем, что не вышли за пределы
    //хранилища и что имя — действительно имя размера.
    async deleteImageSize(imagePath: string) {
      const fullPath = join(defaultPath, imagePath)

      if (!fullPath.startsWith(defaultPath)) return
      if (!IMAGE_SIZE_FILE.test(basename(fullPath))) return

      await unlink(fullPath).catch(() => {})
    },

    async saveFileInFs(file:MultipartFile, path?:string, options?: SaveFileOptions){
      const isImage = file.mimetype.startsWith('image/')
      if (isImage) {
        return saveImage(file, path ?? 'images', options)
      }
      return saveFile(file, path ?? 'files')
    },

    async replaceFile(file: MultipartFile, relativePath: string) {
      const isImage = relativePath.startsWith('/upload/images')
      const cleanPath = relativePath.replace(/^\/upload\//, '/')
      const fullPath = join(defaultPath, cleanPath)
      const folderPath = dirname(fullPath)

      await mkdir(folderPath, { recursive: true })

      if(isImage) {
        // Перезаписываем original.webp через sharp
        await pipeline(file.file, sharp().webp(webpOptions), createWriteStream(fullPath))

        // Удаляем все старые копии WxH.webp
        const files = await readdir(folderPath).catch(() => [])
        for(const f of files) {
          if(!f.startsWith('original') && !f.startsWith('_temp_')) {
            await unlink(join(folderPath, f)).catch(() => {})
          }
        }

        // Создаём начальную копию с размерами нового оригинала
        const { width, height } = await sharp(fullPath).metadata()
        await copyFile(fullPath, join(folderPath, `${width}x${height}.webp`))
      } else {
        await pipeline(file.file, createWriteStream(fullPath))
      }
    },

    async deleteFile(relativePath:string) {
      const isImage = relativePath.startsWith('/upload/images')

      const cleanPath = relativePath.replace(/^\/upload\//, '/')
      const fullPath = join(defaultPath, cleanPath)

      if(isImage){
        const removeDir = dirname(fullPath)
        await rm(removeDir, { recursive: true }).catch(() => {})
      }else{
        await unlink(fullPath).catch(() => {})  // игнорируем если файла нет
      }

      // Удаляем папку если пустая
      let folderPath = isImage ?  dirname(dirname(fullPath)) : dirname(fullPath)

      // Не удаляем корневую папку upload
      if (folderPath === defaultPath) return

      while (folderPath !== defaultPath && folderPath.startsWith(defaultPath)) {
        const files = await readdir(folderPath).catch(() => ['fake'])

        if (files.length === 0) {
          await rmdir(folderPath).catch(() => {})
          folderPath = dirname(folderPath)  // поднимаемся выше
        } else {
          break  // папка не пустая — стоп
        }
      }
    },
    
    async deleteFolder(relativePath:string) {
      const cleanPath = relativePath.replace(/^\/upload\//, '/')
      const fullPath = join(defaultPath, cleanPath)

      if (!fullPath.startsWith(defaultPath) || fullPath === defaultPath) return

      await rm(fullPath, { recursive: true }).catch(() => {})

      // Удаляем пустые родительские папки
      let folderPath = dirname(fullPath)
      while (folderPath !== defaultPath && folderPath.startsWith(defaultPath)) {
        const files = await readdir(folderPath).catch(() => ['fake'])

        if (files.length === 0) {
          await rmdir(folderPath).catch(() => {})
          folderPath = dirname(folderPath)
        } else {
          break
        }
      }
    }
  }
}