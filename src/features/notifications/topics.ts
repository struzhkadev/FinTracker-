/**
 * Разделы, по которым присылаются напоминания.
 *
 * В профиле пять переключателей: четыре раздела и общий. Ключи отдельные от
 * `NotificationTarget` (`/subscriptions`, `/balance`…), потому что в документе
 * пользователя путь выглядеть не должен — там лежит обычный набор флагов.
 *
 * Модель простая: источник правды — четыре флага, общий переключатель ничего
 * не «разрешает», он лишь включает или выключает все разделы разом. Так человек
 * может отметить только нужное, а не включать всё и потом отключать лишнее.
 *
 * Фильтр применяется к уже готовому плану напоминаний: `planNotifications`
 * считает всё, а `filterByTopics` оставляет то, что человек согласился получать.
 */
import type { NotificationTarget } from './plan';

export type NotificationTopic = 'subscriptions' | 'analytics' | 'balance' | 'goals';

export type NotificationTopics = Record<NotificationTopic, boolean>;

/** Все разделы включены: так выглядит профиль, где уже настроено «всё». */
export const DEFAULT_NOTIFICATION_TOPICS: NotificationTopics = {
  subscriptions: true,
  analytics: true,
  balance: true,
  goals: true,
};

/** Ничего не выбрано: с этого начинается новый профиль. */
export const NO_NOTIFICATION_TOPICS: NotificationTopics = {
  subscriptions: false,
  analytics: false,
  balance: false,
  goals: false,
};

/** Есть ли хотя бы один выбранный раздел — от этого зависит планировщик. */
export function anyTopicEnabled(topics: NotificationTopics): boolean {
  return topics.subscriptions || topics.analytics || topics.balance || topics.goals;
}

/** Все ли разделы выбраны — это состояние общего переключателя. */
export function allTopicsEnabled(topics: NotificationTopics): boolean {
  return topics.subscriptions && topics.analytics && topics.balance && topics.goals;
}

/** Каждое уведомление ведёт на вкладку — по ней и определяем раздел. */
const TOPIC_BY_TARGET: Record<NotificationTarget, NotificationTopic> = {
  '/subscriptions': 'subscriptions',
  '/analytics': 'analytics',
  '/balance': 'balance',
  '/goals': 'goals',
};

/** Читает флаги из документа: отсутствующее поле считается выключенным. */
export function toNotificationTopics(value: unknown): NotificationTopics {
  const raw = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};

  return {
    subscriptions: raw.subscriptions === true,
    analytics: raw.analytics === true,
    balance: raw.balance === true,
    goals: raw.goals === true,
  };
}

/** Оставляет напоминания только из включённых разделов. */
export function filterByTopics<T extends { target: NotificationTarget }>(
  items: T[],
  topics: NotificationTopics,
): T[] {
  return items.filter((item) => topics[TOPIC_BY_TARGET[item.target]] !== false);
}
