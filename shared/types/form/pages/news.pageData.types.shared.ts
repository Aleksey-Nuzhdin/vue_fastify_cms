import type { PageData } from '../form.types.shared'

// Обвязка страницы новостей: заголовок и якорь секции.
// Самого списка новостей в CMS нет — он в коллекции news
// (NewsPublic в shared/types/news.types.shared.ts), редактируется в /admin/news.
export type NewsPageData = {
  title: string
  id: string
}

export type NewsData = PageData<NewsPageData>
