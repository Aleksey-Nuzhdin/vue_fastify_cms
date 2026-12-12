import type { I18nPageData } from '../../../seeds.types'

const id = 'news'

// В CMS лежит только «обвязка» страницы — заголовок и якорь секции.
// Самих новостей здесь нет: они в коллекции news, редактируются в /admin/news.
export const data: I18nPageData = {
  ru: {
    id,
    lang: "ru",
    type: "page",
    page: "news",
    name: "Новости",
    data: {
      title: "Новости",
      id: "news",
    }
  },
  en: {
    id,
    lang: "en",
    type: "page",
    page: "news",
    name: "News",
    data: {
      title: "News",
      id: "news",
    }
  }
}
