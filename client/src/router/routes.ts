import type { RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/modules/auth'
import { ADMIN_SECTIONS } from '@/modules/admin/admin.sections'

export const routes: RouteRecordRaw[] = [
  // Публичные
  {
    path: '',
    name: 'home',
    component: () => import('@/modules/public/pages/Home/HomePage.vue'),
    meta: { guest: true, layout: 'default', title: 'router.home' },
  },
  {
    // :id — slug страницы в коллекции pages (задаёт редактор в админке
    // конструктора). Реестра направлений нет: неизвестный slug отдаёт пустой
    // список секций, и страница показывает 404
    path: '/directions/:id',
    name: 'direction',
    component: () => import('@/modules/page-builder/pages/BuilderPage.vue'),
    // variant — семейство страниц конструктора, из него BuilderPage берёт список
    // разрешённых типов блоков (modules/page-builder/variants)
    meta: { guest: true, layout: 'default', title: 'router.directions', variant: 'directions' },
  },
  {
    // Публичный архив прошедших сезонов, адресуется годом. Главная страница
    // года — обычная страница конструктора (slug = год, family 'archive').
    // Паттерн (:year(\d{4})) зашит в роут: /archive/20a5 не матчится и уходит
    // в 404 ещё до запроса
    path: '/archive/:year(\\d{4})',
    name: 'archive-year',
    component: () => import('@/modules/page-builder/pages/BuilderPage.vue'),
    // variant — семейство страниц конструктора: фильтр блоков ARCHIVE_BLOCKS
    meta: { guest: true, layout: 'default', title: 'router.archive', variant: 'archive' },
  },
  {
    path: '/news',
    name: 'news',
    component: () => import('@/modules/news/pages/NewsPage.vue'),
    meta: { guest: true, layout: 'default', title: 'router.news' },
  },
  {
    // :id — публичный человекочитаемый ключ новости, не ObjectId
    path: '/news/:id',
    name: 'news-item',
    component: () => import('@/modules/news/pages/NewsItemPage.vue'),
    meta: { guest: true, layout: 'default', title: 'router.news' },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/modules/auth/pages/LoginPage.vue'),
    meta: { guest: true, layout: 'auth', title: 'auth.login.title', theme:"accent" },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/modules/auth/pages/Registration.vue'),
    meta: { guest: true, layout: 'auth', title: 'router.register', theme:"primary"  },
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: () => import('@/modules/auth/pages/ForgotPassword.vue'),
    meta: { guest: true, layout: 'auth', title: 'auth.forgot.title',  theme:"accent"  },
  },

  // Требуют авторизации
  {
    path: '',
    meta: { layout: 'profile' },
    // component: () => import('@/modules/profile/components/ProfileLayout.vue'),
    children: [
      {
        path: '/profile',
        name: 'profile',
        component: () => import('@/modules/profile/pages/ProfilePage.vue'),
        meta: { auth: true, title: 'nav.profile' },
        children:[]
      },
      {
        path: '',
        children: [{
            path:'',
            name: 'profile-reports-layout',
            component: () => import('@/modules/profile/components/ProfileReportsLayout.vue'),
            children:[{
              path: '/profile/reports',
              name: 'profile-report-list',
              component: () => import('@/modules/profile/pages/ProfileReportsPage.vue'),
              meta: { auth: true,  title: 'Мои доклады' },
            },{
              path: '/profile/reports/create',
              name: 'profile-report-create',
              component: () => import('@/modules/profile/pages/ProfileReportCreatePage.vue'),
              meta: { auth: true,  title: 'Создание доклада' },
            }]
          },{
            path: '/profile/reports/view/:idReport',
            name: 'profile-report-view',
            component: () => import('@/modules/profile/pages/ProfileReportViewPage.vue'),
            meta: { auth: true, title: 'Просмотр доклада' },
          },{
            path: '/profile/reports/edit/:idReport',
            name: 'profile-report-edit',
            component: () => import('@/modules/profile/pages/ProfileReportEditPage.vue'),
            meta: { auth: true, title: 'Просмотр доклада' },
          }
        ]
      }
    ],
  },
  {
    path: '',
    name: 'admin-layout',
    component: () => import('@/modules/admin/components/AdminPageLayout.vue'),
    // roleRedirect наследуется детьми, у которых нет своего: терминальный фолбэк для
    // всех, кого админка не приняла — профилю роли не нужны, цепочка отказов обрывается
    meta: { auth: true, layout: 'admin', access: 'admin:panel', roleRedirect:{ name:'profile'} },
    children:[{
      // Вход в админку — первый доступный раздел: у кураторов он разный.
      // beforeEnter, а не redirect: redirect считается до глобального гарда,
      // когда при прямом заходе на /admin пользователь ещё не загружен.
      // Компонент не рендерится никогда — роут всегда уводит дальше
      path: '/admin',
      name: 'admin',
      component: () => import('@/modules/admin/components/AdminPageLayout.vue'),
      beforeEnter: () => {
        const authStore = useAuthStore()
        const section = ADMIN_SECTIONS.find(item => authStore.can(item.access))
        return section ? { name: section.name } : { name: 'profile' }
      },
    },{
      path: '/admin/pages-data',
      name: 'admin-pages-data',
      component: () => import('@/modules/admin/pages-data/pages/AdminPagesDataPage.vue'),
      meta: { title: 'nav.pagesData', access: 'pagesData:write', roleRedirect: { name: 'admin' } },
    },{
      // Конструктор страниц (коллекция pages): манифест секций + содержимое
      // блоков; меню и роут открывает один ключ
      path: '/admin/pages',
      name: 'admin-pages',
      component: () => import('@/modules/admin/pages/pages/AdminPagesPage.vue'),
      meta: { title: 'nav.pages', access: 'pages:panel', roleRedirect: { name: 'admin' } },
    },{
      // Справочники (type: 'content'): списки для селектов и фильтров
      path: '/admin/lists',
      name: 'admin-lists',
      component: () => import('@/modules/admin/lists/pages/AdminListsPage.vue'),
      meta: { title: 'nav.lists', access: 'lists:panel', roleRedirect: { name: 'admin' } },
    },{
      path: '/admin/news',
      name: 'admin-news',
      component: () => import('@/modules/admin/news/pages/AdminNewsPage.vue'),
      meta: { title: 'nav.news', access: 'news:write', roleRedirect: { name: 'admin' } },
    },{
      path: '/admin/files',
      name: 'admin-files',
      component: () => import('@/modules/admin/files/pages/AdminFilesPage.vue'),
      meta: { title: 'nav.files', access: 'storage:read', roleRedirect: { name: 'admin' }  },

    },{
      path: '/admin/reports',
      name: 'admin-reports',
      component: () => import('@/modules/admin/reports/pages/AdminReportsPage.vue'),
      meta: { title: 'Доклады', access: 'reports:panel', roleRedirect: { name: 'admin' } },
    },{
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('@/modules/admin/users/pages/AdminUsersPage.vue'),
      // users:read — ключ меню; список грузится reader-роутом, запись режет сервер
      meta: { title: 'nav.users', access: 'users:read', roleRedirect: { name: 'admin' } },
    },{
      // Смена сезона конкурса: архивация активных данных + восстановление
      // архива целевого года. Раздел открыт по season:panel, но кнопки смены —
      // season:manage (superAdmin и seasonCurator, admin не проходит)
      path: '/admin/season',
      name: 'admin-season',
      component: () => import('@/modules/admin/season/pages/AdminSeasonsPage.vue'),
      meta: { title: 'nav.season', access: 'season:panel', roleRedirect: { name: 'admin' } },
    }]
  },
  {
    path: '/test',
    name: 'testPage',
    component: () => import('@/modules/testPage/page/TestPage.vue'),
    meta: { auth: true, layout: 'default', access: 'dev:sandbox', title: 'Тест' },
  },
  {
    path: '/guard',
    name: 'guardSuper',
    component: () => import('@/pages/GuardPage.vue'),
    meta: { auth: true, layout: 'default', access: 'dev:sandbox', title: 'Guard' },
  },

  // // Только для админа/менеджера
  // {
  //   path: '/users',
  //   name: 'users',
  //   component: () => import('@/modules/users/pages/UsersPage.vue'),
  //   meta: { auth: true, roles: ['admin', 'manager'] },
  // },
  // {
  //   path: '/users/:id',
  //   name: 'user-detail',
  //   component: () => import('@/modules/users/pages/UserDetailPage.vue'),
  //   meta: { auth: true, roles: ['admin', 'manager'] },
  // },

  // // Только для админа
  // {
  //   path: '/settings',
  //   name: 'settings',
  //   component: () => import('@/pages/SettingsPage.vue'),
  //   meta: { auth: true, roles: ['admin'] },
  // },

  // 404
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/pages/404Page.vue'),
    meta: { title: 'notFound.title', layout: 'blank' },
  },
]
