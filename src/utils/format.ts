import type { Currency, Language, TaskItem, TimeFormat, Transaction } from '../types';

// Approximate conversion rates relative to MAD base storage
const RATES_FROM_MAD: Record<Currency, number> = {
  MAD: 1,
  EUR: 0.092,
  USD: 0.1,
};

export function toDisplayAmount(amountInMad: number, currency: Currency): number {
  const converted = amountInMad * RATES_FROM_MAD[currency];
  if (currency === 'MAD') return Math.round(converted);
  return Math.round(converted * 100) / 100;
}

export function fromDisplayAmount(displayAmount: number, currency: Currency): number {
  const rate = RATES_FROM_MAD[currency];
  return Math.round((displayAmount / rate) * 100) / 100;
}

export function formatMoney(
  amountInMad: number,
  currency: Currency,
  options?: { signed?: boolean; decimals?: boolean }
): string {
  const sign = options?.signed ? (amountInMad >= 0 ? '+' : '-') : amountInMad < 0 ? '-' : '';
  const absVal = Math.abs(toDisplayAmount(amountInMad, currency));
  const useDecimals = options?.decimals ?? currency !== 'MAD';
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: useDecimals && absVal % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: useDecimals ? 2 : 0,
  }).format(absVal);
  return `${sign}${formatted} ${currency}`;
}

export function formatPlainNumber(amountInMad: number, currency: Currency): string {
  const absVal = Math.abs(toDisplayAmount(amountInMad, currency));
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: currency === 'MAD' ? 0 : 2,
  }).format(absVal);
}

export function formatTime(time24: string | undefined, format: TimeFormat): string {
  if (!time24) return '';
  if (format === '24h') return time24;
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function addDaysIso(baseIso: string, delta: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return toIsoDate(dt);
}

// Returns Mon..Sun ISO dates for the week containing baseIso
export function getWeekDates(baseIso: string): string[] {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diffToMon);
  const res: string[] = [];
  for (let i = 0; i < 7; i++) {
    res.push(toIsoDate(dt));
    dt.setDate(dt.getDate() + 1);
  }
  return res;
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7); // YYYY-MM
}

export function formatReadableDate(isoDate: string, lang: Language, withWeekday = true): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const locale = lang === 'fr' ? 'fr-FR' : lang === 'ar' ? 'ar-MA' : 'en-US';
  return dt.toLocaleDateString(locale, {
    weekday: withWeekday ? 'long' : undefined,
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDateLabel(isoDate: string, lang: Language, todayLabel: string, yesterdayLabel: string): string {
  const today = getTodayIso();
  if (isoDate === today) return todayLabel;
  if (isoDate === addDaysIso(today, -1)) return yesterdayLabel;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const locale = lang === 'fr' ? 'fr-FR' : lang === 'ar' ? 'ar-MA' : 'en-US';
  return dt.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

export function formatMonthHeading(monthKey: string, lang: Language): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  const locale = lang === 'fr' ? 'fr-FR' : lang === 'ar' ? 'ar-MA' : 'en-US';
  const str = dt.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function exportDataToCsv(transactions: Transaction[], tasks: TaskItem[], currency: Currency): void {
  const escapeCsv = (val: string | number | boolean | undefined) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const lines: string[] = [
    ['Section', 'Title', 'Type/Priority', 'Category', `Amount (${currency})`, 'Date', 'Time', 'Status/Note'].join(','),
  ];

  for (const tx of transactions) {
    const displayAmt = toDisplayAmount(tx.type === 'expense' ? -tx.amount : tx.amount, currency);
    lines.push(
      ['Transaction', tx.title, tx.type, tx.category, displayAmt, tx.date, tx.time ?? '', tx.note ?? '']
        .map(escapeCsv)
        .join(',')
    );
  }

  for (const t of tasks) {
    const displayAmt = t.amount ? toDisplayAmount(t.amount, currency) : '';
    lines.push(
      ['Task', t.title, t.priority, t.category, displayAmt, t.dueDate, t.time ?? '', t.completed ? 'Completed' : 'Pending']
        .map(escapeCsv)
        .join(',')
    );
  }

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lifeos-export-${getTodayIso()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
