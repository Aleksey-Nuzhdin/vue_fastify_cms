// Источник правды по ролям: массив-значение + выведенный из него тип.
// Менять роли только здесь — тип UserRole подстроится автоматически,
// рассинхрон значения и типа невозможен.
// superAdmin — «выше админа»: проходит везде, и только он проходит туда,
// где список ACCESS — закрытый из одного 'superAdmin' (см. ACCESS в
// access.constants.shared.ts)
//
// Кураторы — узкие админские роли, у каждой своя зона:
//   contestCurator — заявки конкурса (+ просмотр пользователей)
//   fairCurator    — закреплённая за ним страница в конструкторе (+ файлы)
//   contentCurator — новости, гости, события, справочники программы (+ файлы)
//   seasonCurator  — раздел «Сезон»: смена года конкурса с архивацией данных
//                    (самая разрушительная операция системы, выдаёт роль
//                    только superAdmin)
export const USER_ROLES = ['superAdmin', 'admin', 'user', 'contestCurator', 'fairCurator', 'contentCurator', 'seasonCurator'] as const

export type UserRole = (typeof USER_ROLES)[number]
