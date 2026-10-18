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
  'common.cancel': 'Stay',
  'common.soon': 'soon',
  'common.viewer': 'User',
  'common.comment': 'Comment',
  'common.when': 'When',
  'common.saving': 'Saving…',
  'common.saveError': 'Could not save the record.',
  'common.saveErrorTitle': 'Record not saved',
  'date.today': 'Today',
  'date.yesterday': 'Yesterday',
  'date.beforeYesterday': 'Two days ago',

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
  'home.goalsLeft': ' · {days} days left',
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
  'home.inDays': 'In {days} days',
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
  'common.goals': 'Goals',

  // ── Subscriptions ────────────────────────────────────────────────────────
  'subscriptions.activeCount': 'Active subscriptions:',
  'subscriptions.monthlyTotal': 'Total per month:',
};
