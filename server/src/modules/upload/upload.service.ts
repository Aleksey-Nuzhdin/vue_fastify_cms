import { join, dirname } from 'path'
import { fsStorageService } from 'src/services/fsStorage.service'

import type { FastifyBaseLogger } from 'fastify'

const MIN_IMAGE_SIZE = 100
export function createUploadService(log: FastifyBaseLogger) {
  const fsStorage = fsStorageService()

  return{
    async getImage(filePath:string, width?:number, height?:number) {   
      //Если размеры не заданы возвращаем исходник
      if( !width && !height ) return filePath
      //Если одно из размеров не задано, делаем его не важным прировняв к MIN_IMAGE_SIZE
      if( !width || width < MIN_IMAGE_SIZE ) width = MIN_IMAGE_SIZE
      if( !height || height < MIN_IMAGE_SIZE ) height = MIN_IMAGE_SIZE

      const sizeList = await fsStorage.getImageSizeListSort(filePath)
      // sizeList не может быть пустым, в getImageSizeListSort есть фикс, 
      // И самы большой размер, должен быть от оригинала
      // но если что-то сломалось, то отдаём исходник
      if(sizeList.length === 0) return filePath
      
      //Если все доступные размеры меньше отдаём исходинк
      const maxSize = sizeList[sizeList.length - 1]
      if(width >= maxSize.width || height >= maxSize.height){
        //если будет много запросов, то стоит сделать кэш размеров
        //чтобы постоянно не читать metadata файла
        fsStorage.ensureBaseSize(filePath, maxSize)
          .catch(err => log.warn({ err, filePath }, 'ensureBaseSize failed'))
        return filePath
      }


      //Ищем подходящее изображение
      //т.к. список соритрованный идём от меньшего к большему
      let returnSize = maxSize
      for(const size of sizeList) {
        if( size.width < width || size.height < height ) continue
        returnSize = size
        break
      }
      
      //возвращаем самый подходящий
      const returnPath = join(dirname(filePath), `${returnSize.width}x${returnSize.height}.webp`)
      //генерируем новый если размер
      setImmediate(() => {
         //Чтобы не создавать бесконенчо малые изображение
        if(width >= MIN_IMAGE_SIZE && height >= MIN_IMAGE_SIZE){
          //Берём процентную разницу в размерах
          const difProcentWidth = 1 - (width / returnSize.width)
          const difProcentHeight = 1 - (height / returnSize.height)
          //Если откланение слишком большее создаем новое изображение
          if(difProcentWidth > 0.2 && difProcentHeight > 0.2){
            //Получаем новые размеры
            const difProcent = Math.min(difProcentWidth, difProcentHeight)
            const newWidth = Math.floor( returnSize.width * (1 - difProcent) )
            const newHeight =  Math.floor( returnSize.height * (1 - difProcent) )



            fsStorage.createNewImageSize(filePath, newWidth+5, newHeight+5)
              .then(async (newSize) => {
                //null — заказ отброшен, все воркеры заняты
                if (!newSize) {
                  log.debug({ filePath, width: newWidth, height: newHeight }, 'image resize skipped: worker limit reached')
                  return
                }

                //список мог измениться, пока работал воркер — читаем заново
                const freshList = await fsStorage.getImageSizeListSort(filePath)
                const indexSize = freshList.findIndex(s => s.width === newSize.width && s.height === newSize.height)
                //нужны два размера ниже нового
                if (indexSize < 2) return

                //если размер через один вниз всё ещё близок — промежуточный лишний
                const prevSize = freshList[indexSize - 2]
                if (1 - prevSize.width / newSize.width >= 0.2) return
                if (1 - prevSize.height / newSize.height >= 0.2) return

                const deleteSize = freshList[indexSize - 1]
                const deletePath = join(dirname(filePath), `${deleteSize.width}x${deleteSize.height}.webp`)
                await fsStorage.deleteImageSize(deletePath)
              })
              .catch(err => log.warn({ err, filePath, width: newWidth, height: newHeight }, 'background image resize failed'))
          }
        }
      })
      

      return returnPath
    }
  }
}

export type UploadService = ReturnType<typeof createUploadService>