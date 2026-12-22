import type { AppSettings, DayOfWeek, Language } from '../types';

const LOCALE_MAP: Record<Language, string> = {
  es: 'es-ES',
  ca: 'ca-ES',
  en: 'en-GB',
};

export function getOrderedDays(firstDayOfWeek: DayOfWeek): DayOfWeek[] {
  const days: DayOfWeek[] = [];
  for (let i = 0; i < 7; i++) {
    days.push(((firstDayOfWeek + i) % 7) as DayOfWeek);
  }
  return days;
}

export function formatAppDate(date: Date, settings: AppSettings): string {
  const locale = `${LOCALE_MAP[settings.language]}-u-ca-${settings.calendar}`;
  const parts = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date);

  const day = parts.find((p) => p.type === 'day')?.value ?? '';
  const month = parts.find((p) => p.type === 'month')?.value ?? '';
  const year = parts.find((p) => p.type === 'year')?.value ?? '';

  if (settings.dateFormat === 'YYYY/MM/DD') {
    return `${year}/${month}/${day}`;
  }
  return `${day}/${month}/${year}`;
}

export function formatAppTime(date: Date, settings: AppSettings): string {
  const locale = LOCALE_MAP[settings.language];
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: settings.timeFormat === '12h',
  }).format(date);
}