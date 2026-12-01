import { isLanguage, type Language } from './types';

type MonthForms = {
  title: string[];
  withDay: string[];
  inSentence: string[];
  short: string[];
};

const EN_FULL_MONTHS = [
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
];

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
  title: EN_FULL_MONTHS,
  withDay: EN_FULL_MONTHS,
  inSentence: EN_FULL_MONTHS,
  short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

const MONTHS: Record<Language, MonthForms> = { ru: RU, en: EN };

const WEEKDAYS: Record<Language, string[]> = {
  ru: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

function safeLanguage(language: Language): Language {
  return isLanguage(language) ? language : 'ru';
}

export function weekdayLabels(language: Language): string[] {
  return [...WEEKDAYS[safeLanguage(language)]];
}

type MonthForm = keyof MonthForms;

export function monthName(language: Language, monthIndex: number, form: MonthForm): string {
  return MONTHS[safeLanguage(language)][form][monthIndex] ?? '';
}

export function shortMonthLabels(language: Language): string[] {
  return [...MONTHS[safeLanguage(language)].short];
}

export function formatFullDate(date: Date, language: Language = 'ru'): string {
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()} ${monthName(language, date.getMonth(), 'withDay')} ${date.getFullYear()}`;
}

export function formatDayAndMonth(date: Date, language: Language = 'ru'): string {
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()} ${monthName(language, date.getMonth(), 'withDay')}`;
}

export function formatMonthTitle(date: Date, language: Language = 'ru'): string {
  if (Number.isNaN(date.getTime())) return '';
  return `${monthName(language, date.getMonth(), 'title')} ${date.getFullYear()}`;
}

export function formatMonthInSentence(date: Date, language: Language = 'ru'): string {
  if (Number.isNaN(date.getTime())) return '';
  return `${monthName(language, date.getMonth(), 'inSentence')} ${date.getFullYear()}`;
}
