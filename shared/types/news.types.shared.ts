import type { Lang, LocalizedString } from './form'

// Изображение новости. Объект, а не строка: в форме это элемент массива
// (type: 'array' + arrayItem), а такой элемент всегда объект — общая конвенция
// array-полей форм. Отдельного поля-обложки нет: images[0] и есть
// обложка карточки, весь массив — слайдер на подстранице.
export interface NewsImage {
  image: string
}

// Документ коллекции news.
//
// _id — ObjectId, им админка адресует update/delete.
// id  — человекочитаемый ключ, им адресуется публичный URL /news/:id.
// Та же пара, что у коллекций content и formConfigs.
//
// Локализованные поля хранят { ru, en } внутри себя, а не двумя языковыми
// документами, как CMS-секции: новость нельзя завести, забыв второй язык.
export interface NewsBase<IdType = string> {
  _id: IdType
  id: string
  images: NewsImage[]
  publishedAt: string         // 'DD.MM.YYYY' — см. common/utils/publishDate.ts
  readTime: number            // минуты, вписывает редактор; 0 — плашку не рисуем
  isShow: boolean             // скрыть, не удаляя — независимо от даты
  title: LocalizedString      // один и тот же в карточке и в h1 подстраницы
  description: LocalizedString // анонс в карточке списка и на главной
  text: LocalizedString       // HTML из quill, только на подстранице
}

// Что уходит на публичные страницы: перевод уже выбран по ?lang,
// служебные поля (_id, isShow) не отдаются
export interface NewsPublic {
  id: string
  images: NewsImage[]
  publishedAt: string
  readTime: number
  title: string
  description: string
  text: string
}

export interface GetNewsQuery {
  lang?: Lang
  skip?: number
  limit?: number
}

export interface ResponseNewsList {
  news: NewsPublic[]
  count: number               // сколько всего опубликованных — под «Показать ещё»
}

// Админка работает с полным документом (оба языка сразу).
// На сервере IdType — ObjectId, на клиенте после сериализации — string.
export interface ResponseNewsAdminList<IdType = string> {
  news: NewsBase<IdType>[]
  count: number
}

export interface CreateNewsDto {
  id?: string                 // не задан — соберётся транслитерацией из title.ru
  images: NewsImage[]
  publishedAt: string
  readTime: number
  isShow: boolean
  title: LocalizedString
  description: LocalizedString
  text: LocalizedString
}

export interface UpdateNewsDto extends Partial<CreateNewsDto> {}
