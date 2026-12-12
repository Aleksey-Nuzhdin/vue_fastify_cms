import type { I18nPageData } from '../../seeds.types'

const id = 'header'
export const data: I18nPageData = {
  ru: {
    id,
    page: "",
    lang: "ru",
    type: "page",
    name: "Шапка",
    data: {
      sections: [
        { link: "#home-baner", title: "банер" },
        { link: "#home-program", title: "программа" },
        { link: "#committee", title: "Комитет" },
        { link: "/news", title: "Новости" },
      ]
    }
  },
  en: {
    id,
    page:"",
    lang: "en",
    type: "page",
    name: "Header",
    data: {
      sections: [
        { link: "#home-baner", title: "Baner" },
        { link: "#section", title: "Sections" },
        { link: "#committee", title: "Committee" },
        { link: "/news", title: "News" },
      ]
    }
  }
}
