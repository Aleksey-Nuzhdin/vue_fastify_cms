import type { I18nPageData } from '../../seeds.types'

// Контент нейтральный: ссылки ведут на существующие роуты ядра или на якоря
// демо-страницы; документы-заглушки '#' редактор заменит в админке
const id = 'footer'
export const data: I18nPageData = {
  ru: {
    id,
    page: "",
    lang: "ru",
    type: "page",
    name: "Подвал",
    data: {
      nav: {
        title: "Навигация",
        links: [
          { url: "/", title: "Главная", blank: false },
          { url: "#home-program", title: "Программа", blank: false },
          { url: "#committee", title: "Комитет", blank: false },
          { url: "/news", title: "Новости", blank: false },
        ]
      },
      festival: {
        title: "Аккаунт",
        links: [
          { url: "/login", title: "Вход", blank: false },
          { url: "/register", title: "Регистрация", blank: false },
          { url: "/profile", title: "Личный кабинет", blank: false },
        ]
      },
      info: {
        title: "Информация",
        links: [
          { url: "#", title: "Политика конфиденциальности", blank: true },
          { url: "#", title: "Пользовательское соглашение", blank: true },
          { url: "#", title: "Политика cookie", blank: true },
        ]
      },
      social: [
        { icon: "vk", url: "#", blank: true },
        { icon: "tg", url: "#", blank: true },
        { icon: "didya_maior", url: "#", blank: true }
      ]
    }
  },
  en: {
    id,
    page: "",
    lang: "en",
    type: "page",
    name: "Footer",
    data: {
      nav: {
        title: "Navigation",
        links: [
          { url: "/", title: "Home", blank: false },
          { url: "#home-program", title: "Program", blank: false },
          { url: "#committee", title: "Committee", blank: false },
          { url: "/news", title: "News", blank: false },
        ]
      },
      festival: {
        title: "Account",
        links: [
          { url: "/login", title: "Log in", blank: false },
          { url: "/register", title: "Register", blank: false },
          { url: "/profile", title: "Account", blank: false },
        ]
      },
      info: {
        title: "Information",
        links: [
          { url: "#", title: "Privacy policy", blank: true },
          { url: "#", title: "Terms of use", blank: true },
          { url: "#", title: "Cookie policy", blank: true },
        ]
      },
      social: [
        { icon: "vk", url: "#", blank: true },
        { icon: "tg", url: "#", blank: true },
        { icon: "didya_maior", url: "#", blank: true }
      ]
    }
  }
}
