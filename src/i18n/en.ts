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
  'common.done': 'Done',
  'common.save': 'Save',
  'common.stay': 'Stay',
  'common.close': 'Close',
  'common.gotIt': 'Got it',
  'stateScreen.back': 'Go back',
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
  'entry.otherDateChip': '📅 Another date',
  'entry.loadingCategories': 'Loading the list…',
  'entry.errorAmountTooBig': 'The amount is too large: {amount} maximum.',
  'entry.errorCategoryTooLong':
    'The category name is longer than {limit} characters — the server will reject the entry.',
  'entry.exitTitle': 'Leave without saving?',
  'entry.exitText': 'Your data will not be saved.',
  'entry.exitConfirm': 'Leave',
  'entry.newExpense': 'New expense',
  'entry.newIncome': 'New income',
  'entry.editExpense': 'Edit the expense',
  'entry.editIncome': 'Edit the income',
  'entry.amount': 'Amount',
  'entry.category': 'Category',
  'entry.source': 'Source',
  'entry.noCategoriesExpense':
    'Add a category to record an expense.',
  'entry.noSourcesIncome':
    'Add a source to record income.',
  'entry.commentExpensePlaceholder': 'For example, lunch with colleagues',
  'entry.commentIncomePlaceholder': 'For example, October salary',
  'entry.saveExpense': 'Save the expense',
  'entry.saveIncome': 'Save the income',
  'entry.saveChanges': 'Save changes',
  'entry.notSelected': 'Entry not found.',
  'entry.notFound': 'Entry not found or deleted.',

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

  'profile.section.categories': 'Category settings',
  'profile.section.categoriesSubtitle': 'Add or edit categories',
  'profile.section.currency': 'Currency',
  'profile.section.currencySubtitle': '{code} — {name}',
  'profile.section.currencyFallback': 'profile currency',
  'profile.section.language': 'Language',
  'profile.section.languageSubtitle': '{code} — {name}',
  'profile.moneyHint':
    'Fill in the balance and income — we will compute free money.',
  'profile.moneyHintAction': 'Fill in',

  'profile.notifications.title': 'Notification settings',
  'profile.notifications.subtitle': 'Money reminders',
  'profile.notifications.summary': 'Charges, limits, goals and recaps. At most once a day.',
  'profile.notifications.subscriptions': 'About subscriptions',
  'profile.notifications.analytics': 'About analytics',
  'profile.notifications.balance': 'About balance',
  'profile.notifications.goals': 'About goals',
  'profile.notifications.all': 'All in-app notifications',
  'profile.notifications.enable': 'Receive notifications',
  'profile.notifications.on': 'On',
  'profile.notifications.off': 'Off',
  'profile.notifications.singleHint':
    'Subscription charges, limits, goals and the month summary. At most one notification per day.',
  'profile.notifications.what':
    'Charges, limits, goals and a negative balance.',
  'profile.notifications.digest':
    'A weekly recap and a balance check.',

  'profile.sync.online': 'Synced',
  'profile.sync.offline': 'Offline copy',
  'profile.sync.loading': 'Updating…',

  'profile.systemNotifications.title': 'Notifications are disabled in the system',
  'profile.systemNotifications.text':
    'Allow them in the Android settings.',
  'profile.systemNotifications.open': 'Open settings',
  'profile.systemNotifications.later': 'Not now',
  'profile.saveFailedCurrency': 'Could not save the currency.',
  'profile.saveFailedNotification': 'Could not save the notification setting.',
  'profile.saveFailedSignOut': 'Could not sign out.',
  'profile.signOutFailedTitle': 'Sign out failed',

  'profile.signOut': 'Sign out',
  'profile.signOut.pending': 'Signing out…',
  'profile.signOut.hint': 'End the session and sign out',
  'profile.signOut.confirmTitle': 'Sign out?',
  'profile.signOut.confirmText': 'You will have to sign in again.',
  'profile.signOut.question': 'Do you really want to sign out?',
  'profile.signOut.confirmAction': 'Yes, sign out',
  'profile.signOut.cancelAction': 'No, stay',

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
  'signIn.legal': 'By continuing you accept the terms of use.',
  'signIn.error.emptyFields': 'Enter your email and password.',
  'signIn.error.emailRequired': 'Enter your email — the reset link will be sent to it.',
  'signIn.resetSent': 'A password reset email has been sent to {email}.',
  'signIn.firebaseMissing.title': 'The project is not connected to Firebase yet',
  'signIn.firebaseMissing.text':
    'Check .env and google-services.json.',

  // ── Sign up ──────────────────────────────────────────────────────────────
  'signUp.title': 'Create account',
  'signUp.subtitle': 'We will send a confirmation email.',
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
    'A letter was sent to {email}.',
  'verify.emailFallback': 'your email',
  'verify.notVerified': 'Email not confirmed.',
  'verify.resent': 'The email has been sent again. Check your inbox and the Spam folder.',
  'verify.offline':
    'No connection. We will check again when the internet is back.',
  'verify.check': 'I confirmed my email',
  'verify.resend': 'Send the email again',
  'verify.resendCooldown': 'Send the email again ({seconds} s)',
  'verify.hint':
    'No letter? Check Spam or resend it.',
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
  'errors.tooManyRequests': 'Too many attempts. Try again later.',
  'errors.network': 'No internet connection. Check your network and try again.',
  'errors.providerDisabled': 'This sign-in method is disabled in the Firebase project settings.',
  'errors.recentLogin': 'Sign in again to perform this action.',
  'errors.internal': 'Internal Firebase error. Try again.',
  // The most common Google sign-in error: the address is already used with a password.
  'errors.accountExists':
    'The address is already used with a password. Sign in with email.',
  'errors.credentialInUse': 'This account is already linked to another user.',
  'errors.emailChangeNeedsVerification':
    'Confirm the new email and sign in again.',
  'errors.playServicesMissing':
    'No Google Play Services — Google sign-in is unavailable.',
  'errors.providerAlreadyLinked': 'This sign-in method is already linked to the account.',
  'errors.noCurrentUser': 'The session has expired. Sign in again.',
  'errors.cancelled': 'Sign-in cancelled.',
  'errors.unknown': 'Something went wrong. Try again.',
  'errors.permissionDenied':
    'The server rejected the entry. Check the values.',
  'errors.unavailable':
    'No connection. The entry will go out once the network is back.',
  'errors.failedPrecondition': 'The server rejected the entry: check the field values.',
  'errors.resourceExhausted': 'Too many requests. Try again later.',
  'errors.deadlineExceeded': 'The server is taking too long. Try again.',
  'errors.loadFailed': 'Could not load: {what}.',
  'errors.unsavedTitle': 'Changes were not saved',
  'errors.googleSignInFailed':
    'Google did not return data. Try again.',
  'errors.profileFailed': 'Could not load the profile.',
  'subscriptions.chargeFailed': 'Could not record the charge for {name}.',
  'subscriptions.plan.individual': 'Individual',

  // Entities loaded via a subscription: used in error text.
  'data.expenses': 'expenses',
  'data.incomes': 'income',
  'data.categories': 'categories',
  'data.goals': 'goals',
  'data.subscriptions': 'subscriptions',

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
  'onboarding.skipGoalNotice': 'Goal skipped. Press “Done” to finish.',
  'onboarding.saveError': 'Could not save the data. Check your connection and try again.',
  'onboarding.amountLabel': 'Amount',
  'onboarding.currencyHint': 'Currency: {symbol}',
  'onboarding.currency.title': 'Currency',
  'onboarding.currency.subtitle':
    'All amounts will be in this currency.',
  'onboarding.categoryTooLong':
    'The category name “{name}” is longer than {limit} characters — shorten it.',
  'onboarding.goalTitleTooLong': 'The goal title is longer than {limit} characters — shorten it.',
  'onboarding.balanceTooBig': 'The balance is too large — check the amount.',
  'onboarding.incomeTooBig': 'The income is too large — check the amount.',

  'onboarding.income.title': 'Monthly income',
  'onboarding.income.subtitle': 'For the monthly forecast.',
  'onboarding.income.hint': 'You can skip it.',

  'onboarding.balance.title': 'Current balance',
  'onboarding.balance.subtitle': 'How much you have now.',
  'onboarding.balance.hint': 'You can skip it.',

  'onboarding.categories.title': 'Expense categories',
  'onboarding.categories.subtitle': 'Pick what you spend on.',
  'onboarding.categories.presets': 'Standard set',
  'onboarding.categories.custom': 'Your categories',
  'onboarding.categories.empty': 'Empty for now.',
  'onboarding.categories.newLabel': 'New category',
  'onboarding.categories.newPlaceholder': 'For example, Sport',
  'onboarding.categories.add': 'Add',

  'onboarding.goal.title': 'First goal',
  'onboarding.goal.subtitle': 'Progress will show on Home.',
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

  'analytics.notice':
    'No data yet.',
  'analytics.noticeAction': 'Record an expense',
  'analytics.monthsHint': '{count} mo.',

  // Big numbers above the reports
  'analytics.subscriptionsMonth': 'Subscriptions this month',
  'analytics.subscriptionsHint':
    '{paid} paid · {upcoming} upcoming',
  'analytics.subscriptionsCaption':
    'From the schedule: yearly plans are converted to a month. Actual charges are in spending.',
  'analytics.tapSliceHint': 'Tap a category to see its limit',
  'analytics.bubbleHint':
    'Horizontal axis — how many times you spent, vertical — the average check, bubble size — the category total.',
  'analytics.incomeAndExpensesByMonth': 'Income and expenses by month',
  'analytics.barsHint':
    'The window shows four months — swipe sideways to see the rest of the history.',
  'analytics.showAllChecks': 'Show all ({count})',
  'analytics.collapseChecks': 'Collapse',
  'analytics.limitTitle': 'Category limit',
  'analytics.noLimitHint': 'This category has no limit set.',
  'analytics.subscriptionsEmpty': 'No subscriptions.',
  'analytics.forecast': 'Forecast to the end of the month',
  'analytics.forecastNoIncome':
    'Set your income in the profile.',
  'analytics.forecastOver': 'Above income by {amount}.',
  'analytics.forecastWithin': 'Within income {amount}.',
  'analytics.forecastDetail': 'Spent {spent}, pace {rate} per day, {days} left.',
  'analytics.monthSpent': 'Spending this month',
  'analytics.monthSpentHint': 'By schedule: {amount} — not included.',

  // Income and spending by category
  'analytics.incomeAndExpenses': 'Income and spending',
  'analytics.income': 'Income',
  'analytics.expenses': 'Spending',
  'analytics.overspent': 'Overspent by {amount}.',
  'analytics.left': '{amount} left.',
  'analytics.noMoney': 'No income or spending this month.',
  'analytics.incomeByCategory': 'Income by category',
  'analytics.noIncome': 'No income this month.',
  'analytics.expensesByCategory': 'Spending by category',
  'analytics.noExpenses':
    'No expenses this month.',
  'analytics.withinLimit': '{amount} of {limit} · {percent}% of the limit',
  'analytics.noLimit': '{amount} · no limit set yet',

  // Spending over time
  'analytics.dynamics': 'Spending over time',
  'analytics.dynamicsMax': 'Highest in the period: {amount}',
  'analytics.dynamicsEmpty': 'No data for previous months.',

  // Month comparison
  'analytics.comparison': 'Month comparison',
  'analytics.comparisonEmpty': 'No expenses in {month}.',
  'analytics.comparisonBefore': 'In {month} you spent ',
  'analytics.comparisonMore': '{percent}% more',
  'analytics.comparisonLess': '{percent}% less',
  'analytics.comparisonAfter': ' than in {month}. Was {previous}, now {current}.',

  // Average expense
  'analytics.average': 'Average expense by category',
  'analytics.averageCount': 'across {count} expenses',
  'analytics.averageEmpty':
    'Needs at least two expenses in a category.',

  // Charge calendar and export
  'analytics.calendar': 'Charge calendar',
  'analytics.calendar.a11y': 'Charges on {date}',
  'analytics.calendar.projected': ' · upcoming',
  'analytics.calendar.charged': ' · charged',
  'analytics.calendar.hint': 'Tap a filled day to see what was charged.',
  'analytics.calendarNote':
    'Monthly total: {total}.',
  'analytics.export': 'Export the report',
  'analytics.exportHint':
    '{count} in {month}. CSV for spreadsheets.',
  'analytics.shareCsv': 'Share CSV',
  'analytics.shareTitle': 'Report: {month}',
  'analytics.shareFailed': 'Could not share',
  'analytics.shareFailedText': 'Could not share the report. Try again.',

  // ── CSV export ──────────────────────────────────────────────────────────
  'export.csv.title': 'Report: {month}',
  'export.csv.date': 'Date',
  'export.csv.category': 'Category',
  'export.csv.comment': 'Comment',
  'export.csv.amount': 'Amount ({currency})',
  'export.csv.totalExpenses': 'Total expenses',
  'export.csv.subscriptions': 'Subscription charges',
  'export.csv.subscriptionsUpcoming': 'Upcoming subscription charges (not included in the total)',

  // ── Fallback names ──────────────────────────────────────────────────────
  'fallback.noCategory': 'No category',
  'fallback.untitledCategory': 'Untitled',
  'fallback.goalTitle': 'Goal',
  'fallback.incomeCategory': 'Other',
  'fallback.subscriptionName': 'Subscription',

  // ── Balance screen ───────────────────────────────────────────────────────
  'balance.current': 'Current balance',
  'balance.left': 'Left',
  'balance.edit': 'edit',
  'balance.editA11y': 'Edit the balance and income',
  'balance.subscriptionsIncluded': 'Including subscriptions {amount}',
  'balance.monthlyIncome': 'Monthly income: {amount}',
  'balance.monthlyIncomeUnknown': 'not set',
  'balance.planDiff': 'Actual {fact} · {diff} vs plan',
  'balance.goalsSaved': 'Saved in goals: {amount}',
  'balance.goalsA11y': 'Open goals and add savings',
  'balance.prevMonth': 'Previous month',
  'balance.nextMonth': 'Next month',
  'balance.search': 'Search: category, comment or amount',
  'balance.clearSearch': 'Clear search',
  'balance.emptySearchTitle': 'Nothing found',
  'balance.emptySearchText': 'Change the query or filters.',
  'balance.emptyMonthTitle': 'Nothing this month',
  'balance.emptyMonthText': 'Change the month or filter.',
  'balance.emptyAllTitle': 'No entries yet',
  'balance.emptyAllText':
    'Add your first entry.',
  'balance.addExpense': '+ Expense',
  'balance.addIncome': '+ Income',
  'balance.deleteIncomeTitle': 'Delete the income?',
  'balance.deleteExpenseTitle': 'Delete the expense?',
  'balance.deleteText':
    '{title} for {amount}. The entry will disappear from the balance and reports.',
  'balance.deleteConfirm': 'Delete',
  'balance.deleteKeep': 'Keep',
  'balance.deletedIncome': 'Income deleted',
  'balance.deletedExpense': 'Expense deleted',
  'balance.failed': 'Could not {action}',
  'balance.action.delete': 'delete the entry',
  'balance.action.saveAmounts': 'save the amounts',
  'balance.filter.all': 'All',
  'balance.filter.income': 'Income',
  'balance.filter.expense': 'Expenses',
  'balance.filter.subscriptions': 'Subscriptions',
  'balance.subscriptionsCharged': 'Subscription charges {amount}',
  'balance.incomeTotal': 'Total income: {amount}',
  'balance.incomeAbovePlan': 'Above plan: {amount}',
  'balance.operationEditA11y': 'Edit the entry {title}',
  'balance.operationDeleteA11y': 'Delete the operation',
  'balance.operationDelete': 'Delete',

  // ── “Balance and income” sheet ───────────────────────────────────────────
  'money.title': 'Balance and income',
  'money.balance': 'Starting balance',
  'money.balanceHint':
    'The current balance is counted from it.',
  'money.income': 'Monthly income',
  'money.incomeUnknown': 'not set',
  'money.incomeHint':
    'For the forecast. Optional.',
  'money.errorBalance': 'Enter the balance as a number — 0 is fine if there is none.',
  'money.errorIncome': 'Could not read the income. Enter a number or leave the field empty.',

  // ── Goals screen ─────────────────────────────────────────────────────────
  'goals.title': 'Goals',
  'goals.savedTotal': 'Saved: {amount}',
  'goals.openA11y': 'Open the goal {title}',
  'goals.deadline': 'by {date}',
  'goals.progress': '{saved} of {target}',
  'goals.reached': ' · 🎉 goal reached',
  'goals.daysLeft': ' · {days} left',
  'goals.overdue': ' · overdue',
  'goals.emptyTitle': 'No goals yet',
  'goals.emptyText': 'Create your first goal.',
  'goals.add': '+ Add a goal',
  'goals.failed': 'Could not {action}',
  'goals.action.save': 'save the goal',
  'goals.action.update': 'update the goal',
  'goals.action.deposit': 'add to the goal',
  'goals.action.delete': 'delete the goal',
  'goals.deleteTitle': 'Delete the goal?',
  'goals.deleteText': '“{title}” and its savings will disappear.',
  'goals.deleteConfirm': 'Delete',
  'goals.deleteKeep': 'Keep',

  // ── Goal sheet ───────────────────────────────────────────────────────────
  'goals.form.newTitle': 'New goal',
  'goals.form.editTitle': 'Edit the goal',
  'goals.form.name': 'Name',
  'goals.form.namePlaceholder': 'For example, Vacation',
  'goals.form.target': 'Goal amount',
  'goals.form.targetPlaceholder': 'Amount, {currency}',
  'goals.form.deadline': 'Deadline',
  'goals.form.deadlineA11y': 'Change the goal deadline',
  'goals.form.depositLabel': 'Add or withdraw',
  'goals.form.depositAction': 'Add',
  'goals.form.currencyNotice':
    'This goal is in {currency}: the deposit and the target are counted in it.',
  'goals.form.depositHint': 'A minus sign withdraws.',
  'goals.form.editAction': 'Edit the goal',
  'goals.form.deleteAction': 'Delete the goal',
  'goals.form.reached': '🎉 Goal reached',
  'goals.form.errorDeposit': 'Enter an amount: a minus sign withdraws.',
  'goals.form.errorWithdraw': 'You can withdraw no more than saved: {amount}.',
  'goals.form.errorName': 'Enter the goal name.',
  'goals.form.errorTarget': 'Enter the amount you want to reach.',
  'goals.form.summary': '{saved} of {target} · by {date}',

  // ── Categories screen ────────────────────────────────────────────────────
  'categories.title': 'Categories',
  'categories.kind.expense': 'Expenses',
  'categories.kind.income': 'Income',
  'categories.section.expense': 'Expense categories',
  'categories.section.income': 'Income sources',
  'categories.emptyExpense': 'No categories yet',
  'categories.emptyIncome': 'No income sources yet',
  'categories.emptyHint': 'Pick a suggestion or create your own.',
  'categories.suggested': 'Suggestions',
  'categories.addExpense': '+ Your category',
  'categories.addIncome': '+ Your source',
  'categories.editA11y': 'Edit the category {name}',
  'categories.addSuggestedA11y': 'Add the category {name}',
  'categories.failed': 'Could not {action}',
  'categories.action.add': 'add the category',
  'categories.action.save': 'save the category',
  'categories.action.delete': 'delete the category',
  'categories.deleteTitle': 'Delete the category?',
  'categories.deleteText':
    '“{name}” will disappear from the list. Past entries keep its name.',
  'categories.deleteConfirm': 'Delete',
  'categories.deleteKeep': 'Keep',

  // ── Category sheet ───────────────────────────────────────────────────────
  'categorySheet.title.edit': 'Category',
  'categorySheet.title.new': 'New category',
  'categorySheet.namePlaceholder': 'For example, Sport',
  'categorySheet.limit': 'Monthly limit',
  'categorySheet.limitPlaceholder': 'No limit',
  'categorySheet.icon': 'Icon',
  'categorySheet.errorName': 'Enter the category name.',
  'categorySheet.delete': 'Delete the category',

  // ── Notifications ────────────────────────────────────────────────────────
  'notifications.channel': 'Reminders',
  'notifications.charge.title': 'A charge went through',
  'notifications.charge.body': '{name} — {amount}.',
  'notifications.charges.title': 'Charges went through',
  'notifications.charges.body': '{count} for {amount}.',
  'notifications.trial.title': 'The trial is ending',
  'notifications.trial.body': 'Tomorrow {name} charges {amount}.',
  'notifications.upcoming.title': 'Upcoming charge',
  'notifications.upcoming.body': '{date} {name} charges {amount}.',
  'notifications.access.title': 'Access is ending',
  'notifications.access.body': 'Access to {name} ends tomorrow.',
  'notifications.limit.title': 'The limit is used up',
  'notifications.limit.body': '“{name}”: {spent} of {limit}.',
  'notifications.goal.title': 'Goal reached',
  'notifications.goal.body': '“{title}” — {amount}.',
  'notifications.goalDeadline.title': 'The goal deadline is near',
  'notifications.goalDeadline.body': '“{title}”: three days, {amount} to go.',
  'notifications.negative.title': 'Free money went negative',
  'notifications.negative.body':
    'Down {amount}: spent and set aside more than you have.',
  'notifications.pending.title': 'An entry has not been sent yet',
  'notifications.pending.expenseBody':
    'Waiting for the internet — it will be sent automatically.',
  'notifications.pending.incomeBody':
    'Waiting for the internet — it will be sent automatically.',
  'notifications.daily.title': 'Record your spending',
  'notifications.daily.body':
    'Record today’s spending.',
  'notifications.weekly.title': 'The week in review',
  'notifications.weekly.body': 'Spent {spent}, income {earned}.',
  'notifications.recheck.title': 'Check your balance',
  'notifications.recheck.body':
    'Compare the calculated balance with the real one.',

  // ── Home screen ──────────────────────────────────────────────────────────
  'home.greeting': 'Hi, {name}',
  'home.friendName': 'friend',
  'home.sync.loading': 'Loading profile…',
  'home.sync.synced': 'Profile synced with Firestore',
  'home.sync.offline': 'Offline mode: showing the local cache',
  'home.hero.label': 'Free right now',
  'home.hero.more': 'Details',
  'home.hero.a11y': 'Explain the free amount',
  'home.addRecord': '+ Add expense or income',
  'home.addRecordA11y': 'Add an expense or income',
  'home.attention': 'Attention',
  'home.upcoming': 'Upcoming payments',
  'home.upcomingAll': 'All',
  'home.goals': 'Goals',
  'home.goalsNoDeadline': 'no deadline',
  'home.goalsLeft': ' · {days} left',
  'home.goalProgress': '{saved} of {target}',
  'home.goalsAll': 'All goals ({count}) →',
  'home.goalsAllPlain': 'All goals →',
  'home.goalsCreate': 'Set a goal →',
  'home.goalsOpenA11y': 'Open goals and add savings',
  'home.goalsOpenAllA11y': 'Open all goals',
  'home.operations': 'Transactions',
  'home.operationsAll': 'All transactions →',
  'home.operationsOpenA11y': 'Open all transactions',
  'home.overLimit': '{name}: {spent} of {limit}',
  'home.overLimitAlmost': ' · almost at limit',
  'home.overLimitExceeded': ' · over limit',
  'home.tomorrow': 'Tomorrow',
  'home.inDays': 'In {days}',
  'home.chargeSoon': '{when} {amount} will be charged — {name}',
  'home.deficit': 'Overspent {amount}',
  'home.noPlan': 'Income not set',
  'home.setPlan': 'Set it',
  'home.goalReached': 'Goal “{title}” is fully funded',
  'home.goalsSaved': '{amount} in goals',
  'home.upcomingToEnd': '{amount} until month end',
  'home.whatToRecord': 'What do you want to record?',
  'home.whatToRecordText': 'Pick the entry type.',
  'home.repeatLast': 'Same as last time · {amount} {title}',
  'home.recorded': 'Recorded · {amount}',
  'home.repeatFailedExpense': 'Could not repeat the expense.',
  'home.repeatFailedIncome': 'Could not repeat the income.',
  'home.profileFailed': 'Could not load the profile.',
  'home.upcomingEmpty':
    'Add a subscription — upcoming charges will show up here.',
  'home.upcomingEmptyAction': 'Add',
  'home.goalsEmptyHint':
    'Set a goal — progress will show up here.',
  'home.goalsEmptyAction': 'Create',
  'home.operationsEmpty':
    'Add your first entry — it will show up here.',
  'home.operationsEmptyAction': 'Add',
  'home.expense': 'Expense',
  'home.income': 'Income',

  // ── Home screen: breakdown of the free amount ────────────────────────────
  'home.free.subtitle':
    'After goals and upcoming charges.',
  'home.free.howTitle': 'Breakdown',
  'home.free.balance': 'Balance',
  'home.free.balanceHint': 'All income minus all spending and subscription charges.',
  'home.free.goalsMinus': 'Goals',
  'home.free.goalsMinusHint': 'Money you have already allocated and do not plan to spend.',
  'home.free.upcomingMinus': 'Subscriptions this month',
  'home.free.upcomingMinusHint':
    'Subscriptions by schedule: from today to the last day of the month.',
  'home.free.free': 'Free',
  'home.free.freeHint': 'Balance minus what is set aside and minus upcoming charges.',
  'home.free.monthTitle': 'This month',
  'home.free.income': 'Income',
  'home.free.incomeHint': 'Actual income for the month, not the plan.',
  'home.free.outcome': 'Spending',
  'home.free.outcomeHint': 'Recorded spending; subscription charges are already included.',
  'home.free.left': 'Left',
  'home.free.leftHint': 'Income minus spending for this month.',
  'home.free.note':
    'Of the spending, {charged} are subscription charges. On schedule they cost {planned} per month.',

  // ── Subscriptions ────────────────────────────────────────────────────────
  'subscriptions.activeCount': 'Active subscriptions',
  'subscriptions.monthlyTotal': 'Per month, scheduled',
  // Bottom line of a subscription card; it is also shown on Home.
  'subscriptions.card.accessUntil': 'Access until {date}',
  'subscriptions.card.trialUntil': 'Trial until {date}',
  'subscriptions.card.expired': '⚠️ Subscription expired',
  'subscriptions.card.dueToday': '⚠️ Due today',
  'subscriptions.card.daysLeft': '{days} left',
  'subscriptions.card.chargedOn': 'Charged on {date}',

  'subscriptions.subtitle': 'Recurring payments',
  'subscriptions.add': 'Add a subscription',
  'subscriptions.loading': 'Loading subscriptions…',
  'subscriptions.loadError': 'Could not load subscriptions',
  'subscriptions.rulesHint':
    'It looks like the Firestore rules do not allow reading subscriptions yet. Publish them:',
  'subscriptions.archiveEmptyTitle': 'The archive is empty',
  'subscriptions.archiveEmptyText':
    'Cancelled subscriptions with expired access.',
  'subscriptions.emptyTitle': 'No subscriptions',
  'subscriptions.emptyText':
    'Add your first — we will total the cost and remind you.',
  'subscriptions.filterEmptyTitle': 'Nothing in this category',
  'subscriptions.filterEmptyText': 'Change the filter.',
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
  'subscriptions.perMonth': '/month',
  'subscriptions.perYear': '/year',
  'subscriptions.add.pause': 'Service supports pause',
  'subscriptions.add.pauseHint': 'Then the subscription will show a “Pause” button',
  'subscriptions.swipeCancel': 'Cancel',
  'subscriptions.swipeDelete': 'Delete',

  // Actions, errors and confirmations
  'subscriptions.action.changeDate': 'move the date',
  'subscriptions.action.cancel': 'cancel the subscription',
  'subscriptions.action.delete': 'delete the subscription',
  'subscriptions.action.pause': 'pause the subscription',
  'subscriptions.action.resume': 'resume the subscription',
  'subscriptions.action.reminder': 'save the reminder',
  'subscriptions.action.create': 'save the subscription',
  'subscriptions.noSession': 'No active session',
  'subscriptions.changeDateTitle': 'Change the charge date',
  'subscriptions.changeDateText': '{name}: currently charged on {date}. Move it?',
  'subscriptions.shiftDays': 'By {days}',
  'subscriptions.keep': 'Keep',
  'subscriptions.cancelTitle': 'Cancel the subscription?',
  'subscriptions.cancelConfirm': 'Cancel subscription',
  'subscriptions.cancelText': '{name}: access until {date}.',

  // Tip under the list
  'subscriptions.tip.title': 'Tip',
  'subscriptions.tip.more': 'Learn more',
  'subscriptions.tipHowTitle': 'How the tip is calculated',
  'subscriptions.tipHowText':
    'The category with the most paid subscriptions: we suggest dropping the cheapest one.',
  'subscriptions.tip.duplicates':
    '“{category}”: {count} subscriptions. Without “{name}” — save {amount} a year.',
  'subscriptions.tip.trial':
    '“{name}”: the trial ends in {days}.',
  'subscriptions.tip.allClear':
    'No duplicates or active trials.',

  // Adding a subscription
  'subscriptions.add.close': 'Close the add subscription sheet',
  'subscriptions.add.title': 'New subscription',
  'subscriptions.add.catalogTitle': 'Choose a service',
  'subscriptions.add.formTitle': 'Subscription details',
  'subscriptions.add.choiceHint':
    'A ready-made service or manually.',
  'subscriptions.add.pickService': 'Choose an existing service',
  'subscriptions.add.customService': 'Add your own service',
  'subscriptions.add.customServiceHint': 'Your name, price and date',
  'subscriptions.add.notInList': 'My service is not in the list',
  'subscriptions.add.fillManually': 'Fill in manually',
  'subscriptions.add.name': 'Name',
  'subscriptions.add.namePlaceholder': 'For example, Spotify Premium',
  'subscriptions.add.category': 'Category',
  'subscriptions.add.plan': 'Plan (optional)',
  'subscriptions.add.planPlaceholder': 'For example, Plus',
  'subscriptions.add.price': 'Price',
  'subscriptions.add.pricePlaceholder': '0.00',
  'subscriptions.add.perMonth': 'Per month',
  'subscriptions.add.perYear': 'Per year',
  'subscriptions.add.nextPayment': 'Next charge',
  'subscriptions.add.inDays': 'In {days}',
  'subscriptions.add.less': 'Less',
  'subscriptions.add.more': 'More',
  'subscriptions.add.trial': 'Trial period',
  'subscriptions.add.trialHint': 'No money is charged until the trial ends.',
  'subscriptions.add.errorName': 'Enter the subscription name',
  'subscriptions.add.errorPrice': 'Enter the price as a number, for example 9.99',
  'subscriptions.add.errorNameTooLong':
    'The name is longer than {limit} characters — the server will reject it.',
  'subscriptions.add.errorPriceTooBig': 'The price is too high: {amount} maximum.',
  'subscriptions.add.saveFailed': 'Could not save: {message}',
  'subscriptions.add.saveFailedPlain': 'Could not save the subscription',

  // Subscription details
  'subscriptions.details.close': 'Close the subscription details',
  'subscriptions.status.active': 'Active',
  'subscriptions.status.soon': 'Charging soon',
  'subscriptions.status.cancelled': 'Cancelled',
  'subscriptions.status.expired': 'Expired',
  'subscriptions.reminder': 'Remind me about the charge',
  'subscriptions.reminder.1': '1 day before',
  'subscriptions.reminder.3': '3 days before',
  'subscriptions.daysLeftLabel': 'Left until the subscription ends',
  'subscriptions.expiredShort': 'Expired',
  'subscriptions.until': 'Until {date}',
  'subscriptions.cost': 'Cost',
  'subscriptions.nextPayment': 'Next charge',
  'subscriptions.history': 'Payment history',
  'subscriptions.all': 'All',
  'subscriptions.paymentMethod': 'Payment method',
  'subscriptions.manageSubscription': 'Cancel subscription',
  'subscriptions.historyEmpty':
    'No payments yet.',
  'subscriptions.paidTotal': 'Total paid: {total}',
  'subscriptions.accessUntil': ' · access until {date}',
  'subscriptions.cancelSection': 'Cancellation',
  'subscriptions.cancelHint':
    'Cancel on the service website. Here it only stops reminders.',
  'subscriptions.alreadyCancelled': 'Subscription cancelled',
  'subscriptions.cancelSubscription': 'Cancel subscription',
  'subscriptions.resume': 'Resume',
  'subscriptions.noPause': 'Pause is not available — cancel instead.',
  'subscriptions.delete': 'Delete subscription',
  'subscriptions.deleteTitle': 'Delete the subscription?',
  'subscriptions.deleteText':
    '“{name}” will disappear from the list. Payment history stays.',
  'subscriptions.deleteConfirm': 'Delete',
  'subscriptions.cancelDetailsText':
    'Access lasts until {date}.',
  // ── Home screen ──────────────────────────────────────────────────────────
  'home.availableThisMonth': 'Available this month',
  'home.expensesMonth': 'Spent this month',
  'home.limitsMonth': 'Monthly limits',
  'home.incomeMonth': 'Income this month',
  'home.availableInfoTitle': 'Available this month',
  'home.availableInfoText':
    'This is free money: current balance minus what is set aside for goals and minus subscription charges still to come this month. Tap the card to see the breakdown.',
  'home.limitNotSet': 'Not set',
  'home.action.income': 'Income',
  'home.action.expense': 'Expense',
  'home.action.calc': 'Breakdown',
  'home.action.goals': 'Goals',
  'home.reminders': 'Reminders',
  'home.reminders.emptyTitle': 'No charges yet',
  'home.reminders.emptyText':
    'Add a subscription - the app will remind you about the charge date in advance',
  'home.reminders.soonTitle': 'Charge soon',
  'home.reminders.soonText': '{name}: {amount}, {when}',
  'home.goalsRecent': 'Recent goals',
  'home.notifications': 'Reminders and notifications',

  // ── Notifications screen ─────────────────────────────────────────────────
  'notifications.title': 'Notifications',
  'notifications.emptyTitle': 'Nothing to remind about yet',
  'notifications.emptyText':
    'Add a subscription or a goal — everything the app will remind you about appears here.',

  // ── Profile: funds and row captions ──────────────────────────────────────
  'profile.money.title': 'My funds',
  'profile.money.subtitle': 'Cards, accounts, cash',
  'profile.money.add': 'Add new payment methods',
  'profile.pickCurrency': 'Choose the currency for amounts.',
  'profile.pickLanguage': 'Choose the interface language.',
  'profile.saveFailedMoney': 'Could not save the balance and income.',

  // ── Categories ───────────────────────────────────────────────────────────
  'categories.tab.subscriptions': 'Subscriptions',
  'categories.addNew': 'Add new',
  'categories.deleteA11y': 'Delete category {name}',

  // ── Goals ────────────────────────────────────────────────────────────────
  'goals.until': 'Until {date}',
  'goals.saved': 'Saved',
  'goals.expected': 'Target',
  'goals.addNew': 'Add a new goal',
  'goals.editA11y': 'Edit the goal list',
  'goals.doneA11y': 'Finish editing',
  'goals.deleteA11y': 'Delete goal {title}',

  // ── Subscriptions: charge line ───────────────────────────────────────────
  'subscriptions.card.chargeIn': 'Charged in {days}',
  'subscriptions.card.chargeToday': 'Charged today',
  'subscriptions.card.paused': 'Subscription paused',
  // ── Calculator ("Breakdown" tile) ────────────────────────────────────────
  'calc.title': 'Calculator',
  'calc.error': 'Error',
  'calc.clear': 'Clear',
  'calc.backspace': 'Delete last digit',
  'calc.percent': 'Percent',
  'calc.divide': 'Divide',
  'calc.multiply': 'Multiply',
  'calc.subtract': 'Subtract',
  'calc.add': 'Add',
  'calc.equals': 'Equals',
  'calc.decimal': 'Decimal comma',
  'calc.quickYear': 'Multiply by 12: yearly cost',
  'calc.quickHalf': 'Split in half',
  'calc.quickDiscount': 'Ten percent off',
};