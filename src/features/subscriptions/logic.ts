/**
 * Логика экрана «Подписки»: сводка, статусы, фильтрация, сортировка и совет.
 *
 * Здесь только чистые функции — ни одного хука и ни одного обращения к React.
 * Так их можно проверять по отдельности, а экран остаётся тонким: он хранит
 * состояние фильтра и сортировки и передаёт его сюда.
 */
import { translate, type TranslationKey } from '@/i18n';
import { formatPlural } from '@/i18n/plurals';
import type { Language } from '@/i18n/types';
import { formatDayAndMonth, formatDays, formatFullDate, formatMoney } from '@/lib/format';

import type {
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
} from './types';

export type CategoryFilter = 'all' | SubscriptionCategory | 'archive';

export const CATEGORY_OPTIONS: readonly { value: CategoryFilter; labelKey: TranslationKey }[] = [
  { value: 'all', labelKey: 'subscriptions.category.all' },
  { value: 'entertainment', labelKey: 'subscriptions.category.entertainment' },
  { value: 'software', labelKey: 'subscriptions.category.software' },
  { value: 'health', labelKey: 'subscriptions.category.health' },
  { value: 'other', labelKey: 'subscriptions.category.other' },
  // Архив — не категория, а отдельный срез: сюда попадают отменённые с
  // закончившимся доступом. Живут отдельно, чтобы не мешать в основном списке.
  { value: 'archive', labelKey: 'subscriptions.category.archive' },
];

/**
 * Настоящие категории подписки, без служебных срезов «все» и «архив».
 *
 * Нужны там, где пользователь выбирает категорию для записи: срез архива в
 * документ подписки попасть не должен.
 */
export const SUBSCRIPTION_CATEGORIES: readonly SubscriptionCategory[] = [
  'entertainment',
  'software',
  'health',
  'other',
];

export const CATEGORY_LABELS: Record<SubscriptionCategory, TranslationKey> = {
  entertainment: 'subscriptions.category.entertainment',
  software: 'subscriptions.category.software',
  health: 'subscriptions.category.health',
  other: 'subscriptions.category.other',
};

/** Порог «скоро списание»: за 3 дня и меньше полоска становится жёлтой. */
export const SOON_THRESHOLD_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Разница в календарных днях, без времени суток: иначе «сегодня» легко станет «1 день». */
export function daysBetween(from: Date, to: Date): number {
  const start = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const end = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((end - start) / DAY_MS);
}

/** Стоимость месяца: годовая подписка приводится к месяцу. */
export function monthlyCost(subscription: Subscription): number {
  // Округляем до копеек: иначе три годовые по 1 000 дают в итоге 250,00,
  // а сумма показанных строк — 249,99.
  return subscription.period === 'month'
    ? subscription.price
    : Math.round((subscription.price / 12) * 100) / 100;
}

/**
 * Платная активная подписка.
 * Пробный период и отменённые в сумму месяца не входят — иначе сводка врала бы:
 * пользователь ещё ничего не заплатил за trial и уже не платит за отменённую.
 */
export function isBillable(subscription: Subscription): boolean {
  return !subscription.isCancelled && !subscription.isPaused && !subscription.isTrial;
}

/** Сводка считается по всему списку, а не по отфильтрованному: это состояние счёта. */
export function summarize(list: Subscription[]): { activeCount: number; monthlyTotal: number } {
  const billable = list.filter(isBillable);
  // Триал — тоже действующая подписка: человек ею пользуется, просто ещё не платит.
  const activeCount = list.filter((item) => !item.isCancelled && !item.isPaused).length;

  return {
    activeCount,
    monthlyTotal: billable.reduce((sum, item) => sum + monthlyCost(item), 0),
  };
}

/**
 * Подписки, которые действовали в выбранном месяце.
 *
 * Отчётам нужен именно этот срез. Без него стоимость подписок попадала в любой
 * месяц: и в прошлый, когда их ещё не завели, и в месяцы до регистрации, где
 * данных нет вообще — из-за этого «Расходы за месяц» показывали 0, а блок
 * «Доходы и расходы» выводил расходы, равные сумме подписок.
 *
 * Подписка попадает в месяц, если её завели не позже его конца и оплаченный
 * период не закончился до его начала.
 */
export function activeInMonth(list: Subscription[], month: Date): Subscription[] {
  const start = new Date(month.getFullYear(), month.getMonth(), 1).getTime();
  const end = new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59, 59, 999).getTime();

  return list.filter((subscription) => {
    // createdAt у старых записей может отсутствовать: тогда считаем, что
    // подписка была всегда, — лучше показать её, чем потерять в отчёте.
    if (subscription.createdAt && subscription.createdAt.getTime() > end) return false;
    return subscription.endsAt.getTime() >= start;
  });
}

/**
 * Статус для цветной полоски: отменённая → серая, истёкшая → красная,
 * списание скоро → жёлтая, иначе зелёная.
 */
export function statusOf(subscription: Subscription, now: Date): SubscriptionStatus {
  if (subscription.isCancelled) return 'cancelled';
  // Период закончился, а продления не было — это отдельное состояние.
  if (daysBetween(now, subscription.endsAt) < 0) return 'expired';
  return daysBetween(now, subscription.nextPaymentAt) <= SOON_THRESHOLD_DAYS ? 'soon' : 'active';
}

/**
 * Длина оплаченного периода в днях.
 *
 * Считаем по фактическим датам, а не «30/365»: месячная подписка со списанием
 * 1 февраля живёт 28 дней, и кольцо не должно показывать 93% сразу после оплаты.
 */
function periodDays(subscription: Subscription): number {
  const end = subscription.endsAt;
  const monthsBack = subscription.period === 'month' ? 1 : 12;
  const previousMonth = new Date(end.getFullYear(), end.getMonth() - monthsBack, 1);
  const daysInThatMonth = new Date(
    previousMonth.getFullYear(),
    previousMonth.getMonth() + 1,
    0,
  ).getDate();
  const start = new Date(
    previousMonth.getFullYear(),
    previousMonth.getMonth(),
    // Опорный день, подрезанный по длине месяца: у подписки «31-го» период
    // считается от 31-го, а не от подрезанной даты конца.
    Math.min(subscription.anchorDay || end.getDate(), daysInThatMonth),
  );

  return Math.max(1, daysBetween(start, end));
}

/**
 * Доля периода, которая ещё не истекла (0..1).
 * Прогресс-бар показывает именно остаток: короткая полоска = платёж близко.
 */
export function remainingShare(subscription: Subscription, now: Date): number {
  const left = Math.max(0, daysBetween(now, subscription.endsAt));
  return Math.min(1, left / periodDays(subscription));
}

/**
 * Подписи для нижней строки карточки.
 *
 * `primary` — то, что слева у иконки календаря, `secondary` — дата справа.
 * Дата справа нужна только там, где слева счёт дней: если в `primary` уже есть
 * дата, дублировать её справа незачем (так это устроено в референсе).
 *
 * Язык — необязательный последний аргумент: так же, как у функций `@/lib/format`,
 * чтобы ещё не переведённые экраны продолжали работать по-русски.
 */
export function cardLabels(
  subscription: Subscription,
  now: Date,
  language: Language = 'ru',
): { primary: string; secondary: string | null } {
  if (subscription.isCancelled) {
    return {
      primary: translate(language, 'subscriptions.card.accessUntil', {
        date: formatFullDate(subscription.endsAt, language),
      }),
      secondary: null,
    };
  }

  if (subscription.isTrial) {
    return {
      primary: translate(language, 'subscriptions.card.trialUntil', {
        date: formatFullDate(subscription.endsAt, language),
      }),
      secondary: null,
    };
  }

  const left = daysBetween(now, subscription.endsAt);
  // Период кончился, а продления не было: подписка не работает, но и не
  // отменена. Это тупик, и человек должен видеть сразу два выхода.
  if (left < 0) {
    return { primary: translate(language, 'subscriptions.card.expired'), secondary: null };
  }
  // День оплаты: подписка продлится сама, деньги спишутся с карты — об этом
  // стоит предупредить, а не спрашивать разрешения.
  if (left === 0) {
    return { primary: translate(language, 'subscriptions.card.dueToday'), secondary: null };
  }

  if (left <= 14) {
    return {
      primary: translate(language, 'subscriptions.card.daysLeft', {
        days: formatDays(left, language),
      }),
      secondary: formatFullDate(subscription.endsAt, language),
    };
  }

  return {
    primary: translate(language, 'subscriptions.card.chargedOn', {
      date: formatDayAndMonth(subscription.nextPaymentAt, language),
    }),
    secondary: null,
  };
}

/**
 * Нижняя строка карточки в списке подписок: когда спишутся деньги.
 *
 * От `cardLabels` отличается формулировкой: там подпись стоит рядом с иконкой
 * календаря на Главной и начинается с даты, а в макете списка строка читается
 * целиком — «Списание средств через 12 дней». Поэтому это отдельная функция,
 * а не ещё один флаг у общей.
 */
export function chargeHint(
  subscription: Subscription,
  now: Date,
  language: Language = 'ru',
): string {
  if (subscription.isCancelled) {
    return translate(language, 'subscriptions.card.accessUntil', {
      date: formatFullDate(subscription.endsAt, language),
    });
  }

  if (subscription.isPaused) return translate(language, 'subscriptions.card.paused');

  if (subscription.isTrial) {
    return translate(language, 'subscriptions.card.trialUntil', {
      date: formatFullDate(subscription.endsAt, language),
    });
  }

  const left = daysBetween(now, subscription.nextPaymentAt);
  if (left < 0) return translate(language, 'subscriptions.card.expired');
  if (left === 0) return translate(language, 'subscriptions.card.chargeToday');

  return translate(language, 'subscriptions.card.chargeIn', {
    days: formatDays(left, language),
  });
}

/**
 * Фильтрация по чипсу категории.
 *
 * `all` и `archive` возвращают исходный массив как есть: архив отбирается по
 * датам (`isArchived`), а не по категории, и это делает экран.
 */
export function filterByCategory(
  list: Subscription[],
  category: CategoryFilter,
): Subscription[] {
  if (category === 'all' || category === 'archive') return list;
  return list.filter((item) => item.category === category);
}

/**
 * Подписка в архиве: отменена, и оплаченный доступ уже закончился.
 *
 * В основной список такие не попадают — платить по ним нечего. Но и удалять
 * их не нужно: история платежей остаётся в расходах.
 */
export function isArchived(subscription: Subscription, now: Date): boolean {
  return subscription.isCancelled && daysBetween(now, subscription.endsAt) < 0;
}

/** Сравнение по названию: обычное `<` вместо localeCompare — он в Hermes зависит от локали. */
function byName(a: Subscription, b: Subscription): number {
  if (a.name === b.name) return 0;
  return a.name < b.name ? -1 : 1;
}

/**
 * Сортировка списка: ближайшее списание сверху.
 *
 * Всегда возвращает новый массив: `Array.prototype.sort` мутирует на месте, и если
 * отсортировать исходный список, React не увидит изменения ссылки и порядок на
 * экране не перестроится. Вторым ключом идёт название, чтобы при равных датах
 * порядок был предсказуемым и не «прыгал» между рендерами.
 */
export function sortSubscriptions(list: Subscription[]): Subscription[] {
  return [...list].sort((a, b) => {
    // Отменённые и приостановленные — в конце: по ним сейчас ничего не платится.
    if (a.isCancelled !== b.isCancelled) return a.isCancelled ? 1 : -1;
    if (a.isPaused !== b.isPaused) return a.isPaused ? 1 : -1;
    return a.nextPaymentAt.getTime() - b.nextPaymentAt.getTime() || byName(a, b);
  });
}

/**
 * Текст совета. Он не зашит константой, а считается из данных:
 *
 * 1. Ищем категорию с наибольшим числом платных подписок — там дубли.
 * 2. Внутри неё берём самую дешёвую: от неё отказаться легче всего.
 * 3. Годовую экономию считаем от её месячной стоимости × 12.
 *
 * Если дублей нет, но есть активный пробный период — предупреждаем о нём:
 * это следующий по вероятности источник неожиданного списания.
 */
export function buildTip(
  list: Subscription[],
  now: Date,
  currency: string,
  language: Language = 'ru',
): string {
  const billable = list.filter(isBillable);

  const byCategory = new Map<SubscriptionCategory, Subscription[]>();
  for (const item of billable) {
    const bucket = byCategory.get(item.category) ?? [];
    bucket.push(item);
    byCategory.set(item.category, bucket);
  }

  let largest: Subscription[] = [];
  for (const bucket of byCategory.values()) {
    if (bucket.length > largest.length) largest = bucket;
  }

  if (largest.length >= 2) {
    const cheapest = largest.reduce((min, item) =>
      monthlyCost(item) < monthlyCost(min) ? item : min,
    );
    const yearly = monthlyCost(cheapest) * 12;

    return translate(language, 'subscriptions.tip.duplicates', {
      // «2 подписки» — вместе с числом, поэтому формой занимается formatPlural.
      count: formatPlural('subscriptions', largest.length, language),
      category: translate(language, CATEGORY_LABELS[cheapest.category]),
      name: cheapest.name,
      amount: formatMoney(yearly, currency, language),
    });
  }

  const trial = list.find((item) => item.isTrial && !item.isCancelled && !item.isPaused);
  if (trial) {
    const left = Math.max(0, daysBetween(now, trial.endsAt));

    return translate(language, 'subscriptions.tip.trial', {
      name: trial.name,
      days: formatDays(left, language),
    });
  }

  return translate(language, 'subscriptions.tip.allClear');
}
