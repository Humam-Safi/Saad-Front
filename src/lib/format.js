const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

export const num = (n) => nf.format(Number(n) || 0);

/** Money in SYP or USD. */
export function money(amount, currency = 'SYP', lang = 'ar') {
  if (amount === null || amount === undefined) return '—';
  if (currency === 'USD') return `${amount < 0 ? '-' : ''}$${nf.format(Math.abs(amount))}`;
  return lang === 'en' ? `${num(amount)} SYP` : `${num(amount)} ل.س`;
}

/** Compact money for charts and KPI tiles: 1.2M, 340K */
export function compact(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  if (abs >= 1e9) return `${(v / 1e9).toFixed(1).replace(/\.0$/, '')}B`;
  if (abs >= 1e6) return `${(v / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 1e3) return `${(v / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.round(v));
}

export function date(value, withTime = false, lang = 'ar') {
  if (!value) return '—';
  const d = new Date(value);
  return d.toLocaleString(lang === 'en' ? 'en-GB' : 'ar-SY-u-nu-latn', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function relative(value) {
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  if (diff < 60) return 'الآن';
  if (diff < 3600) return `قبل ${Math.floor(diff / 60)} د`;
  if (diff < 86400) return `قبل ${Math.floor(diff / 3600)} س`;
  if (diff < 86400 * 7) return `قبل ${Math.floor(diff / 86400)} يوم`;
  return date(value);
}

/** YYYY-MM-DD in Syria time (UTC+3). */
export function isoDay(offsetDays = 0) {
  return new Date(Date.now() + 3 * 3600_000 + offsetDays * 86400_000).toISOString().slice(0, 10);
}

export const SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

export const GOVERNORATES = [
  'حمص', 'دمشق', 'ريف دمشق', 'حلب', 'حماة', 'اللاذقية', 'طرطوس', 'إدلب',
  'درعا', 'السويداء', 'القنيطرة', 'دير الزور', 'الرقة', 'الحسكة',
];

export const CHANNELS = {
  app: 'التطبيق',
  instagram: 'إنستغرام',
  tiktok: 'تيك توك',
  whatsapp: 'واتساب',
  store: 'المحل',
  other: 'أخرى',
};
