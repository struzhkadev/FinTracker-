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
  'entry.exitText': 'В форме есть данные. Если выйти сейчас, они не сохранятся.',
  'entry.exitConfirm': 'Выйти',
  'entry.newExpense': 'Новый расход',
  'entry.newIncome': 'Новый доход',
  'entry.editExpense': 'Изменить расход',
  'entry.editIncome': 'Изменить доход',
  'entry.amount': 'Сумма',
  'entry.category': 'Категория',
  'entry.source': 'Источник',
  'entry.noCategoriesExpense':
    'Категорий нет. Без категории расход не сохранить — добавьте её на экране категорий.',
  'entry.noSourcesIncome':
    'Источников дохода нет. Без источника доход не сохранить — добавьте его на экране категорий.',
  'entry.commentExpensePlaceholder': 'Например, обед с коллегами',
  'entry.commentIncomePlaceholder': 'Например, зарплата за октябрь',
  'entry.saveExpense': 'Сохранить расход',
  'entry.saveIncome': 'Сохранить доход',
  'entry.saveChanges': 'Сохранить изменения',
  'entry.notSelected': 'Запись не выбрана — откройте её из списка операций.',
  'entry.notFound': 'Запись не найдена — возможно, её удалили.',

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

  'profile.section.categories': 'Категории',
  'profile.section.categoriesSubtitle': 'Расходы и источники дохода',
  'profile.section.currency': 'Валюта',
  'profile.section.currencySubtitle': '{code} — {name}',
  'profile.section.currencyFallback': 'валюта профиля',
  'profile.section.language': 'Язык',
  'profile.section.languageSubtitle': '{code} — {name}',
  'profile.moneyHint':
    'Не заполнены остаток и доход. Укажите их — приложение посчитает, сколько денег свободно, и сможет прогнозировать месяц.',
  'profile.moneyHintAction': 'Указать в Балансе',

  'profile.notifications.title': 'Уведомления',
  'profile.notifications.subtitle': 'Напоминания о деньгах',
  'profile.notifications.subscriptions': 'О подписках',
  'profile.notifications.analytics': 'Об аналитике',
  'profile.notifications.balance': 'О балансе',
  'profile.notifications.goals': 'О целях',
  'profile.notifications.all': 'Все уведомления приложения',
  'profile.notifications.enable': 'Получать уведомления',
  'profile.notifications.what':
    'Подписки: списание прошло, заканчивается пробный период, кончается доступ по отменённой. Деньги: лимит на исходе, цель накоплена или её срок подходит, свободные деньги ушли в минус, запись долго не отправляется.',
  'profile.notifications.digest':
    'Итоги: сводка за неделю, сверка остатка в начале месяца и вечернее напоминание записать траты. Не чаще одного уведомления в день.',

  'profile.sync.online': 'Онлайн-режим: профиль синхронизирован с БД',
  'profile.sync.offline': 'Оффлайн-режим: показан локальный кэш',
  'profile.sync.loading': 'Читаем профиль…',

  'profile.systemNotifications.title': 'Уведомления выключены в системе',
  'profile.systemNotifications.text':
    'Разрешите их в настройках Android — иначе напоминания не смогут появиться.',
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
  // Самая частая ошибка при входе через Google на адрес, занятый паролем.
  'errors.accountExists':
    'Этот адрес уже привязан к аккаунту с паролем. Войдите по email и паролю — или используйте другой Google-аккаунт.',
  'errors.credentialInUse': 'Этот аккаунт уже привязан к другому пользователю.',
  'errors.emailChangeNeedsVerification':
    'Подтвердите новую почту по ссылке из письма, затем войдите снова.',
  'errors.playServicesMissing':
    'На устройстве нет Google Play Services — вход через Google недоступен.',
  'errors.providerAlreadyLinked': 'Этот способ входа уже привязан к аккаунту.',
  'errors.noCurrentUser': 'Сессия истекла. Войдите заново.',
  'errors.cancelled': 'Вход отменён.',
  'errors.unknown': 'Не получилось. Попробуйте ещё раз.',
  'errors.permissionDenied':
    'Сервер отклонил запись: значения не прошли проверку. Проверьте сумму и длину названий.',
  'errors.unavailable': 'Нет связи с сервером. Запись уйдёт в облако, когда появится сеть.',
  'errors.failedPrecondition': 'Сервер не принял запись: проверьте значения полей.',
  'errors.resourceExhausted': 'Превышен лимит запросов. Попробуйте позже.',
  'errors.deadlineExceeded': 'Сервер долго не отвечает. Попробуйте ещё раз.',
  'errors.loadFailed': 'Не удалось загрузить {what}.',
  'errors.unsavedTitle': 'Изменения не сохранены',
  'errors.googleSignInFailed':
    'Google не вернул данные для входа. Попробуйте ещё раз или войдите по email.',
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
  'onboarding.saveError':
    'Не удалось сохранить данные. Проверьте соединение и попробуйте ещё раз.',
  'onboarding.amountLabel': 'Сумма',
  'onboarding.currencyHint': 'Валюта: {symbol}',
  'onboarding.currency.title': 'Валюта',
  'onboarding.currency.subtitle':
    'В ней будут отображаться все суммы. Позже можно сменить в настройках.',
  'onboarding.categoryTooLong':
    'Название категории «{name}» длиннее {limit} символов — сократите его.',
  'onboarding.goalTitleTooLong': 'Название цели длиннее {limit} символов — сократите его.',
  'onboarding.balanceTooBig': 'Слишком большой остаток — проверьте сумму.',
  'onboarding.incomeTooBig': 'Слишком большой доход — проверьте сумму.',

  'onboarding.income.title': 'Месячный доход',
  'onboarding.income.subtitle': 'Поможет считать, сколько можно потратить, и строить прогнозы.',
  'onboarding.income.hint': 'Можно оставить пустым — заполните позже.',

  'onboarding.balance.title': 'Текущий баланс',
  'onboarding.balance.subtitle':
    'Сколько денег у вас сейчас. Пригодится для остатка до конца месяца.',
  'onboarding.balance.hint': 'Можно оставить пустым — заполните позже.',

  'onboarding.categories.title': 'Категории расходов',
  'onboarding.categories.subtitle':
    'Отметьте нужные — на них сразу можно будет разносить траты.',
  'onboarding.categories.presets': 'Стандартный набор',
  'onboarding.categories.custom': 'Свои категории',
  'onboarding.categories.empty': 'Своих пока нет — можно добавить ниже.',
  'onboarding.categories.newLabel': 'Новая категория',
  'onboarding.categories.newPlaceholder': 'Например, Спорт',
  'onboarding.categories.add': 'Добавить',

  'onboarding.goal.title': 'Первая цель',
  'onboarding.goal.subtitle': 'На что копите? На главном экране появится прогресс-бар.',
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
    'Пока нечего считать. Запишите первую трату — здесь появятся разбивка по категориям, динамика и календарь списаний.',
  'analytics.noticeAction': 'Записать расход',
  'analytics.monthsHint': '{count} мес.',

  // Крупные цифры над отчётами
  'analytics.subscriptionsMonth': 'Подписки за месяц',
  'analytics.subscriptionsHint':
    '{paid} оплачено + {upcoming} предстоит. В расходах — только оплаченное.',
  'analytics.subscriptionsEmpty':
    'Активных подписок нет — добавьте их в разделе «Подписки».',
  'analytics.forecast': 'Прогноз до конца месяца',
  'analytics.forecastNoIncome':
    'Доход не указан, сравнить не с чем. Его можно задать в профиле.',
  'analytics.forecastOver': 'Это на {amount} больше дохода.',
  'analytics.forecastWithin': 'Доход {amount} — пока укладываетесь.',
  'analytics.forecastDetail': 'Потрачено {spent}, темп {rate} в день, осталось {days}.',
  'analytics.monthSpent': 'Расходы за месяц',
  'analytics.monthSpentHint': 'По графику подписок: {amount} — в итог не входит.',

  // Доходы и расходы по категориям
  'analytics.incomeAndExpenses': 'Доходы и расходы',
  'analytics.income': 'Доходы',
  'analytics.expenses': 'Расходы',
  'analytics.overspent': 'Перерасход {amount}: траты и подписки больше доходов.',
  'analytics.left': 'Осталось {amount} после трат и подписок.',
  'analytics.noMoney': 'За этот месяц нет ни доходов, ни расходов.',
  'analytics.incomeByCategory': 'Доходы по категориям',
  'analytics.noIncome': 'Доходов за этот месяц нет. Добавьте поступление кнопкой «+ Доход».',
  'analytics.expensesByCategory': 'Расходы по категориям',
  'analytics.noExpenses':
    'Трат нет. Подписки попадают сюда отдельной категорией — вместе с тратами они дают полную картину.',
  'analytics.withinLimit': '{amount} из {limit} · {percent}% лимита',
  'analytics.noLimit': '{amount} · лимита пока что нет',

  // Динамика расходов
  'analytics.dynamics': 'Динамика расходов',
  'analytics.dynamicsMax': 'Больше всего за период: {amount}',
  'analytics.dynamicsEmpty': 'Пока нечего сравнивать — данных за прошлые месяцы нет.',

  // Сравнение месяцев
  'analytics.comparison': 'Сравнение месяцев',
  'analytics.comparisonEmpty': 'В {month} трат не было — сравнивать не с чем.',
  'analytics.comparisonBefore': 'В {month} вы потратили ',
  'analytics.comparisonMore': 'на {percent}% больше',
  'analytics.comparisonLess': 'на {percent}% меньше',
  'analytics.comparisonAfter': ', чем в {month}. Было {previous}, стало {current}.',

  // Средний чек
  'analytics.average': 'Средний чек по категории',
  'analytics.averageCount': 'по {count} тратам',
  'analytics.averageEmpty':
    'Нужно хотя бы две траты в одной категории — тогда посчитаем средний чек.',

  // Календарь списаний и экспорт
  'analytics.calendar': 'Календарь списаний',
  'analytics.calendar.a11y': 'Списания {date}',
  'analytics.calendar.projected': ' · предстоит',
  'analytics.calendar.hint': 'Нажмите на закрашенный день — покажу, что списали.',
  'analytics.calendarNote':
    'Итого за месяц: {total}. Закрашенные дни — списания, обведённый — сегодня.',
  'analytics.export': 'Экспорт отчёта',
  'analytics.exportHint':
    '{count} в {month}. Файл откроется в таблицах: дата, категория, комментарий, сумма.',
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
  'export.csv.subscriptions': 'Подписки по графику (справочно)',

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
  'balance.subscriptionsIncluded': 'В том числе списания подписок {amount}',
  'balance.monthlyIncome': 'Доход в месяц: {amount}',
  'balance.monthlyIncomeUnknown': 'не указан',
  'balance.planDiff': 'Факт {fact} · {diff} к плану',
  'balance.goalsSaved': 'Отложено в целях: {amount}',
  'balance.goalsA11y': 'Открыть цели и пополнить накопления',
  'balance.prevMonth': 'Предыдущий месяц',
  'balance.nextMonth': 'Следующий месяц',
  'balance.search': 'Поиск: категория, комментарий или сумма',
  'balance.emptySearchTitle': 'Ничего не найдено',
  'balance.emptySearchText':
    'Попробуйте другой запрос, снимите фильтры или выберите другой месяц.',
  'balance.emptyMonthTitle': 'За этот месяц пусто',
  'balance.emptyMonthText': 'Выберите другой месяц или снимите фильтр по категории.',
  'balance.emptyAllTitle': 'Операций пока нет',
  'balance.emptyAllText':
    'Добавьте первый доход или расход — баланс и отчёты наполнятся сами.',
  'balance.addExpense': '+ Расход',
  'balance.addIncome': '+ Доход',
  'balance.deleteIncomeTitle': 'Удалить доход?',
  'balance.deleteExpenseTitle': 'Удалить расход?',
  'balance.deleteText': '{title} на {amount}. Запись исчезнет из баланса и из отчётов.',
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
  'balance.operationEditA11y': 'Изменить запись {title}',
  'balance.operationDeleteA11y': 'Удалить операцию',
  'balance.operationDelete': 'Удалить',

  // ── Шторка «Остаток и доход» ─────────────────────────────────────────────
  'money.title': 'Остаток и доход',
  'money.balance': 'Начальный остаток',
  'money.balanceHint':
    'Сумма на момент регистрации. Текущий баланс считается от неё: плюс доходы, минус расходы.',
  'money.income': 'Доход в месяц',
  'money.incomeUnknown': 'не указан',
  'money.incomeHint':
    'Нужен для «Доступно в этом месяце» и прогноза в аналитике. Можно оставить пустым — тогда эти две цифры просто не показываются.',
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
  'goals.emptyText': 'Заведите цель — прогресс появится и здесь, и на главном экране.',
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
  'goals.form.target': 'Сколько нужно накопить',
  'goals.form.targetPlaceholder': 'Сумма, {currency}',
  'goals.form.deadline': 'Срок',
  'goals.form.deadlineA11y': 'Изменить срок цели',
  'goals.form.depositLabel': 'Пополнить или снять',
  'goals.form.depositAction': 'Пополнить',
  'goals.form.depositHint': 'Сумма пополнения; с минусом — чтобы снять накопленное.',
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
    'Возьмите что-нибудь из предложенных ниже или создайте своё.',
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
    '«{name}» пропадёт из выбора, но уже внесённые записи сохранят её название.',
  'categories.deleteConfirm': 'Удалить',
  'categories.deleteKeep': 'Оставить',

  // ── Шторка категории ─────────────────────────────────────────────────────
  'categorySheet.title.edit': 'Категория',
  'categorySheet.title.new': 'Новая категория',
  'categorySheet.namePlaceholder': 'Например, Спорт',
  'categorySheet.limit': 'Лимит в месяц',
  'categorySheet.limitPlaceholder': 'Необязательно',
  'categorySheet.icon': 'Иконка',
  'categorySheet.errorName': 'Введите название категории.',
  'categorySheet.delete': 'Удалить категорию',

  // ── Уведомления ──────────────────────────────────────────────────────────
  'notifications.channel': 'Напоминания',
  'notifications.charge.title': 'Списание прошло',
  'notifications.charge.body': '{name} — {amount}. Запись уже в журнале.',
  'notifications.charges.title': 'Списания прошли',
  'notifications.charges.body': '{count} на {amount}. Записи в журнале.',
  'notifications.trial.title': 'Пробный период заканчивается',
  'notifications.trial.body': 'Завтра с «{name}» начнут списывать {amount}.',
  'notifications.access.title': 'Доступ заканчивается',
  'notifications.access.body': 'Завтра закончится доступ к «{name}» — подписка отменена.',
  'notifications.limit.title': 'Лимит исчерпан',
  'notifications.limit.body': '«{name}»: {spent} из {limit} за месяц.',
  'notifications.goal.title': 'Цель накоплена',
  'notifications.goal.body': '«{title}» — {amount}.',
  'notifications.goalDeadline.title': 'Срок цели подходит',
  'notifications.goalDeadline.body':
    'До «{title}» три дня, осталось накопить {amount}.',
  'notifications.negative.title': 'Свободные деньги в минусе',
  'notifications.negative.body':
    'Ушёл в минус на {amount}: потрачено и отложено больше, чем есть.',
  'notifications.pending.title': 'Запись ещё не отправлена',
  'notifications.pending.expenseBody':
    'Расход сохранён на телефоне и ждёт интернета. Он не потеряется — уйдёт сам.',
  'notifications.pending.incomeBody':
    'Доход сохранён на телефоне и ждёт интернета. Он не потеряется — уйдёт сам.',
  'notifications.daily.title': 'Запиши траты',
  'notifications.daily.body':
    'Сегодня ещё ничего не записано. Полминуты — и картина месяца останется верной.',
  'notifications.weekly.title': 'Итоги недели',
  'notifications.weekly.body': 'Потрачено — {spent}, доход — {earned}.',
  'notifications.recheck.title': 'Сверь остаток',
  'notifications.recheck.body':
    'Начался новый месяц. Сравни расчётный баланс с реальным — так цифры не разъедутся.',

  // ── Главный экран ────────────────────────────────────────────────────────
  'home.greeting': 'Привет, {name}',
  'home.friendName': 'друг',
  'home.sync.loading': 'Читаем профиль…',
  'home.sync.synced': 'Профиль синхронизирован с Firestore',
  'home.sync.offline': 'Офлайн-режим: показан локальный кэш',
  'home.hero.label': 'Свободно сейчас',
  'home.hero.more': 'Подробнее ›',
  'home.hero.a11y': 'Расшифровать свободную сумму',
  'home.addRecord': '+ Записать расход или доход',
  'home.addRecordA11y': 'Записать расход или доход',
  'home.attention': 'Требует внимания',
  'home.upcoming': 'Скоро списания',
  'home.upcomingAll': 'Все подписки →',
  'home.goals': 'Цели',
  'home.goalsNoDeadline': 'без срока',
  'home.goalsLeft': ' · осталось {days}',
  'home.goalProgress': '{saved} из {target}',
  'home.goalsAll': 'Все цели ({count}) →',
  'home.goalsAllPlain': 'Все цели →',
  'home.goalsCreate': 'Поставить цель →',
  'home.goalsOpenA11y': 'Открыть цели и пополнить накопления',
  'home.goalsOpenAllA11y': 'Открыть все цели',
  'home.operations': 'Последние операции',
  'home.operationsAll': 'Все операции →',
  'home.operationsOpenA11y': 'Открыть все операции',
  'home.overLimit': '{name}: {spent} из {limit}',
  'home.overLimitAlmost': ' — лимит почти исчерпан',
  'home.overLimitExceeded': ' — лимит превышен',
  'home.tomorrow': 'Завтра',
  'home.inDays': 'Через {days}',
  'home.chargeSoon': '{when} спишут {amount} — {name}',
  'home.deficit': 'В этом месяце перерасход {amount}',
  'home.noPlan': 'Доход в месяц не указан — прогноз считается без плана',
  'home.setPlan': 'Указать',
  'home.goalReached': 'Цель «{title}» накоплена',
  'home.goalsSaved': '{amount} уже в целях',
  'home.upcomingToEnd': '{amount} спишут до конца месяца',
  'home.whatToRecord': 'Что записать?',
  'home.whatToRecordText': 'Откроется форма ввода с выбором даты.',
  'home.repeatLast': 'Как в последний раз · {amount} {title}',
  'home.recorded': 'Записано · {amount}',
  'home.repeatFailedExpense': 'Не удалось повторить расход.',
  'home.repeatFailedIncome': 'Не удалось повторить доход.',
  'home.profileFailed': 'Не удалось загрузить профиль.',
  'home.upcomingEmpty':
    'Подписок пока нет. Добавьте их — и здесь появятся ближайшие списания, чтобы не забыть об оплате.',
  'home.upcomingEmptyAction': 'Добавить подписку',
  'home.goalsEmptyHint':
    'Цели пока нет. Поставьте её — и здесь появится прогресс: сколько уже отложено и сколько осталось.',
  'home.goalsEmptyAction': 'Поставить цель',
  'home.operationsEmpty':
    'Записей пока нет. Внесите первую трату или доход — они появятся здесь, а Баланс начнёт считать остаток.',
  'home.operationsEmptyAction': 'Записать',
  'home.expense': 'Расход',
  'home.income': 'Доход',

  // ── Главный экран: расшифровка «свободно» ────────────────────────────────
  'home.free.subtitle':
    'Столько можно тратить, не трогая отложенное на цели и помня о том, что ещё спишут.',
  'home.free.howTitle': 'Как получилось',
  'home.free.balance': 'Баланс',
  'home.free.balanceHint': 'Все доходы минус все траты и списания подписок.',
  'home.free.goalsMinus': 'Минус отложено в целях',
  'home.free.goalsMinusHint': 'Деньги, которые ты уже распределил и не планируешь тратить.',
  'home.free.upcomingMinus': 'Минус списания до конца месяца',
  'home.free.upcomingMinusHint':
    'Подписки по графику: с сегодняшнего дня до последнего дня месяца.',
  'home.free.free': 'Свободно',
  'home.free.freeHint': 'Баланс минус отложенное и минус предстоящие списания.',
  'home.free.monthTitle': 'Этот месяц',
  'home.free.income': 'Доходы',
  'home.free.incomeHint': 'Фактические поступления за месяц, а не план.',
  'home.free.outcome': 'Траты',
  'home.free.outcomeHint': 'Записанные траты; списания подписок уже внутри.',
  'home.free.left': 'Осталось за месяц',
  'home.free.leftHint': 'Доходы минус траты за этот месяц.',
  'home.free.note':
    'Из трат {charged} — списания подписок. Ещё {planned} они стоят по графику в месяц.',

  // ── Подписки ─────────────────────────────────────────────────────────────
  'subscriptions.activeCount': 'Активных подписок:',
  'subscriptions.monthlyTotal': 'Общие расходы в месяц:',
  // Нижняя строка карточки подписки: она же на Главной в блоке «Скоро списания».
  'subscriptions.card.accessUntil': 'Доступ до {date}',
  'subscriptions.card.trialUntil': 'Пробный период до {date}',
  'subscriptions.card.expired': '⚠️ Подписка истекла — продлите или отмените',
  'subscriptions.card.dueToday': '⚠️ Оплата сегодня!',
  'subscriptions.card.daysLeft': 'Осталось {days}',
  'subscriptions.card.chargedOn': 'Списывается {date}',

  'subscriptions.subtitle': 'Контролируйте свои регулярные платежи и не переплачивайте',
  'subscriptions.add': 'Добавить подписку',
  'subscriptions.loading': 'Загружаем подписки…',
  'subscriptions.loadError': 'Не удалось загрузить подписки',
  'subscriptions.rulesHint':
    'Похоже, правила Firestore ещё не разрешают читать подписки. Опубликуйте их:',
  'subscriptions.archiveEmptyTitle': 'Архив пуст',
  'subscriptions.archiveEmptyText':
    'Сюда попадают отменённые подписки, у которых закончился оплаченный доступ. Они пропадают из основного списка, но история платежей остаётся в расходах.',
  'subscriptions.emptyTitle': 'Пока нет ни одной подписки',
  'subscriptions.emptyText':
    'Добавьте первую — приложение посчитает расходы в месяц и напомнит о списании.',
  'subscriptions.filterEmptyTitle': 'В этой категории пусто',
  'subscriptions.filterEmptyText': 'Выберите другой фильтр — подписки остались в списке.',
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
  'subscriptions.perMonth': '/ мес',
  'subscriptions.perYear': '/ год',
  'subscriptions.swipeCancel': 'Отменить',

  // Действия, ошибки и подтверждения
  'subscriptions.action.changeDate': 'перенести дату',
  'subscriptions.action.cancel': 'отменить подписку',
  'subscriptions.action.delete': 'удалить подписку',
  'subscriptions.action.pause': 'поставить на паузу',
  'subscriptions.action.resume': 'возобновить подписку',
  'subscriptions.action.note': 'сохранить заметку',
  'subscriptions.action.reminder': 'сохранить напоминание',
  'subscriptions.action.create': 'сохранить подписку',
  'subscriptions.noSession': 'Нет активной сессии',
  'subscriptions.changeDateTitle': 'Изменить дату списания',
  'subscriptions.changeDateText': '{name}: сейчас списание {date}. Перенести?',
  'subscriptions.shiftDays': 'На {days}',
  'subscriptions.keep': 'Оставить',
  'subscriptions.cancelTitle': 'Отменить подписку?',
  'subscriptions.cancelConfirm': 'Отменить',
  'subscriptions.cancelText': '{name}: списаний больше не будет, доступ сохранится до {date}.',

  // Совет под списком
  'subscriptions.tip.title': 'Совет',
  'subscriptions.tip.more': 'Узнать больше',
  'subscriptions.tipHowTitle': 'Как считается совет',
  'subscriptions.tipHowText':
    'Приложение ищет категорию с наибольшим числом платных подписок и предлагает отказаться от самой дешёвой из них — это самая безболезненная экономия. Годовая сумма — это её месячная стоимость × 12.',
  'subscriptions.tip.duplicates':
    'Вы платите за {count} категории «{category}». Откажитесь от «{name}» и сэкономьте {amount} в год.',
  'subscriptions.tip.trial':
    'Пробный период «{name}» закончится через {days} — если сервис не нужен, отмените заранее, чтобы не платить.',
  'subscriptions.tip.allClear':
    'Дублей по категориям нет и активных пробных периодов тоже — пока всё под контролем.',

  // Добавление подписки
  'subscriptions.add.close': 'Закрыть добавление подписки',
  'subscriptions.add.title': 'Новая подписка',
  'subscriptions.add.catalogTitle': 'Выбор сервиса',
  'subscriptions.add.formTitle': 'Данные подписки',
  'subscriptions.add.choiceHint':
    'Выберите готовый сервис — название, тариф и цену подставим сами. Или заполните всё вручную.',
  'subscriptions.add.pickService': 'Выбрать существующий сервис',
  'subscriptions.add.customService': 'Добавить свой сервис',
  'subscriptions.add.customServiceHint': 'Название, категория, цена и дата списания',
  'subscriptions.add.notInList': 'Своего сервиса нет в списке',
  'subscriptions.add.fillManually': 'Заполнить вручную',
  'subscriptions.add.name': 'Название',
  'subscriptions.add.namePlaceholder': 'Например, Spotify Premium',
  'subscriptions.add.category': 'Категория',
  'subscriptions.add.plan': 'Тариф (необязательно)',
  'subscriptions.add.planPlaceholder': 'Индивидуальный',
  'subscriptions.add.price': 'Цена',
  'subscriptions.add.pricePlaceholder': '9,99',
  'subscriptions.add.perMonth': 'В месяц',
  'subscriptions.add.perYear': 'В год',
  'subscriptions.add.nextPayment': 'Следующее списание',
  'subscriptions.add.inDays': 'Через {days}',
  'subscriptions.add.less': 'Меньше',
  'subscriptions.add.more': 'Больше',
  'subscriptions.add.trial': 'Пробный период',
  'subscriptions.add.trialHint': 'В списке покажем {zero} и метку Trial до даты окончания',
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
  'subscriptions.status.expired': 'Истекла — продлите или отмените',
  'subscriptions.note': 'Заметка',
  'subscriptions.note.work': 'Работа',
  'subscriptions.note.personal': 'Личное',
  'subscriptions.reminder': 'Напомнить о списании',
  'subscriptions.reminder.1': 'За 1 день',
  'subscriptions.reminder.3': 'За 3 дня',
  'subscriptions.daysLeftLabel': 'Осталось до конца подписки',
  'subscriptions.expiredShort': 'Истекла',
  'subscriptions.until': 'До {date}',
  'subscriptions.cost': 'Стоимость',
  'subscriptions.nextPayment': 'Следующее списание',
  'subscriptions.history': 'История платежей',
  'subscriptions.historyEmpty':
    'Оплат пока не было. Первая запись появится в день списания и попадёт в расходы.',
  'subscriptions.paidTotal': 'Всего оплачено: {total}',
  'subscriptions.accessUntil': ' · доступ до {date}',
  'subscriptions.cancelSection': 'Отмена',
  'subscriptions.cancelHint':
    'Отмена оформляется на стороне сервиса: откройте сайт {name} → раздел «Аккаунт» или «Подписка» → «Отменить подписку». Отметка здесь нужна, чтобы приложение перестало напоминать о платеже и не считало его в расходах.',
  'subscriptions.alreadyCancelled': 'Подписка отменена',
  'subscriptions.cancelSubscription': 'Отменить подписку',
  'subscriptions.resume': 'Возобновить',
  'subscriptions.noPause': 'Сервис не поддерживает паузу — доступна только отмена.',
  'subscriptions.delete': 'Удалить подписку',
  'subscriptions.deleteTitle': 'Удалить подписку?',
  'subscriptions.deleteText':
    '{name} исчезнет из списка. Записи о прошлых списаниях останутся в расходах — история платежей не удаляется.',
  'subscriptions.deleteConfirm': 'Удалить',
  'subscriptions.cancelDetailsText':
    '{name} останется доступна до {date}. Возврат за текущий оплаченный период сервис обычно не делает.',
} as const;

export type TranslationKey = keyof typeof ru;
