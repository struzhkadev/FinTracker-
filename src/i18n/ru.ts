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
  'common.backA11y': 'Назад',
  // «Отмена» — выход из диалога без действия, «Остаться» — ответ на
  // «Выйти из аккаунта?». Это разные кнопки, поэтому и ключи разные.
  'common.cancel': 'Отмена',
  'common.done': 'Готово',
  'common.save': 'Сохранить',
  'common.stay': 'Остаться',
  'common.close': 'Закрыть',
  'common.gotIt': 'Понятно',
  'stateScreen.back': 'Вернуться',
  'common.soon': 'скоро',
  'common.viewer': 'Пользователь',
  'common.goals': 'Цели',
  'common.comment': 'Комментарий',
  'common.when': 'Когда',
  'common.saving': 'Сохраняем…',
  'common.saveError': 'Не удалось сохранить запись.',
  'common.saveErrorTitle': 'Запись не сохранена',
  'date.today': 'Сегодня',
  'date.yesterday': 'Вчера',
  'date.beforeYesterday': 'Позавчера',

  // ── Календарь ────────────────────────────────────────────────────────────
  'calendar.close': 'Закрыть календарь',
  'calendar.prev': 'Предыдущий месяц',
  'calendar.next': 'Следующий месяц',
  'calendar.selected': 'Выбрано: {date}',

  // ── Форма записи ─────────────────────────────────────────────────────────
  'entry.customSource': 'Свой источник',
  'entry.customSourceShort': 'Свой',
  'entry.openCategories': 'Открыть категории',
  'entry.sourceNamePlaceholder': 'Название источника',
  'entry.pickDate': 'Выбрать дату в календаре',
  'entry.otherDate': 'Другая дата',
  'entry.otherDateChip': '📅 Другая дата',
  'entry.loadingCategories': 'Загружаем список…',
  'entry.errorAmountTooBig': 'Слишком большая сумма: максимум {amount}.',
  'entry.errorCategoryTooLong':
    'Название категории длиннее {limit} символов — сервер такую запись не примет.',
  'entry.exitTitle': 'Выйти без сохранения?',
  'entry.exitText': 'Данные не сохранятся.',
  'entry.exitConfirm': 'Выйти',
  'entry.newExpense': 'Новый расход',
  'entry.newIncome': 'Новый доход',
  'entry.editExpense': 'Изменить расход',
  'entry.editIncome': 'Изменить доход',
  'entry.amount': 'Сумма',
  'entry.category': 'Категория',
  'entry.source': 'Источник',
  'entry.noCategoriesExpense':
    'Добавьте категорию, чтобы записать расход.',
  'entry.noSourcesIncome':
    'Добавьте источник, чтобы записать доход.',
  'entry.commentExpensePlaceholder': 'Например, обед с коллегами',
  'entry.commentIncomePlaceholder': 'Например, зарплата за октябрь',
  'entry.saveExpense': 'Сохранить расход',
  'entry.saveIncome': 'Сохранить доход',
  'entry.saveChanges': 'Сохранить изменения',
  'entry.notSelected': 'Запись не найдена.',
  'entry.notFound': 'Запись не найдена или удалена.',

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

  'profile.section.categories': 'Настройки категорий',
  'profile.section.categoriesSubtitle': 'Добавляйте или изменяйте категории',
  'profile.section.currency': 'Валюта',
  'profile.section.currencySubtitle': '{code} — {name}',
  'profile.section.currencyFallback': 'валюта профиля',
  'profile.section.language': 'Язык',
  'profile.section.languageSubtitle': '{code} — {name}',
  'profile.moneyHint':
    'Заполните остаток и доход — посчитаем свободные деньги.',
  'profile.moneyHintAction': 'Заполнить',

  'profile.notifications.title': 'Настройка оповещения',
  'profile.notifications.subtitle': 'Напоминания о деньгах',
  'profile.notifications.summary': 'Списания, лимиты, цели и итоги. Не чаще раза в день.',
  'profile.notifications.subscriptions': 'О подписках',
  'profile.notifications.analytics': 'Об аналитике',
  'profile.notifications.balance': 'О балансе',
  'profile.notifications.goals': 'О целях',
  'profile.notifications.all': 'Все оповещения в приложении',
  'profile.notifications.enable': 'Получать уведомления',
  'profile.notifications.on': 'Включены',
  'profile.notifications.off': 'Выключены',
  'profile.notifications.singleHint':
    'Списания подписок, лимиты, цели и итоги месяца. Не чаще одного уведомления в день.',
  'profile.notifications.what':
    'Списания, лимиты, цели и минусовой баланс.',
  'profile.notifications.digest':
    'Недельная сводка и сверка остатка.',

  'profile.sync.online': 'Синхронизировано',
  'profile.sync.offline': 'Офлайн-копия',
  'profile.sync.loading': 'Обновляем…',

  'profile.systemNotifications.title': 'Уведомления выключены в системе',
  'profile.systemNotifications.text':
    'Разрешите их в настройках Android.',
  'profile.systemNotifications.open': 'Открыть настройки',
  'profile.systemNotifications.later': 'Не сейчас',
  'profile.saveFailedCurrency': 'Не удалось сохранить валюту.',
  'profile.saveFailedNotification': 'Не удалось сохранить настройку уведомлений.',
  'profile.saveFailedSignOut': 'Не удалось выйти из аккаунта.',
  'profile.signOutFailedTitle': 'Выход не выполнен',

  'profile.signOut': 'Выйти из аккаунта',
  'profile.signOut.pending': 'Выходим…',
  'profile.signOut.hint': 'Завершить сессию и выйти',
  'profile.signOut.confirmTitle': 'Выйти из аккаунта?',
  'profile.signOut.confirmText': 'Придётся войти заново.',
  'profile.signOut.question': 'Вы действительно хотите выйти?',
  'profile.signOut.confirmAction': 'Да, выйти',
  'profile.signOut.cancelAction': 'Нет, остаться',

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
    'Продолжая, вы принимаете условия использования.',
  'signIn.error.emptyFields': 'Введите email и пароль.',
  'signIn.error.emailRequired': 'Введите email — на него придёт письмо для сброса пароля.',
  'signIn.resetSent': 'Письмо для сброса пароля отправлено на {email}.',
  'signIn.firebaseMissing.title': 'Проект ещё не подключён к Firebase',
  'signIn.firebaseMissing.text':
    'Проверьте .env и google-services.json.',

  // ── Регистрация ──────────────────────────────────────────────────────────
  'signUp.title': 'Создать аккаунт',
  'signUp.subtitle': 'Пришлём письмо для подтверждения.',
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
    'Письмо отправлено на {email}.',
  'verify.emailFallback': 'вашу почту',
  'verify.notVerified': 'Почта не подтверждена.',
  'verify.resent': 'Письмо отправлено повторно. Проверьте входящие и папку «Спам».',
  'verify.offline':
    'Нет связи. Проверим снова, когда появится интернет.',
  'verify.check': 'Я подтвердил почту',
  'verify.resend': 'Отправить письмо ещё раз',
  'verify.resendCooldown': 'Отправить письмо ещё раз ({seconds} с)',
  'verify.hint':
    'Нет письма? Проверьте «Спам» или отправьте снова.',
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
  'errors.tooManyRequests': 'Слишком много попыток. Попробуйте позже.',
  'errors.network': 'Нет соединения с интернетом. Проверьте сеть и попробуйте снова.',
  'errors.providerDisabled': 'Этот способ входа выключен в настройках проекта Firebase.',
  'errors.recentLogin': 'Нужно войти заново, чтобы выполнить это действие.',
  'errors.internal': 'Внутренняя ошибка Firebase. Попробуйте ещё раз.',
  // Самая частая ошибка при входе через Google на адрес, занятый паролем.
  'errors.accountExists':
    'Адрес уже занят аккаунтом с паролем. Войдите по email.',
  'errors.credentialInUse': 'Этот аккаунт уже привязан к другому пользователю.',
  'errors.emailChangeNeedsVerification':
    'Подтвердите новую почту и войдите снова.',
  'errors.playServicesMissing':
    'Нет Google Play Services — вход через Google недоступен.',
  'errors.providerAlreadyLinked': 'Этот способ входа уже привязан к аккаунту.',
  'errors.noCurrentUser': 'Сессия истекла. Войдите заново.',
  'errors.cancelled': 'Вход отменён.',
  'errors.unknown': 'Не получилось. Попробуйте ещё раз.',
  'errors.permissionDenied':
    'Сервер отклонил запись. Проверьте значения.',
  'errors.unavailable': 'Нет связи. Запись уйдёт, когда появится сеть.',
  'errors.failedPrecondition': 'Сервер не принял запись: проверьте значения полей.',
  'errors.resourceExhausted': 'Превышен лимит запросов. Попробуйте позже.',
  'errors.deadlineExceeded': 'Сервер долго не отвечает. Попробуйте ещё раз.',
  'errors.loadFailed': 'Не удалось загрузить: {what}.',
  'errors.unsavedTitle': 'Изменения не сохранены',
  'errors.googleSignInFailed':
    'Google не вернул данные. Попробуйте ещё раз.',
  'errors.profileFailed': 'Не удалось загрузить профиль.',
  'subscriptions.chargeFailed': 'Не удалось записать списание «{name}».',
  'subscriptions.plan.individual': 'Индивидуальный',

  // Сущности, которые загружаются подпиской: для текста ошибки.
  'data.expenses': 'расходы',
  'data.incomes': 'доходы',
  'data.categories': 'категории',
  'data.goals': 'цели',
  'data.subscriptions': 'подписки',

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
  // Служебная категория, под которой видны списания подписок: её создаёт не
  // пользователь, а график платежей (см. expenses/repository).
  'category.subscriptions': 'Подписки',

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

  // ── Онбординг ────────────────────────────────────────────────────────────
  'onboarding.step': 'Шаг {current} из {total}',
  'onboarding.next': 'Далее',
  'onboarding.back': 'Назад',
  'onboarding.done': 'Готово',
  'onboarding.skip': 'Пропустить шаг',
  'onboarding.skipGoalNotice': 'Цель пропущена. Нажмите «Готово», чтобы закончить.',
  'onboarding.saveError':
    'Не удалось сохранить данные. Проверьте соединение и попробуйте ещё раз.',
  'onboarding.amountLabel': 'Сумма',
  'onboarding.currencyHint': 'Валюта: {symbol}',
  'onboarding.currency.title': 'Валюта',
  'onboarding.currency.subtitle':
    'Все суммы будут в этой валюте.',
  'onboarding.categoryTooLong':
    'Название категории «{name}» длиннее {limit} символов — сократите его.',
  'onboarding.goalTitleTooLong': 'Название цели длиннее {limit} символов — сократите его.',
  'onboarding.balanceTooBig': 'Слишком большой остаток — проверьте сумму.',
  'onboarding.incomeTooBig': 'Слишком большой доход — проверьте сумму.',

  'onboarding.income.title': 'Месячный доход',
  'onboarding.income.subtitle': 'Для прогноза месяца.',
  'onboarding.income.hint': 'Можно пропустить.',

  'onboarding.balance.title': 'Текущий баланс',
  'onboarding.balance.subtitle':
    'Сколько денег сейчас.',
  'onboarding.balance.hint': 'Можно пропустить.',

  'onboarding.categories.title': 'Категории расходов',
  'onboarding.categories.subtitle':
    'Выберите, на что тратите.',
  'onboarding.categories.presets': 'Стандартный набор',
  'onboarding.categories.custom': 'Свои категории',
  'onboarding.categories.empty': 'Пока пусто.',
  'onboarding.categories.newLabel': 'Новая категория',
  'onboarding.categories.newPlaceholder': 'Например, Спорт',
  'onboarding.categories.add': 'Добавить',

  'onboarding.goal.title': 'Первая цель',
  'onboarding.goal.subtitle': 'Прогресс появится на Главной.',
  'onboarding.goal.nameLabel': 'Название',
  'onboarding.goal.namePlaceholder': 'Например, Отпуск',
  'onboarding.goal.amountLabel': 'Сколько нужно накопить, {symbol}',
  'onboarding.goal.deadlineLabel': 'Срок',
  'onboarding.goal.dueTo': 'Накопить к {date}',
  'onboarding.goal.option3m': '3 месяца',
  'onboarding.goal.option6m': 'полгода',
  'onboarding.goal.option1y': 'год',
  'onboarding.goal.option2y': '2 года',
  'onboarding.goal.otherDate': 'Другая дата',

  // ── Аналитика ────────────────────────────────────────────────────────────
  'analytics.calendar.empty': 'В этом месяце списаний нет.',
  'analytics.calendar.day': '{day}-го',

  'analytics.notice':
    'Пока нет данных.',
  'analytics.noticeAction': 'Записать расход',
  'analytics.monthsHint': '{count} мес.',

  // Крупные цифры над отчётами
  'analytics.subscriptionsMonth': 'Подписки за месяц',
  'analytics.subscriptionsHint':
    '{paid} оплачено · {upcoming} предстоит',
  'analytics.subscriptionsCaption':
    'По графику: годовые приведены к месяцу. Фактические списания видны в расходах.',
  'analytics.tapSliceHint': 'Нажмите на категорию, чтобы увидеть лимит',
  'analytics.bubbleHint':
    'По горизонтали — сколько раз тратили, по вертикали — средний чек, размер пузыря — сумма категории.',
  'analytics.incomeAndExpensesByMonth': 'Доходы и расходы по месяцам',
  'analytics.barsHint':
    'В окне четыре месяца — листайте в сторону, чтобы увидеть остальную историю.',
  'analytics.showAllChecks': 'Показать все ({count})',
  'analytics.collapseChecks': 'Свернуть',  'analytics.limitTitle': 'Лимит категории',
  'analytics.noLimitHint': 'У этой категории лимит не задан.',
  'analytics.subscriptionsEmpty':
    'Подписок нет.',
  'analytics.forecast': 'Прогноз до конца месяца',
  'analytics.forecastNoIncome':
    'Укажите доход в профиле.',
  'analytics.forecastOver': 'Выше дохода на {amount}.',
  'analytics.forecastWithin': 'В пределах дохода {amount}.',
  'analytics.forecastDetail': 'Потрачено {spent}, темп {rate} в день, осталось {days}.',
  'analytics.monthSpent': 'Расходы за месяц',
  'analytics.monthSpentHint': 'По графику: {amount} — не в итоге.',

  // Доходы и расходы по категориям
  'analytics.incomeAndExpenses': 'Доходы и расходы',
  'analytics.income': 'Доходы',
  'analytics.expenses': 'Расходы',
  'analytics.overspent': 'Перерасход {amount}.',
  'analytics.left': 'Осталось {amount}.',
  'analytics.noMoney': 'За этот месяц нет ни доходов, ни расходов.',
  'analytics.incomeByCategory': 'Доходы по категориям',
  'analytics.noIncome': 'Доходов за месяц нет.',
  'analytics.expensesByCategory': 'Расходы по категориям',
  'analytics.noExpenses':
    'Трат за месяц нет.',
  'analytics.withinLimit': '{amount} из {limit} · {percent}% лимита',
  'analytics.noLimit': '{amount} · лимита пока что нет',

  // Динамика расходов
  'analytics.dynamics': 'Динамика расходов',
  'analytics.dynamicsMax': 'Больше всего за период: {amount}',
  'analytics.dynamicsEmpty': 'Нет данных за прошлые месяцы.',

  // Сравнение месяцев
  'analytics.comparison': 'Сравнение месяцев',
  'analytics.comparisonEmpty': 'В {month} трат не было.',
  'analytics.comparisonBefore': 'В {month} вы потратили ',
  'analytics.comparisonMore': 'на {percent}% больше',
  'analytics.comparisonLess': 'на {percent}% меньше',
  'analytics.comparisonAfter': ', чем в {month}. Было {previous}, стало {current}.',

  // Средний чек
  'analytics.average': 'Средний чек по категории',
  'analytics.averageCount': 'по {count} тратам',
  'analytics.averageEmpty':
    'Нужно минимум две траты в категории.',

  // Календарь списаний и экспорт
  'analytics.calendar': 'Календарь списаний',
  'analytics.calendar.a11y': 'Списания {date}',
  'analytics.calendar.projected': ' · предстоит',
  'analytics.calendar.charged': ' · списано',
  'analytics.calendar.hint': 'Нажмите на закрашенный день — покажу, что списали.',
  'analytics.calendarNote':
    'Итого за месяц: {total}.',
  'analytics.export': 'Экспорт отчёта',
  'analytics.exportHint':
    '{count} за {month}. CSV для таблиц.',
  'analytics.shareCsv': 'Поделиться CSV',
  'analytics.shareTitle': 'Отчёт: {month}',
  'analytics.shareFailed': 'Не удалось поделиться',
  'analytics.shareFailedText': 'Не удалось поделиться отчётом. Попробуйте ещё раз.',

  // ── Экспорт CSV ─────────────────────────────────────────────────────────
  'export.csv.title': 'Отчёт: {month}',
  'export.csv.date': 'Дата',
  'export.csv.category': 'Категория',
  'export.csv.comment': 'Комментарий',
  'export.csv.amount': 'Сумма, {currency}',
  'export.csv.totalExpenses': 'Итого расходов',
  'export.csv.subscriptions': 'Списано подписок',
  'export.csv.subscriptionsUpcoming': 'Предстоит списаний подписок (в итог не входит)',

  // ── Запасные названия ───────────────────────────────────────────────────
  // Показываются, когда в записи нет названия категории или цели: данные
  // пришли повреждёнными или старый документ неполный.
  'fallback.noCategory': 'Без категории',
  'fallback.untitledCategory': 'Без названия',
  'fallback.goalTitle': 'Цель',
  'fallback.incomeCategory': 'Другое',
  'fallback.subscriptionName': 'Подписка',

  // ── Экран «Баланс» ───────────────────────────────────────────────────────
  'balance.current': 'Текущий баланс',
  'balance.left': 'Осталось',
  'balance.edit': 'уточнить',
  'balance.editA11y': 'Уточнить остаток и доход',
  'balance.subscriptionsIncluded': 'Включая подписки {amount}',
  'balance.monthlyIncome': 'Доход в месяц: {amount}',
  'balance.monthlyIncomeUnknown': 'не указан',
  'balance.planDiff': 'Факт {fact} · {diff} к плану',
  'balance.goalsSaved': 'Отложено в целях: {amount}',
  'balance.goalsA11y': 'Открыть цели и пополнить накопления',
  'balance.prevMonth': 'Предыдущий месяц',
  'balance.nextMonth': 'Следующий месяц',
  'balance.search': 'Поиск: категория, комментарий или сумма',
  'balance.clearSearch': 'Сбросить поиск',
  'balance.emptySearchTitle': 'Ничего не найдено',
  'balance.emptySearchText':
    'Смените запрос или фильтры.',
  'balance.emptyMonthTitle': 'За этот месяц пусто',
  'balance.emptyMonthText': 'Смените месяц или фильтр.',
  'balance.emptyAllTitle': 'Операций пока нет',
  'balance.emptyAllText':
    'Добавьте первую запись.',
  'balance.addExpense': '+ Расход',
  'balance.addIncome': '+ Доход',
  'balance.deleteIncomeTitle': 'Удалить доход?',
  'balance.deleteExpenseTitle': 'Удалить расход?',
  'balance.deleteText': '{title} на {amount}. Запись исчезнет из баланса и отчётов.',
  'balance.deleteConfirm': 'Удалить',
  'balance.deleteKeep': 'Оставить',
  'balance.deletedIncome': 'Доход удалён',
  'balance.deletedExpense': 'Расход удалён',
  'balance.failed': 'Не удалось {action}',
  'balance.action.delete': 'удалить запись',
  'balance.action.saveAmounts': 'сохранить суммы',
  'balance.filter.all': 'Все',
  'balance.filter.income': 'Доходы',
  'balance.filter.expense': 'Расходы',
  'balance.filter.subscriptions': 'Подписки',
  'balance.subscriptionsCharged': 'Списания подписок {amount}',
  'balance.incomeTotal': 'Итоговый доход: {amount}',
  'balance.incomeAbovePlan': 'Сверхплановый доход: {amount}',
  'balance.operationEditA11y': 'Изменить запись {title}',
  'balance.operationDeleteA11y': 'Удалить операцию',
  'balance.operationDelete': 'Удалить',

  // ── Шторка «Остаток и доход» ─────────────────────────────────────────────
  'money.title': 'Остаток и доход',
  'money.balance': 'Начальный остаток',
  'money.balanceHint':
    'От неё считается текущий баланс.',
  'money.income': 'Доход в месяц',
  'money.incomeUnknown': 'не указан',
  'money.incomeHint':
    'Для прогноза. Можно не заполнять.',
  'money.errorBalance': 'Введите остаток числом — можно 0, если остатка нет.',
  'money.errorIncome': 'Доход не разобрать. Введите число или оставьте поле пустым.',

  // ── Экран «Цели» ─────────────────────────────────────────────────────────
  'goals.title': 'Цели',
  'goals.savedTotal': 'Отложено: {amount}',
  'goals.openA11y': 'Открыть цель {title}',
  'goals.deadline': 'к {date}',
  'goals.progress': '{saved} из {target}',
  'goals.reached': ' · 🎉 цель накоплена',
  'goals.daysLeft': ' · осталось {days}',
  'goals.overdue': ' · срок прошёл',
  'goals.emptyTitle': 'Целей пока нет',
  'goals.emptyText': 'Создайте первую цель.',
  'goals.add': '+ Добавить цель',
  'goals.failed': 'Не удалось {action}',
  'goals.action.save': 'сохранить цель',
  'goals.action.update': 'изменить цель',
  'goals.action.deposit': 'пополнить цель',
  'goals.action.delete': 'удалить цель',
  'goals.deleteTitle': 'Удалить цель?',
  'goals.deleteText': '«{title}» и её накопления исчезнут.',
  'goals.deleteConfirm': 'Удалить',
  'goals.deleteKeep': 'Оставить',

  // ── Шторка цели ──────────────────────────────────────────────────────────
  'goals.form.newTitle': 'Новая цель',
  'goals.form.editTitle': 'Изменить цель',
  'goals.form.name': 'Название',
  'goals.form.namePlaceholder': 'Например, Отпуск',
  'goals.form.target': 'Сумма цели',
  'goals.form.targetPlaceholder': 'Сумма, {currency}',
  'goals.form.deadline': 'Срок',
  'goals.form.deadlineA11y': 'Изменить срок цели',
  'goals.form.depositLabel': 'Пополнить или снять',
  'goals.form.depositAction': 'Пополнить',
  'goals.form.currencyNotice':
    'Цель в {currency}: пополнение и сумма цели считаются в этой валюте.',
  'goals.form.depositHint': 'С минусом — снять.',
  'goals.form.editAction': 'Изменить цель',
  'goals.form.deleteAction': 'Удалить цель',
  'goals.form.reached': '🎉 Цель накоплена',
  'goals.form.errorDeposit': 'Введите сумму: можно с минусом, чтобы снять.',
  'goals.form.errorWithdraw': 'Снять можно не больше накопленного: {amount}.',
  'goals.form.errorName': 'Введите название цели.',
  'goals.form.errorTarget': 'Введите сумму, к которой хотите прийти.',
  'goals.form.summary': '{saved} из {target} · к {date}',

  // ── Экран «Категории» ────────────────────────────────────────────────────
  'categories.title': 'Категории',
  'categories.kind.expense': 'Расходы',
  'categories.kind.income': 'Доходы',
  'categories.section.expense': 'Категории расходов',
  'categories.section.income': 'Источники дохода',
  'categories.emptyExpense': 'Категорий пока нет',
  'categories.emptyIncome': 'Источников пока нет',
  'categories.emptyHint':
    'Выберите из предложенных или создайте свою.',
  'categories.suggested': 'Предложенные',
  'categories.addExpense': '+ Своя категория',
  'categories.addIncome': '+ Свой источник',
  'categories.editA11y': 'Изменить категорию {name}',
  'categories.addSuggestedA11y': 'Добавить категорию {name}',
  'categories.failed': 'Не удалось {action}',
  'categories.action.add': 'добавить категорию',
  'categories.action.save': 'сохранить категорию',
  'categories.action.delete': 'удалить категорию',
  'categories.deleteTitle': 'Удалить категорию?',
  'categories.deleteText':
    '«{name}» пропадёт из списка. Старые записи сохранят название.',
  'categories.deleteConfirm': 'Удалить',
  'categories.deleteKeep': 'Оставить',

  // ── Шторка категории ─────────────────────────────────────────────────────
  'categorySheet.title.edit': 'Категория',
  'categorySheet.title.new': 'Новая категория',
  'categorySheet.namePlaceholder': 'Например, Спорт',
  'categorySheet.limit': 'Лимит в месяц',
  'categorySheet.limitPlaceholder': 'Без лимита',
  'categorySheet.icon': 'Иконка',
  'categorySheet.errorName': 'Введите название категории.',
  'categorySheet.delete': 'Удалить категорию',

  // ── Уведомления ──────────────────────────────────────────────────────────
  'notifications.channel': 'Напоминания',
  'notifications.charge.title': 'Списание прошло',
  'notifications.charge.body': '{name} — {amount}.',
  'notifications.charges.title': 'Списания прошли',
  'notifications.charges.body': '{count} на {amount}.',
  'notifications.trial.title': 'Пробный период заканчивается',
  'notifications.trial.body': 'Завтра «{name}» спишет {amount}.',
  'notifications.upcoming.title': 'Скоро списание',
  'notifications.upcoming.body': '{date} «{name}» спишет {amount}.',
  'notifications.access.title': 'Доступ заканчивается',
  'notifications.access.body': 'Завтра доступ к «{name}» закончится.',
  'notifications.limit.title': 'Лимит исчерпан',
  'notifications.limit.body': '«{name}»: {spent} из {limit}.',
  'notifications.goal.title': 'Цель накоплена',
  'notifications.goal.body': '«{title}» — {amount}.',
  'notifications.goalDeadline.title': 'Срок цели подходит',
  'notifications.goalDeadline.body':
    '«{title}»: три дня, осталось {amount}.',
  'notifications.negative.title': 'Свободные деньги в минусе',
  'notifications.negative.body':
    'Минус {amount}: потрачено и отложено больше, чем есть.',
  'notifications.pending.title': 'Запись ещё не отправлена',
  'notifications.pending.expenseBody':
    'Ждёт интернета — отправим автоматически.',
  'notifications.pending.incomeBody':
    'Ждёт интернета — отправим автоматически.',
  'notifications.daily.title': 'Запиши траты',
  'notifications.daily.body':
    'Запишите траты за сегодня.',
  'notifications.weekly.title': 'Итоги недели',
  'notifications.weekly.body': 'Потрачено {spent}, доход {earned}.',
  'notifications.recheck.title': 'Сверь остаток',
  'notifications.recheck.body':
    'Сверьте расчётный баланс с реальным.',

  // ── Главный экран ────────────────────────────────────────────────────────
  'home.greeting': 'Привет, {name}',
  'home.friendName': 'друг',
  'home.sync.loading': 'Читаем профиль…',
  'home.sync.synced': 'Профиль синхронизирован с Firestore',
  'home.sync.offline': 'Офлайн-режим: показан локальный кэш',
  'home.hero.label': 'Свободно сейчас',
  'home.hero.more': 'Подробнее',
  'home.hero.a11y': 'Расшифровать свободную сумму',
  'home.addRecord': '+ Записать расход или доход',
  'home.addRecordA11y': 'Записать расход или доход',
  'home.attention': 'Внимание',
  'home.upcoming': 'Ближайшие платежи',
  'home.upcomingAll': 'Все',
  'home.goals': 'Цели',
  'home.goalsNoDeadline': 'без срока',
  'home.goalsLeft': ' · осталось {days}',
  'home.goalProgress': '{saved} из {target}',
  'home.goalsAll': 'Все цели ({count}) →',
  'home.goalsAllPlain': 'Все цели →',
  'home.goalsCreate': 'Поставить цель →',
  'home.goalsOpenA11y': 'Открыть цели и пополнить накопления',
  'home.goalsOpenAllA11y': 'Открыть все цели',
  'home.operations': 'Операции',
  'home.operationsAll': 'Все операции →',
  'home.operationsOpenA11y': 'Открыть все операции',
  'home.overLimit': '{name}: {spent} из {limit}',
  'home.overLimitAlmost': ' · почти лимит',
  'home.overLimitExceeded': ' · превышен',
  'home.tomorrow': 'Завтра',
  'home.inDays': 'Через {days}',
  'home.chargeSoon': '{when} спишут {amount} — {name}',
  'home.deficit': 'Перерасход {amount}',
  'home.noPlan': 'Доход не указан',
  'home.setPlan': 'Указать',
  'home.goalReached': 'Цель «{title}» накоплена',
  'home.goalsSaved': '{amount} в целях',
  'home.upcomingToEnd': '{amount} до конца месяца',
  'home.whatToRecord': 'Что записать?',
  'home.whatToRecordText': 'Выберите тип записи.',
  'home.repeatLast': 'Как в последний раз · {amount} {title}',
  'home.recorded': 'Записано · {amount}',
  'home.repeatFailedExpense': 'Не удалось повторить расход.',
  'home.repeatFailedIncome': 'Не удалось повторить доход.',
  'home.profileFailed': 'Не удалось загрузить профиль.',
  'home.upcomingEmpty':
    'Добавьте подписку — покажем ближайшие списания.',
  'home.upcomingEmptyAction': 'Добавить',
  'home.goalsEmptyHint':
    'Поставьте цель — покажем прогресс.',
  'home.goalsEmptyAction': 'Создать',
  'home.operationsEmpty':
    'Добавьте первую запись — она появится здесь.',
  'home.operationsEmptyAction': 'Записать',
  'home.expense': 'Расход',
  'home.income': 'Доход',

  // ── Главный экран: расшифровка «свободно» ────────────────────────────────
  'home.free.subtitle':
    'После целей и будущих списаний.',
  'home.free.howTitle': 'Расчёт',
  'home.free.balance': 'Баланс',
  'home.free.balanceHint': 'Все доходы минус все траты и списания подписок.',
  'home.free.goalsMinus': 'Цели',
  'home.free.goalsMinusHint': 'Деньги, которые ты уже распределил и не планируешь тратить.',
  'home.free.upcomingMinus': 'Подписки до конца месяца',
  'home.free.upcomingMinusHint':
    'Подписки по графику: с сегодняшнего дня до последнего дня месяца.',
  'home.free.free': 'Свободно',
  'home.free.freeHint': 'Баланс минус отложенное и минус предстоящие списания.',
  'home.free.monthTitle': 'Этот месяц',
  'home.free.income': 'Доходы',
  'home.free.incomeHint': 'Фактические поступления за месяц, а не план.',
  'home.free.outcome': 'Траты',
  'home.free.outcomeHint': 'Записанные траты; списания подписок уже внутри.',
  'home.free.left': 'Осталось',
  'home.free.leftHint': 'Доходы минус траты за этот месяц.',
  'home.free.note':
    'Из трат {charged} — списания подписок. Ещё {planned} они стоят по графику в месяц.',

  // ── Подписки ─────────────────────────────────────────────────────────────
  'subscriptions.activeCount': 'Активные подписки',
  'subscriptions.monthlyTotal': 'В месяц по графику',
  // Нижняя строка карточки подписки: она же на Главной в блоке «Скоро списания».
  'subscriptions.card.accessUntil': 'Доступ до {date}',
  'subscriptions.card.trialUntil': 'Пробный до {date}',
  'subscriptions.card.expired': '⚠️ Подписка истекла',
  'subscriptions.card.dueToday': '⚠️ Оплата сегодня',
  'subscriptions.card.daysLeft': 'Осталось {days}',
  'subscriptions.card.chargedOn': 'Списывается {date}',

  'subscriptions.subtitle': 'Регулярные платежи',
  'subscriptions.add': 'Добавить подписку',
  'subscriptions.loading': 'Загружаем подписки…',
  'subscriptions.loadError': 'Не удалось загрузить подписки',
  'subscriptions.rulesHint':
    'Похоже, правила Firestore ещё не разрешают читать подписки. Опубликуйте их:',
  'subscriptions.archiveEmptyTitle': 'Архив пуст',
  'subscriptions.archiveEmptyText':
    'Отменённые подписки с истёкшим доступом.',
  'subscriptions.emptyTitle': 'Подписок нет',
  'subscriptions.emptyText':
    'Добавьте первую — посчитаем расходы и напомним о списании.',
  'subscriptions.filterEmptyTitle': 'В этой категории пусто',
  'subscriptions.filterEmptyText': 'Смените фильтр.',
  'subscriptions.failed': 'Не удалось {action}',

  // Категории: одни и те же подписи у чипсов, карточки и формы.
  'subscriptions.category.all': 'Все',
  'subscriptions.category.entertainment': 'Развлечения',
  'subscriptions.category.software': 'Софт',
  'subscriptions.category.health': 'Здоровье',
  'subscriptions.category.other': 'Другое',
  'subscriptions.category.archive': 'Архив',

  'subscriptions.sort': 'Сортировка',
  'subscriptions.sortClose': 'Закрыть меню сортировки',
  'subscriptions.sort.endsAt': 'По дате окончания',
  'subscriptions.sort.priceDesc': 'По цене: сначала дорогие',
  'subscriptions.sort.paymentDate': 'По дате списания',

  // Карточка подписки
  'subscriptions.pausedSuffix': ' · Пауза',
  'subscriptions.paused': 'Пауза',
  'subscriptions.trial': 'Trial',
  'subscriptions.perMonth': '/месяц',
  'subscriptions.perYear': '/год',
  'subscriptions.add.pause': 'Сервис поддерживает паузу',
  'subscriptions.add.pauseHint': 'Тогда в подписке появится кнопка «Пауза»',
  'subscriptions.swipeCancel': 'Отменить',
  'subscriptions.swipeDelete': 'Удалить',

  // Действия, ошибки и подтверждения
  'subscriptions.action.changeDate': 'перенести дату',
  'subscriptions.action.cancel': 'отменить подписку',
  'subscriptions.action.delete': 'удалить подписку',
  'subscriptions.action.pause': 'поставить на паузу',
  'subscriptions.action.resume': 'возобновить подписку',
  'subscriptions.action.reminder': 'сохранить напоминание',
  'subscriptions.action.create': 'сохранить подписку',
  'subscriptions.noSession': 'Нет активной сессии',
  'subscriptions.changeDateTitle': 'Изменить дату списания',
  'subscriptions.changeDateText': '{name}: сейчас списание {date}. Перенести?',
  'subscriptions.shiftDays': 'На {days}',
  'subscriptions.keep': 'Оставить',
  'subscriptions.cancelTitle': 'Отменить подписку?',
  'subscriptions.cancelConfirm': 'Отменить',
  'subscriptions.cancelText': '{name}: доступ до {date}.',

  // Совет под списком
  'subscriptions.tip.title': 'Совет',
  'subscriptions.tip.more': 'Узнать больше',
  'subscriptions.tipHowTitle': 'Как считается совет',
  'subscriptions.tipHowText':
    'Категория с наибольшим числом платных подписок: предлагаем отказаться от самой дешёвой.',
  'subscriptions.tip.duplicates':
    '«{category}»: {count} подписки. Без «{name}» — экономия {amount} в год.',
  'subscriptions.tip.trial':
    '«{name}»: пробный период закончится через {days}.',
  'subscriptions.tip.allClear':
    'Дублей и активных пробных периодов нет.',

  // Добавление подписки
  'subscriptions.add.close': 'Закрыть добавление подписки',
  'subscriptions.add.title': 'Новая подписка',
  'subscriptions.add.catalogTitle': 'Выбор сервиса',
  'subscriptions.add.formTitle': 'Данные подписки',
  'subscriptions.add.choiceHint':
    'Готовый сервис или вручную.',
  'subscriptions.add.pickService': 'Выбрать существующий сервис',
  'subscriptions.add.customService': 'Добавить свой сервис',
  'subscriptions.add.customServiceHint': 'Свои название, цена и дата',
  'subscriptions.add.notInList': 'Своего сервиса нет в списке',
  'subscriptions.add.fillManually': 'Заполнить вручную',
  'subscriptions.add.name': 'Название',
  'subscriptions.add.namePlaceholder': 'Например, Spotify Premium',
  'subscriptions.add.category': 'Категория',
  'subscriptions.add.plan': 'Тариф (необязательно)',
  'subscriptions.add.planPlaceholder': 'Например, Plus',
  'subscriptions.add.price': 'Цена',
  'subscriptions.add.pricePlaceholder': '0,00',
  'subscriptions.add.perMonth': 'В месяц',
  'subscriptions.add.perYear': 'В год',
  'subscriptions.add.nextPayment': 'Следующее списание',
  'subscriptions.add.inDays': 'Через {days}',
  'subscriptions.add.less': 'Меньше',
  'subscriptions.add.more': 'Больше',
  'subscriptions.add.trial': 'Пробный период',
  'subscriptions.add.trialHint': 'До конца пробного периода деньги не списываются.',
  'subscriptions.add.errorName': 'Укажите название подписки',
  'subscriptions.add.errorPrice': 'Укажите цену числом, например 9,99',
  'subscriptions.add.errorNameTooLong':
    'Название длиннее {limit} символов — сервер такую подписку не примет.',
  'subscriptions.add.errorPriceTooBig': 'Слишком большая цена: максимум {amount}.',
  'subscriptions.add.saveFailed': 'Не удалось сохранить: {message}',
  'subscriptions.add.saveFailedPlain': 'Не удалось сохранить подписку',

  // Детали подписки
  'subscriptions.details.close': 'Закрыть детали подписки',
  'subscriptions.status.active': 'Активна',
  'subscriptions.status.soon': 'Скоро списание',
  'subscriptions.status.cancelled': 'Отменена',
  'subscriptions.status.expired': 'Истекла',
  'subscriptions.reminder': 'Напомнить о списании',
  'subscriptions.reminder.1': 'За 1 день',
  'subscriptions.reminder.3': 'За 3 дня',
  'subscriptions.daysLeftLabel': 'Осталось до конца подписки',
  'subscriptions.expiredShort': 'Истекла',
  'subscriptions.until': 'До {date}',
  'subscriptions.cost': 'Стоимость',
  'subscriptions.nextPayment': 'Следующее списание',
  'subscriptions.history': 'История платежей',
  'subscriptions.all': 'Все',
  'subscriptions.paymentMethod': 'Способ оплаты',
  'subscriptions.manageSubscription': 'Отменить подписку',
  'subscriptions.historyEmpty':
    'Оплат пока не было.',
  'subscriptions.paidTotal': 'Всего оплачено: {total}',
  'subscriptions.accessUntil': ' · доступ до {date}',
  'subscriptions.cancelSection': 'Отмена',
  'subscriptions.cancelHint':
    'Отмена — на сайте сервиса. Здесь она останавливает напоминания.',
  'subscriptions.alreadyCancelled': 'Подписка отменена',
  'subscriptions.cancelSubscription': 'Отменить подписку',
  'subscriptions.resume': 'Возобновить',
  'subscriptions.noPause': 'Пауза недоступна — только отмена.',
  'subscriptions.delete': 'Удалить подписку',
  'subscriptions.deleteTitle': 'Удалить подписку?',
  'subscriptions.deleteText':
    '«{name}» исчезнет из списка. История платежей останется.',
  'subscriptions.deleteConfirm': 'Удалить',
  'subscriptions.cancelDetailsText':
    'Доступ сохранится до {date}.',
  // ── Экран «Главная» ──────────────────────────────────────────────────────
  'home.availableThisMonth': 'Доступно в этом месяце',
  'home.expensesMonth': 'Расходы за месяц',
  'home.limitsMonth': 'Лимиты на месяц',
  'home.incomeMonth': 'Доходы за месяц',
  'home.availableInfoTitle': 'Доступно в этом месяце',
  'home.availableInfoText':
    'Это свободные деньги: текущий баланс минус отложенное в целях и минус списания подписок, которые ещё произойдут до конца месяца. Нажатие на карточку показывает расчёт по строкам.',
  'home.limitNotSet': 'Не задан',
  'home.action.income': 'Доход',
  'home.action.expense': 'Расход',
  'home.action.calc': 'Расчёт',
  'home.action.goals': 'Цели',
  'home.reminders': 'Напоминания',
  'home.reminders.emptyTitle': 'Списаний пока нет',
  'home.reminders.emptyText':
    'Добавьте подписку - приложение напомнит о дате списания заранее',
  'home.reminders.soonTitle': 'Скоро списание',
  'home.reminders.soonText': '{name}: {amount}, {when}',
  'home.goalsRecent': 'Последние цели',
  'home.notifications': 'Напоминания и уведомления',

  // ── Экран «Уведомления» ──────────────────────────────────────────────────
  'notifications.title': 'Уведомления',
  'notifications.emptyTitle': 'Пока нечего напоминать',
  'notifications.emptyText':
    'Добавьте подписку или цель — здесь появится то, о чём приложение напомнит.',

  // ── Профиль: средства и подписи строк ────────────────────────────────────
  'profile.money.title': 'Мои средства',
  'profile.money.subtitle': 'Карты, счета, наличные',
  'profile.money.add': 'Добавить новые способы оплаты',
  'profile.pickCurrency': 'Выберите валюту для сумм приложения.',
  'profile.pickLanguage': 'Выберите язык интерфейса.',
  'profile.saveFailedMoney': 'Не удалось сохранить остаток и доход.',

  // ── Категории ────────────────────────────────────────────────────────────
  'categories.tab.subscriptions': 'Подписки',
  'categories.addNew': 'Добавить новую',
  'categories.deleteA11y': 'Удалить категорию {name}',

  // ── Цели ─────────────────────────────────────────────────────────────────
  'goals.until': 'До {date}',
  'goals.saved': 'Накоплено',
  'goals.expected': 'Ожидается',
  'goals.addNew': 'Добавить новую цель',
  'goals.editA11y': 'Редактировать список целей',
  'goals.doneA11y': 'Закончить редактирование',
  'goals.deleteA11y': 'Удалить цель {title}',

  // ── Подписки: строка «когда спишутся деньги» ─────────────────────────────
  'subscriptions.card.chargeIn': 'Списание средств через {days}',
  'subscriptions.card.chargeToday': 'Списание средств сегодня',
  'subscriptions.card.paused': 'Подписка на паузе',
  // ── Калькулятор (плитка «Расчёт») ────────────────────────────────────────
  'calc.title': 'Калькулятор',
  'calc.error': 'Ошибка',
  'calc.clear': 'Сбросить',
  'calc.backspace': 'Удалить последний символ',
  'calc.percent': 'Процент',
  'calc.divide': 'Разделить',
  'calc.multiply': 'Умножить',
  'calc.subtract': 'Вычесть',
  'calc.add': 'Сложить',
  'calc.equals': 'Равно',
  'calc.decimal': 'Десятая запятая',
  'calc.quickYear': 'Умножить на 12: цена за год',
  'calc.quickHalf': 'Разделить пополам',
  'calc.quickDiscount': 'Скидка 10 процентов',
} as const;

export type TranslationKey = keyof typeof ru;
