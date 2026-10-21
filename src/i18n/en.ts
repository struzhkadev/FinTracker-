/**
 * Английский словарь.
 *
 * Тип `Record<TranslationKey, string>` — это и есть проверка полноты: если
 * в русском появился новый ключ, а здесь его нет, падает компиляция.
 * Поэтому «забыть перевести строку» технически невозможно.
 */
import type { TranslationKey } from './ru';

export const en: Record<TranslationKey, string> = {
  // ── Common ───────────────────────────────────────────────────────────────
  'common.back': '← Back',
  'common.backA11y': 'Back',
  'common.cancel': 'Cancel',
  'common.stay': 'Stay',
  'common.close': 'Close',
  'common.gotIt': 'Got it',
  'common.soon': 'soon',
  'common.viewer': 'User',
  'common.goals': 'Goals',
  'common.comment': 'Comment',
  'common.when': 'When',
  'common.saving': 'Saving…',
  'common.saveError': 'Could not save the record.',
  'common.saveErrorTitle': 'Record not saved',
  'date.today': 'Today',
  'date.yesterday': 'Yesterday',
  'date.beforeYesterday': 'Two days ago',

  // ── Calendar ─────────────────────────────────────────────────────────────
  'calendar.close': 'Close the calendar',
  'calendar.prev': 'Previous month',
  'calendar.next': 'Next month',
  'calendar.selected': 'Selected: {date}',

  // ── Entry form ───────────────────────────────────────────────────────────
  'entry.customSource': 'Custom source',
  'entry.customSourceShort': 'Custom',
  'entry.openCategories': 'Open categories',
  'entry.sourceNamePlaceholder': 'Source name',
  'entry.pickDate': 'Pick a date in the calendar',
  'entry.otherDate': 'Another date',

  // ── Bottom navigation ────────────────────────────────────────────────────
  'tabs.balance': 'Balance',
  'tabs.analytics': 'Analytics',
  'tabs.home': 'Home',
  'tabs.subscriptions': 'Subscriptions',
  'tabs.profile': 'Profile',

  // ── Profile ──────────────────────────────────────────────────────────────
  'profile.title': 'Profile',
  'profile.status.active': 'Active',
  'profile.status.unverified': 'Email not confirmed',

  'profile.settings.title': 'Settings',
  'profile.settings.subtitle': 'Categories, currency, data',
  'profile.settings.categories': 'Expense and income categories',
  'profile.settings.currency': 'Currency and amount format',
  'profile.settings.theme': 'Appearance',
  'profile.settings.export': 'Export data',
  'profile.settings.about': 'About the app',
  'profile.settings.language': 'App language',

  'profile.notifications.title': 'Notifications',
  'profile.notifications.subtitle': 'Notification preferences',
  'profile.notifications.subscriptions': 'About subscriptions',
  'profile.notifications.analytics': 'About analytics',
  'profile.notifications.balance': 'About balance',
  'profile.notifications.goals': 'About goals',
  'profile.notifications.all': 'All app notifications',

  'profile.signOut': 'Sign out',
  'profile.signOut.pending': 'Signing out…',
  'profile.signOut.hint': 'End the session and sign out',
  'profile.signOut.confirmTitle': 'Sign out?',
  'profile.signOut.confirmText': 'The session will end, you will need to sign in again.',
  'profile.signOut.confirmAction': 'Sign out',

  // ── Sign in ──────────────────────────────────────────────────────────────
  'signIn.tagline': 'Subscriptions, expenses and goals — all in one place',
  'signIn.emailLabel': 'Email',
  'signIn.passwordLabel': 'Password',
  'signIn.passwordPlaceholder': 'At least 6 characters',
  'signIn.forgot': 'Forgot password?',
  'signIn.forgotPending': 'Sending…',
  'signIn.submit': 'Sign in',
  'signIn.divider': 'or',
  'signIn.google': 'Continue with Google',
  'signIn.noAccount': 'No account yet?',
  'signIn.createAccount': 'Create one',
  'signIn.legal': 'By continuing you agree to the terms of use and the privacy policy.',
  'signIn.error.emptyFields': 'Enter your email and password.',
  'signIn.error.emailRequired': 'Enter your email — the reset link will be sent to it.',
  'signIn.resetSent': 'A password reset email has been sent to {email}.',
  'signIn.firebaseMissing.title': 'The project is not connected to Firebase yet',
  'signIn.firebaseMissing.text':
    'Fill in `.env` from `.env.example` and add `google-services.json` — step-by-step instructions are in docs/00-setup-windows.md.',

  // ── Sign up ──────────────────────────────────────────────────────────────
  'signUp.title': 'Create account',
  'signUp.subtitle': 'A confirmation link will be sent to the email you enter.',
  'signUp.nameLabel': 'Name',
  'signUp.namePlaceholder': 'How should we address you',
  'signUp.emailLabel': 'Email',
  'signUp.passwordLabel': 'Password',
  'signUp.passwordPlaceholder': 'At least {count} characters',
  'signUp.confirmLabel': 'Repeat password',
  'signUp.confirmPlaceholder': 'Once more',
  'signUp.submit': 'Create account',
  'signUp.hasAccount': 'Already have an account?',
  'signUp.signIn': 'Sign in',
  'signUp.error.emailEmpty': 'Enter your email address.',
  'signUp.error.emailInvalid': 'Check the email address — it looks incorrect.',
  'signUp.error.passwordShort': 'The password must be at least {count} characters.',
  'signUp.error.passwordMismatch': 'The passwords do not match.',

  // ── Email verification ───────────────────────────────────────────────────
  'verify.title': 'Confirm your email',
  'verify.subtitle':
    'We sent an email with a link to {email}. Open it and follow the link — this screen will update automatically.',
  'verify.emailFallback': 'your email',
  'verify.notVerified': 'The email is not confirmed yet. Open the email and follow the link.',
  'verify.resent': 'The email has been sent again. Check your inbox and the Spam folder.',
  'verify.offline':
    'Could not check the status: no connection to Firebase. Check your internet — this screen will update as soon as it is back.',
  'verify.check': 'I confirmed my email',
  'verify.resend': 'Send the email again',
  'verify.resendCooldown': 'Send the email again ({seconds} s)',
  'verify.hint':
    'No email? Check the Spam folder. The link expires after a while — if it is out of date, send the email again.',
  'verify.signOut': 'Sign out',

  // ── Not found ────────────────────────────────────────────────────────────
  'notFound.title': 'Page not found',
  'notFound.subtitle': 'There is no such screen in the app.',
  'notFound.home': 'Go home',

  // ── Firebase errors ──────────────────────────────────────────────────────
  'errors.emailInUse': 'This email is already registered. Sign in or reset your password.',
  'errors.invalidEmail': 'Check the email address — it looks incorrect.',
  'errors.emailRequired': 'Enter your email address.',
  'errors.weakPassword': 'The password is too weak: at least 6 characters are required.',
  'errors.passwordRequired': 'Enter your password.',
  'errors.invalidCredential': 'Wrong email or password.',
  'errors.userDisabled': 'This account is blocked.',
  'errors.tooManyRequests': 'Too many attempts. Wait a few minutes and try again.',
  'errors.network': 'No internet connection. Check your network and try again.',
  'errors.providerDisabled': 'This sign-in method is disabled in the Firebase project settings.',
  'errors.recentLogin': 'Sign in again to perform this action.',
  'errors.internal': 'Internal Firebase error. Try again.',
  'errors.unknown': 'Something went wrong. Try again.',

  // ── Presets: expense categories ──────────────────────────────────────────
  'category.food': 'Food',
  'category.transport': 'Transport',
  'category.entertainment': 'Entertainment',
  'category.housing': 'Housing',
  'category.health': 'Health',
  'category.mobile': 'Mobile',
  'category.clothes': 'Clothes',
  'category.other': 'Other',
  // Service category for subscription charges: created by the payment schedule,
  // not by the user (see expenses/repository).
  'category.subscriptions': 'Subscriptions',

  // ── Presets: income sources ──────────────────────────────────────────────
  'income.salary': 'Salary',
  'income.freelance': 'Freelance',
  'income.gift': 'Gifts',
  'income.interest': 'Interest and deposits',
  'income.cashback': 'Cashback',
  'income.other': 'Other',

  // ── Presets: currencies ──────────────────────────────────────────────────
  'currency.BYN': 'Belarusian ruble',
  'currency.USD': 'US dollar',
  'currency.EUR': 'Euro',
  'currency.RUB': 'Russian ruble',
  'currency.PLN': 'Polish zloty',
  'currency.KZT': 'Kazakhstani tenge',
  'currency.UAH': 'Ukrainian hryvnia',
  'currency.GEL': 'Georgian lari',

  // ── Onboarding ───────────────────────────────────────────────────────────
  'onboarding.step': 'Step {current} of {total}',
  'onboarding.next': 'Next',
  'onboarding.back': 'Back',
  'onboarding.done': 'Done',
  'onboarding.skip': 'Skip this step',
  'onboarding.saveError': 'Could not save the data. Check your connection and try again.',
  'onboarding.amountLabel': 'Amount',
  'onboarding.currencyHint': 'Currency: {symbol}',

  'onboarding.income.title': 'Monthly income',
  'onboarding.income.subtitle': 'Helps estimate how much you can spend and build forecasts.',
  'onboarding.income.hint': 'You can leave it empty and fill it in later.',

  'onboarding.balance.title': 'Current balance',
  'onboarding.balance.subtitle': 'How much money you have now. Used for the rest of the month.',
  'onboarding.balance.hint': 'You can leave it empty and fill it in later.',

  'onboarding.categories.title': 'Expense categories',
  'onboarding.categories.subtitle': 'Pick the ones you need — expenses will be filed under them.',
  'onboarding.categories.presets': 'Standard set',
  'onboarding.categories.custom': 'Your categories',
  'onboarding.categories.empty': 'None yet — you can add them below.',
  'onboarding.categories.newLabel': 'New category',
  'onboarding.categories.newPlaceholder': 'For example, Sport',
  'onboarding.categories.add': 'Add',

  'onboarding.goal.title': 'First goal',
  'onboarding.goal.subtitle': 'What are you saving for? A progress bar will appear on the home screen.',
  'onboarding.goal.nameLabel': 'Name',
  'onboarding.goal.namePlaceholder': 'For example, Vacation',
  'onboarding.goal.amountLabel': 'How much to save, {symbol}',
  'onboarding.goal.deadlineLabel': 'Deadline',
  'onboarding.goal.dueTo': 'Save up by {date}',
  'onboarding.goal.option3m': '3 months',
  'onboarding.goal.option6m': '6 months',
  'onboarding.goal.option1y': '1 year',
  'onboarding.goal.option2y': '2 years',
  'onboarding.goal.otherDate': 'Another date',

  // ── Analytics ────────────────────────────────────────────────────────────
  'analytics.calendar.empty': 'No charges this month.',
  'analytics.calendar.day': '{day}',

  'analytics.notice': 'No spending yet. Add your first expense — the reports below will fill in.',
  'analytics.monthsHint': '{count} mo.',

  // Big numbers above the reports
  'analytics.subscriptionsMonth': 'Subscriptions this month',
  'analytics.subscriptionsHint':
    '{paid} paid + {upcoming} upcoming. Spending shows paid charges only.',
  'analytics.subscriptionsEmpty': 'No active subscriptions — add some in Subscriptions.',
  'analytics.forecast': 'Forecast to the end of the month',
  'analytics.forecastNoIncome':
    'Income is not set, so there is nothing to compare with. You can set it in your profile.',
  'analytics.forecastOver': 'That is {amount} more than your income.',
  'analytics.forecastWithin': 'Income {amount} — you are within it so far.',
  'analytics.forecastDetail': 'Spent {spent}, pace {rate} per day, {days} left.',
  'analytics.monthSpent': 'Spending this month',
  'analytics.monthSpentHint': 'Subscriptions on schedule: {amount} — not included in the total.',

  // Income and spending by category
  'analytics.incomeAndExpenses': 'Income and spending',
  'analytics.income': 'Income',
  'analytics.expenses': 'Spending',
  'analytics.overspent': 'Overspent by {amount}: spending and subscriptions are above income.',
  'analytics.left': '{amount} left after spending and subscriptions.',
  'analytics.noMoney': 'No income or spending this month.',
  'analytics.incomeByCategory': 'Income by category',
  'analytics.noIncome': 'No income this month. Add some with the “+ Income” button.',
  'analytics.expensesByCategory': 'Spending by category',
  'analytics.noExpenses':
    'No spending yet. Subscriptions land here as their own category — together with spending they show the full picture.',
  'analytics.withinLimit': '{amount} of {limit} · {percent}% of the limit',
  'analytics.noLimit': '{amount} · no limit set yet',

  // Spending over time
  'analytics.dynamics': 'Spending over time',
  'analytics.dynamicsMax': 'Highest in the period: {amount}',
  'analytics.dynamicsEmpty': 'Nothing to compare yet — there is no data for previous months.',

  // Month comparison
  'analytics.comparison': 'Month comparison',
  'analytics.comparisonEmpty': 'No spending in {month} — nothing to compare with.',
  'analytics.comparisonBefore': 'In {month} you spent ',
  'analytics.comparisonMore': '{percent}% more',
  'analytics.comparisonLess': '{percent}% less',
  'analytics.comparisonAfter': ' than in {month}. Was {previous}, now {current}.',

  // Average expense
  'analytics.average': 'Average expense by category',
  'analytics.averageCount': 'across {count} expenses',
  'analytics.averageEmpty':
    'At least two expenses in one category are needed to compute the average.',

  // Charge calendar and export
  'analytics.calendar': 'Charge calendar',
  'analytics.calendarNote':
    'Total for the month: {total}. Filled days are already charged, outlined days are upcoming.',
  'analytics.export': 'Export the report',
  'analytics.exportHint':
    '{count} in {month}. The file opens in a spreadsheet: date, category, comment, amount.',
  'analytics.shareCsv': 'Share CSV',
  'analytics.shareTitle': 'Report: {month}',
  'analytics.shareFailed': 'Could not share',
  'analytics.shareFailedText': 'Try again.',

  // ── Home screen ──────────────────────────────────────────────────────────
  'home.greeting': 'Hi, {name}',
  'home.friendName': 'friend',
  'home.sync.loading': 'Loading profile…',
  'home.sync.synced': 'Profile synced with Firestore',
  'home.sync.offline': 'Offline mode: showing the local cache',
  'home.hero.label': 'Free right now',
  'home.hero.more': 'Details ›',
  'home.hero.a11y': 'Explain the free amount',
  'home.addRecord': '+ Add expense or income',
  'home.addRecordA11y': 'Add an expense or income',
  'home.attention': 'Needs attention',
  'home.upcoming': 'Upcoming charges',
  'home.upcomingAll': 'All subscriptions →',
  'home.goals': 'Goals',
  'home.goalsNoDeadline': 'no deadline',
  'home.goalsLeft': ' · {days} left',
  'home.goalProgress': '{saved} of {target}',
  'home.goalsAll': 'All goals ({count}) →',
  'home.goalsAllPlain': 'All goals →',
  'home.goalsCreate': 'Set a goal →',
  'home.goalsOpenA11y': 'Open goals and add savings',
  'home.goalsOpenAllA11y': 'Open all goals',
  'home.operations': 'Recent transactions',
  'home.operationsAll': 'All transactions →',
  'home.operationsOpenA11y': 'Open all transactions',
  'home.overLimit': '{name}: {spent} of {limit}',
  'home.overLimitAlmost': ' — limit almost reached',
  'home.overLimitExceeded': ' — limit exceeded',
  'home.tomorrow': 'Tomorrow',
  'home.inDays': 'In {days}',
  'home.chargeSoon': '{when} {amount} will be charged — {name}',
  'home.deficit': 'Overspent this month by {amount}',
  'home.noPlan': 'Monthly income is not set — the forecast has no plan',
  'home.setPlan': 'Set it',
  'home.goalReached': 'Goal “{title}” is fully funded',
  'home.goalsSaved': '{amount} already in goals',
  'home.upcomingToEnd': '{amount} will be charged by the end of the month',
  'home.whatToRecord': 'What do you want to record?',
  'home.whatToRecordText': 'An entry form with a date picker will open.',
  'home.expense': 'Expense',
  'home.income': 'Income',

  // ── Home screen: breakdown of the free amount ────────────────────────────
  'home.free.subtitle':
    'This is what you can spend without touching money set aside for goals, keeping upcoming charges in mind.',
  'home.free.howTitle': 'How it adds up',
  'home.free.balance': 'Balance',
  'home.free.balanceHint': 'All income minus all spending and subscription charges.',
  'home.free.goalsMinus': 'Minus money set aside for goals',
  'home.free.goalsMinusHint': 'Money you have already allocated and do not plan to spend.',
  'home.free.upcomingMinus': 'Minus charges until the end of the month',
  'home.free.upcomingMinusHint':
    'Subscriptions by schedule: from today to the last day of the month.',
  'home.free.free': 'Free',
  'home.free.freeHint': 'Balance minus what is set aside and minus upcoming charges.',
  'home.free.monthTitle': 'This month',
  'home.free.income': 'Income',
  'home.free.incomeHint': 'Actual income for the month, not the plan.',
  'home.free.outcome': 'Spending',
  'home.free.outcomeHint': 'Recorded spending; subscription charges are already included.',
  'home.free.left': 'Left for the month',
  'home.free.leftHint': 'Income minus spending for this month.',
  'home.free.note':
    'Of the spending, {charged} are subscription charges. On schedule they cost {planned} per month.',

  // ── Subscriptions ────────────────────────────────────────────────────────
  'subscriptions.activeCount': 'Active subscriptions:',
  'subscriptions.monthlyTotal': 'Total per month:',
  // Bottom line of a subscription card; it is also shown on Home.
  'subscriptions.card.accessUntil': 'Access until {date}',
  'subscriptions.card.trialUntil': 'Trial until {date}',
  'subscriptions.card.expired': '⚠️ Subscription expired — renew or cancel',
  'subscriptions.card.dueToday': '⚠️ Payment due today!',
  'subscriptions.card.daysLeft': '{days} left',
  'subscriptions.card.chargedOn': 'Charged on {date}',

  'subscriptions.subtitle': 'Keep track of your recurring payments and stop overpaying',
  'subscriptions.add': 'Add a subscription',
  'subscriptions.loading': 'Loading subscriptions…',
  'subscriptions.loadError': 'Could not load subscriptions',
  'subscriptions.rulesHint':
    'It looks like the Firestore rules do not allow reading subscriptions yet. Publish them:',
  'subscriptions.archiveEmptyTitle': 'The archive is empty',
  'subscriptions.archiveEmptyText':
    'Cancelled subscriptions whose paid access has ended land here. They leave the main list, but the payment history stays in your expenses.',
  'subscriptions.emptyTitle': 'No subscriptions yet',
  'subscriptions.emptyText':
    'Add the first one — the app will count your monthly spending and remind you about charges.',
  'subscriptions.filterEmptyTitle': 'Nothing in this category',
  'subscriptions.filterEmptyText': 'Pick another filter — your subscriptions are still in the list.',
  'subscriptions.failed': 'Could not {action}',

  // Categories: the same labels on the chips, the card and the form.
  'subscriptions.category.all': 'All',
  'subscriptions.category.entertainment': 'Entertainment',
  'subscriptions.category.software': 'Software',
  'subscriptions.category.health': 'Health',
  'subscriptions.category.other': 'Other',
  'subscriptions.category.archive': 'Archive',

  'subscriptions.sort': 'Sort',
  'subscriptions.sortClose': 'Close the sort menu',
  'subscriptions.sort.endsAt': 'By end date',
  'subscriptions.sort.priceDesc': 'By price: most expensive first',
  'subscriptions.sort.paymentDate': 'By charge date',

  // Subscription card
  'subscriptions.pausedSuffix': ' · Paused',
  'subscriptions.paused': 'Paused',
  'subscriptions.trial': 'Trial',
  'subscriptions.perMonth': '/ mo',
  'subscriptions.perYear': '/ yr',
  'subscriptions.swipeCancel': 'Cancel',

  // Actions, errors and confirmations
  'subscriptions.action.changeDate': 'move the date',
  'subscriptions.action.cancel': 'cancel the subscription',
  'subscriptions.action.delete': 'delete the subscription',
  'subscriptions.action.pause': 'pause the subscription',
  'subscriptions.action.note': 'save the note',
  'subscriptions.action.reminder': 'save the reminder',
  'subscriptions.action.create': 'save the subscription',
  'subscriptions.noSession': 'No active session',
  'subscriptions.changeDateTitle': 'Change the charge date',
  'subscriptions.changeDateText': '{name}: currently charged on {date}. Move it?',
  'subscriptions.shiftDays': 'By {days}',
  'subscriptions.keep': 'Keep',
  'subscriptions.cancelTitle': 'Cancel the subscription?',
  'subscriptions.cancelConfirm': 'Cancel subscription',
  'subscriptions.cancelText': '{name}: no more charges, access remains until {date}.',

  // Tip under the list
  'subscriptions.tip.title': 'Tip',
  'subscriptions.tip.more': 'Learn more',
  'subscriptions.tipHowTitle': 'How the tip is calculated',
  'subscriptions.tipHowText':
    'The app finds the category with the most paid subscriptions and suggests dropping the cheapest one — that is the least painful saving. The yearly amount is its monthly cost × 12.',
  'subscriptions.tip.duplicates':
    'You pay for {count} in the “{category}” category. Drop “{name}” and save {amount} a year.',
  'subscriptions.tip.trial':
    'The {name} trial ends in {days} — cancel in advance if you do not need it, so you do not pay.',
  'subscriptions.tip.allClear':
    'No duplicate categories and no active trials — everything is under control for now.',

  // Adding a subscription
  'subscriptions.add.close': 'Close the add subscription sheet',
  'subscriptions.add.title': 'New subscription',
  'subscriptions.add.catalogTitle': 'Choose a service',
  'subscriptions.add.formTitle': 'Subscription details',
  'subscriptions.add.choiceHint':
    'Pick a ready service — we will fill in the name, plan and price. Or fill everything in manually.',
  'subscriptions.add.pickService': 'Choose an existing service',
  'subscriptions.add.customService': 'Add your own service',
  'subscriptions.add.customServiceHint': 'Name, category, price and charge date',
  'subscriptions.add.notInList': 'My service is not in the list',
  'subscriptions.add.fillManually': 'Fill in manually',
  'subscriptions.add.name': 'Name',
  'subscriptions.add.namePlaceholder': 'For example, Spotify Premium',
  'subscriptions.add.category': 'Category',
  'subscriptions.add.plan': 'Plan (optional)',
  'subscriptions.add.planPlaceholder': 'Individual',
  'subscriptions.add.price': 'Price',
  'subscriptions.add.pricePlaceholder': '9.99',
  'subscriptions.add.perMonth': 'Per month',
  'subscriptions.add.perYear': 'Per year',
  'subscriptions.add.nextPayment': 'Next charge',
  'subscriptions.add.inDays': 'In {days}',
  'subscriptions.add.less': 'Less',
  'subscriptions.add.more': 'More',
  'subscriptions.add.trial': 'Trial period',
  'subscriptions.add.trialHint': 'The list will show {zero} and a Trial badge until the end date',
  'subscriptions.add.errorName': 'Enter the subscription name',
  'subscriptions.add.errorPrice': 'Enter the price as a number, for example 9.99',
  'subscriptions.add.saveFailed': 'Could not save: {message}',
  'subscriptions.add.saveFailedPlain': 'Could not save the subscription',

  // Subscription details
  'subscriptions.details.close': 'Close the subscription details',
  'subscriptions.status.active': 'Active',
  'subscriptions.status.soon': 'Charging soon',
  'subscriptions.status.cancelled': 'Cancelled',
  'subscriptions.status.expired': 'Expired — renew or cancel',
  'subscriptions.note': 'Note',
  'subscriptions.note.work': 'Work',
  'subscriptions.note.personal': 'Personal',
  'subscriptions.reminder': 'Remind me about the charge',
  'subscriptions.reminder.1': '1 day before',
  'subscriptions.reminder.3': '3 days before',
  'subscriptions.daysLeftLabel': 'Left until the subscription ends',
  'subscriptions.expiredShort': 'Expired',
  'subscriptions.until': 'Until {date}',
  'subscriptions.cost': 'Cost',
  'subscriptions.nextPayment': 'Next charge',
  'subscriptions.history': 'Payment history',
  'subscriptions.historyEmpty':
    'No payments yet. The first entry appears on the charge date and goes into your expenses.',
  'subscriptions.paidTotal': 'Total paid: {total}',
  'subscriptions.accessUntil': ' · access until {date}',
  'subscriptions.cancelSection': 'Cancellation',
  'subscriptions.cancelHint':
    'Cancellation happens on the service side: open the {name} website → “Account” or “Subscription” → “Cancel subscription”. The mark here stops the app from reminding you about the payment and counting it as spending.',
  'subscriptions.alreadyCancelled': 'Subscription cancelled',
  'subscriptions.cancelSubscription': 'Cancel subscription',
  'subscriptions.resume': 'Resume',
  'subscriptions.noPause': 'This service does not support pausing — only cancellation is available.',
  'subscriptions.delete': 'Delete subscription',
  'subscriptions.deleteTitle': 'Delete the subscription?',
  'subscriptions.deleteText':
    '{name} will disappear from the list together with its history. This action cannot be undone.',
  'subscriptions.deleteConfirm': 'Delete',
  'subscriptions.cancelDetailsText':
    '{name} stays available until {date}. Services usually do not refund the current paid period.',
};
