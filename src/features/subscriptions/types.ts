/**
 * Модель подписки для экрана «Подписки».
 *
 * В базе документ лежит в `users/{uid}/subscriptions/{id}` — см. repository.ts.
 * Здесь описан уже разобранный вид: Firestore Timestamp превращается в обычный
 * Date, чтобы вся логика сортировки и подписей работала с привычными датами.
 */

export type SubscriptionCategory = 'entertainment' | 'software' | 'health' | 'other';

/** Период оплаты: за месяц или за год. Годовые приводим к месяцу в сводке. */
export type BillingPeriod = 'month' | 'year';

/** Заметка пользователя: рабочая подписка или личная. */
export type SubscriptionNote = 'work' | 'personal';

/** За сколько дней напоминать о списании. */
export type ReminderDays = 1 | 3;

/**
 * Статус для цветной полоски слева от иконки:
 * `active` — зелёная, `soon` — жёлтая, `cancelled` — серая,
 * `expired` — красная: период кончился, а продления не было.
 * Пробный период не отдельный статус: он получает `active` или `soon`
 * в зависимости от даты окончания, а помечается бейджем Trial.
 */
export type SubscriptionStatus = 'active' | 'soon' | 'cancelled' | 'expired';

export type Subscription = {
  /** Идентификатор документа в Firestore. */
  id: string;
  /** Ключ сервиса из каталога. null — подписка, добавленная вручную. */
  serviceKey: string | null;
  name: string;
  category: SubscriptionCategory;
  /** Тариф: «Индивидуальный», «Plus» и т.п. */
  plan: string;
  /**
   * Ключ перевода тарифа из каталога; null — тариф введён вручную или изменён.
   *
   * В базе лежит только текст (`plan`), а ключ вычисляется при чтении. Так в
   * документ никогда не попадает переведённое название, и тариф выглядит
   * одинаково на всех языках.
   */
  planKey: string | null;
  /** Цена за период. У пробного периода — цена, которая начнёт списываться. */
  price: number;
  period: BillingPeriod;
  /** Дата ближайшего списания. */
  nextPaymentAt: Date;
  /** Дата окончания подписки или пробного периода. */
  endsAt: Date;
  /**
   * День месяца, в который списывается подписка (1–31).
   *
   * Хранится отдельно, потому что сама дата подрезается по длине месяца:
   * подписка с опорным днём 31 после февраля получала 28-е и больше никогда
   * не возвращалась на 31-е. С опорным днём следующая дата считается от него.
   */
  anchorDay: number;
  /** Пробный период: в списке показываем 0,00 BYN и бейдж Trial. */
  isTrial: boolean;
  isCancelled: boolean;
  /** Пауза: подписка остаётся, но в «активные» и в сумму месяца не входит. */
  isPaused: boolean;
  /** Не все сервисы умеют паузу — от этого зависит кнопка в деталях. */
  canPause: boolean;
  note: SubscriptionNote;
  reminderDays: ReminderDays;
  /** Фон плашки с иконкой сервиса. */
  color: string;
  /** Буква на плашке — используется, когда у сервиса нет готовой иконки. */
  badge: string;
  createdAt: Date | null;
};

/**
 * Данные из формы добавления. Даты здесь ещё нет: пользователь выбирает,
 * через сколько дней списание, а конкретную дату считает репозиторий.
 */
export type NewSubscription = {
  serviceKey: string | null;
  name: string;
  category: SubscriptionCategory;
  plan: string;
  price: number;
  period: BillingPeriod;
  color: string;
  badge: string;
  /** Через сколько дней следующее списание (и конец текущего периода). */
  daysUntilPayment: number;
  isTrial: boolean;
  canPause: boolean;
  note: SubscriptionNote;
};
