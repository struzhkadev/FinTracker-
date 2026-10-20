/**
 * Даты и названия месяцев по языкам.
 *
 * Модуль намеренно чистый — без React и без стора: им пользуется и UI,
 * и `lib/format`, и подписи на графиках.
 *
 * Формы месяца различаются по применению, а не по языку:
 *  - `title`  — «Октябрь 2026» / «October 2026»;
 *  - `withDay` — «25 апреля» / «25 April» (русский родительный падеж);
 *  - `inSentence` — «в октябре» / «in October» (русский предложный);
 *  - `short` — «окт» / «Oct» для осей графиков.
 */
import type { Language } from './types';

type MonthForms = {
  title: string[];
  withDay: string[];
  inSentence: string[];
  short: string[];
};

const RU: MonthForms = {
  title: [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
  ],
  withDay: [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
  ],
  inSentence: [
    'январе',
    'феврале',
    'марте',
    'апреле',
    'мае',
    'июне',
    'июле',
    'августе',
    'сентябре',
    'октябре',
    'ноябре',
    'декабре',
  ],
  short: ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'],
};

const EN: MonthForms = {
  title: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  // В английском месяц не склоняется: «25 April» — та же форма, что и в заголовке.
  withDay: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  inSentence: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
  short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export const MONTHS: Record<Language, MonthForms> = { ru: RU, en: EN };

/**
 * Дни недели для сетки календаря. Неделя начинается с понедельника —
 * так принято в русском и европейском календаре.
 */
const WEEKDAYS: Record<Language, string[]> = {
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

export function weekdayLabels(language: Language): string[] {
  return WEEKDAYS[language];
}

export type MonthForm = keyof MonthForms;

export function monthName(language: Language, monthIndex: number, form: MonthForm): string {
  return MONTHS[language][form][monthIndex] ?? '';
}

/** Сокращения месяцев для осей графиков. */
export function shortMonthLabels(language: Language): string[] {
  return MONTHS[language].short;
}

/** 25 апреля 2026 / 25 April 2026 */
export function formatFullDate(date: Date, language: Language = 'ru'): string {
  return `${date.getDate()} ${monthName(language, date.getMonth(), 'withDay')} ${date.getFullYear()}`;
}

/** 25 апреля / 25 April */
export function formatDayAndMonth(date: Date, language: Language = 'ru'): string {
  return `${date.getDate()} ${monthName(language, date.getMonth(), 'withDay')}`;
}

/** Октябрь 2026 / October 2026 */
export function formatMonthTitle(date: Date, language: Language = 'ru'): string {
  return `${monthName(language, date.getMonth(), 'title')} ${date.getFullYear()}`;
}

/**
 * «октябре 2026» / «October 2026» — месяц внутри фразы.
 *
 * По-русски это предложный падеж («В октябре вы потратили…»), по-английски
 * форма та же, что в заголовке. Год приклеен сюда же: без него фраза
 * «в октябре» не говорит, о каком годе речь.
 */
export function formatMonthInSentence(date: Date, language: Language = 'ru'): string {
  return `${monthName(language, date.getMonth(), 'inSentence')} ${date.getFullYear()}`;
}
