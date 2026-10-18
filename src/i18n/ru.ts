/**
 * Русский словарь — источник ключей.
 *
 * Английский словарь обязан содержать ровно те же ключи: это проверяет
 * компилятор (`Record<TranslationKey, string>` в en.ts), поэтому забыть
 * перевести строку не получится — будет ошибка типов.
 *
 * Правила:
 *  - ключи сгруппированы по экрану, а не по типу строки;
 *  - подстановки — в фигурных скобках: `{count}`, `{email}`;
 *  - сюда попадает только то, что видит пользователь. Комментарии в коде
 *    остаются на русском: их читает команда, а не пользователь.
 */
export const ru = {
  // ── Общее ────────────────────────────────────────────────────────────────
  'common.back': '← Назад',
  'common.cancel': 'Остаться',
  'common.soon': 'скоро',
  'common.viewer': 'Пользователь',

  // ── Нижняя навигация ─────────────────────────────────────────────────────
  'tabs.balance': 'Баланс',
  'tabs.analytics': 'Аналитика',
  'tabs.home': 'Главная',
  'tabs.subscriptions': 'Подписки',
  'tabs.profile': 'Профиль',

  // ── Профиль ──────────────────────────────────────────────────────────────
  'profile.title': 'Профиль',
  'profile.status.active': 'Активен',
  'profile.status.unverified': 'Почта не подтверждена',

  'profile.settings.title': 'Настройки',
  'profile.settings.subtitle': 'Категории, валюта, данные',
  'profile.settings.categories': 'Категории расходов и доходов',
  'profile.settings.currency': 'Валюта и формат сумм',
  'profile.settings.theme': 'Тема оформления',
  'profile.settings.export': 'Экспорт данных',
  'profile.settings.about': 'О приложении',
  'profile.settings.language': 'Язык приложения',

  'profile.notifications.title': 'Уведомления',
  'profile.notifications.subtitle': 'Настройка оповещений',
  'profile.notifications.subscriptions': 'О подписках',
  'profile.notifications.analytics': 'Об аналитике',
  'profile.notifications.balance': 'О балансе',
  'profile.notifications.goals': 'О целях',
  'profile.notifications.all': 'Все уведомления приложения',

  'profile.signOut': 'Выйти из аккаунта',
  'profile.signOut.pending': 'Выходим…',
  'profile.signOut.hint': 'Завершить сессию и выйти',
  'profile.signOut.confirmTitle': 'Выйти из аккаунта?',
  'profile.signOut.confirmText': 'Сессия завершится, придётся входить заново.',
  'profile.signOut.confirmAction': 'Выйти',

  // ── Вход ─────────────────────────────────────────────────────────────────
  'signIn.tagline': 'Подписки, расходы и цели — в одном месте',
  'signIn.emailLabel': 'Email',
  'signIn.passwordLabel': 'Пароль',
  'signIn.passwordPlaceholder': 'Минимум 6 символов',
  'signIn.forgot': 'Забыли пароль?',
  'signIn.forgotPending': 'Отправляем…',
  'signIn.submit': 'Войти',
  'signIn.divider': 'или',
  'signIn.google': 'Войти через Google',
  'signIn.noAccount': 'Нет аккаунта?',
  'signIn.createAccount': 'Создать аккаунт',
  'signIn.legal':
    'Продолжая, вы соглашаетесь с условиями использования и политикой конфиденциальности.',
  'signIn.error.emptyFields': 'Введите email и пароль.',
  'signIn.error.emailRequired': 'Введите email — на него придёт письмо для сброса пароля.',
  'signIn.resetSent': 'Письмо для сброса пароля отправлено на {email}.',
  'signIn.firebaseMissing.title': 'Проект ещё не подключён к Firebase',
  'signIn.firebaseMissing.text':
    'Заполните `.env` по образцу `.env.example` и добавьте `google-services.json` — пошаговая инструкция в docs/00-setup-windows.md.',

  // ── Регистрация ──────────────────────────────────────────────────────────
  'signUp.title': 'Создать аккаунт',
  'signUp.subtitle': 'На указанную почту придёт письмо со ссылкой подтверждения.',
  'signUp.nameLabel': 'Имя',
  'signUp.namePlaceholder': 'Как к вам обращаться',
  'signUp.emailLabel': 'Email',
  'signUp.passwordLabel': 'Пароль',
  'signUp.passwordPlaceholder': 'Минимум {count} символов',
  'signUp.confirmLabel': 'Повторите пароль',
  'signUp.confirmPlaceholder': 'Ещё раз',
  'signUp.submit': 'Создать аккаунт',
  'signUp.hasAccount': 'Уже есть аккаунт?',
  'signUp.signIn': 'Войти',
  'signUp.error.emailEmpty': 'Введите адрес почты.',
  'signUp.error.emailInvalid': 'Проверьте адрес почты — он выглядит некорректно.',
  'signUp.error.passwordShort': 'Пароль должен быть не короче {count} символов.',
  'signUp.error.passwordMismatch': 'Пароли не совпадают.',

  // ── Подтверждение почты ──────────────────────────────────────────────────
  'verify.title': 'Подтвердите почту',
  'verify.subtitle':
    'Мы отправили письмо со ссылкой на {email}. Откройте его и перейдите по ссылке — экран обновится автоматически.',
  'verify.emailFallback': 'вашу почту',
  'verify.notVerified': 'Почта пока не подтверждена. Откройте письмо и перейдите по ссылке.',
  'verify.resent': 'Письмо отправлено повторно. Проверьте входящие и папку «Спам».',
  'verify.offline':
    'Не удалось проверить статус: нет связи с Firebase. Проверьте интернет — как только связь появится, экран обновится сам.',
  'verify.check': 'Я подтвердил почту',
  'verify.resend': 'Отправить письмо ещё раз',
  'verify.resendCooldown': 'Отправить письмо ещё раз ({seconds} с)',
  'verify.hint':
    'Письма нет? Проверьте папку «Спам». Ссылка действует ограниченное время — если она устарела, отправьте письмо повторно.',
  'verify.signOut': 'Выйти из аккаунта',

  // ── Экран «страница не найдена» ──────────────────────────────────────────
  'notFound.title': 'Страница не найдена',
  'notFound.subtitle': 'Такого маршрута в приложении нет.',
  'notFound.home': 'На главную',

  // ── Ошибки Firebase ──────────────────────────────────────────────────────
  'errors.emailInUse': 'Этот email уже зарегистрирован. Войдите или восстановите пароль.',
  'errors.invalidEmail': 'Проверьте адрес почты — он выглядит некорректно.',
  'errors.emailRequired': 'Введите адрес почты.',
  'errors.weakPassword': 'Слишком простой пароль: нужно минимум 6 символов.',
  'errors.passwordRequired': 'Введите пароль.',
  'errors.invalidCredential': 'Неверный email или пароль.',
  'errors.userDisabled': 'Этот аккаунт заблокирован.',
  'errors.tooManyRequests': 'Слишком много попыток. Подождите несколько минут и попробуйте снова.',
  'errors.network': 'Нет соединения с интернетом. Проверьте сеть и попробуйте снова.',
  'errors.providerDisabled': 'Этот способ входа выключен в настройках проекта Firebase.',
  'errors.recentLogin': 'Нужно войти заново, чтобы выполнить это действие.',
  'errors.internal': 'Внутренняя ошибка Firebase. Попробуйте ещё раз.',
  'errors.unknown': 'Не получилось. Попробуйте ещё раз.',

  // ── Пресеты: категории расходов ──────────────────────────────────────────
  //
  // Названия пресетов хранятся в базе КЛЮЧОМ (`presetKey`), а переводятся при
  // отрисовке. Иначе категория, созданная на русском, осталась бы русской
  // после переключения языка. Пользовательские категории не переводятся
  // никогда — это его собственный текст.
  'category.food': 'Еда',
  'category.transport': 'Транспорт',
  'category.entertainment': 'Развлечения',
  'category.housing': 'Жильё',
  'category.health': 'Здоровье',
  'category.mobile': 'Связь',
  'category.clothes': 'Одежда',
  'category.other': 'Прочее',

  // ── Пресеты: источники дохода ────────────────────────────────────────────
  'income.salary': 'Зарплата',
  'income.freelance': 'Фриланс',
  'income.gift': 'Подарки',
  'income.interest': 'Проценты и вклады',
  'income.cashback': 'Кэшбэк',
  'income.other': 'Другое',

  // ── Пресеты: валюты ──────────────────────────────────────────────────────
  'currency.BYN': 'Белорусский рубль',
  'currency.USD': 'Доллар США',
  'currency.EUR': 'Евро',
  'currency.RUB': 'Российский рубль',
  'currency.PLN': 'Польский злотый',
  'currency.KZT': 'Казахстанский тенге',
  'currency.UAH': 'Украинская гривна',
  'currency.GEL': 'Грузинский лари',
} as const;

export type TranslationKey = keyof typeof ru;
