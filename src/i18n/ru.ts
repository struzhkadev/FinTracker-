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
  // «Отмена» — выход из диалога без действия, «Остаться» — ответ на
  // «Выйти из аккаунта?». Это разные кнопки, поэтому и ключи разные.
  'common.cancel': 'Отмена',
  'common.stay': 'Остаться',
  'common.close': 'Закрыть',
  'common.gotIt': 'Понятно',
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

  'analytics.notice': 'Расходов пока нет. Добавьте первую трату — отчёты ниже наполнятся сами.',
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
  'analytics.calendarNote':
    'Итого за месяц: {total}. Закрашенные дни — уже списано, обведённые — предстоит.',
  'analytics.export': 'Экспорт отчёта',
  'analytics.exportHint':
    '{count} в {month}. Файл откроется в таблицах: дата, категория, комментарий, сумма.',
  'analytics.shareCsv': 'Поделиться CSV',
  'analytics.shareTitle': 'Отчёт: {month}',
  'analytics.shareFailed': 'Не удалось поделиться',
  'analytics.shareFailedText': 'Попробуйте ещё раз.',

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
} as const;

export type TranslationKey = keyof typeof ru;
