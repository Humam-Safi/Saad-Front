// Price input that accepts Syrian pounds or US dollars.
// The value given to / returned from the component is always in SYP (what the API stores);
// when the field is in USD mode the typed amount is converted with the exchange rate from Settings.
import { useEffect, useState } from 'react';
import { useSettings } from '../lib/store.jsx';
import { compact, money, num } from '../lib/format.js';
import { cx } from './ui.jsx';

const PREF_KEY = 'saad.inputCurrency';
const round2 = (n) => Math.round(n * 100) / 100;

function readPref() {
  try {
    return localStorage.getItem(PREF_KEY) === 'SYP' ? 'SYP' : 'USD';
  } catch {
    return 'USD';
  }
}

/** Converts between SYP and USD with the current rate. */
export function useRate() {
  const { settings } = useSettings();
  const rate = Number(settings?.usd_rate) || 0;
  return {
    rate,
    toUsd: (syp) => (rate && syp !== '' && syp !== null && syp !== undefined ? round2(Number(syp) / rate) : null),
    toSyp: (usd) => (rate ? Math.round(Number(usd) * rate) : null),
  };
}

// Keeps "-$20" / "+$20" in that order inside right-to-left text.
const ltr = (s) => `\u2066${s}\u2069`;

/**
 * Dashboard money display. Takes the SYP amount from the API and shows it in dollars
 * with the rate from Settings (falls back to SYP when no rate is set).
 * usd(220000) → "$20", short(22000000) → "$2K"; both take { plus: true } for "+$20".
 * chart: props for <LineChart> so its axis and tooltip are in dollars too.
 */
export function useUsd() {
  const { settings } = useSettings();
  const { rate, toUsd } = useRate();

  const usd = (syp, { plus = false } = {}) => {
    if (syp === null || syp === undefined) return '—';
    if (!settings) return '…'; // rate not loaded yet
    const sign = plus && Number(syp) > 0 ? '+' : '';
    return rate ? ltr(sign + money(toUsd(syp), 'USD')) : sign + money(syp, 'SYP', 'ar');
  };
  const short = (syp, { plus = false } = {}) => {
    if (!settings) return '…';
    const sign = plus && Number(syp) > 0 ? '+' : '';
    if (!rate) return sign + compact(syp);
    const v = toUsd(syp);
    return ltr(sign + (Math.abs(v) < 1000 ? money(v, 'USD') : `${v < 0 ? '-' : ''}$${compact(Math.abs(v))}`));
  };
  return { usd, short, chart: { scale: rate ? 1 / rate : 1, format: usd, formatTick: short } };
}

/**
 * <MoneyInput value={sypNumberOrEmpty} onChange={(syp) => ...} />
 * size="sm" for table cells. hint={false} hides the converted amount under the field.
 */
export function MoneyInput({ value, onChange, size, placeholder, hint = true, className, ...rest }) {
  const { rate, toUsd, toSyp } = useRate();
  const [mode, setMode] = useState(readPref);
  const usdMode = mode === 'USD' && rate > 0;

  const display = (v) => {
    if (v === '' || v === null || v === undefined || Number.isNaN(Number(v))) return '';
    return usdMode ? String(toUsd(v)) : String(v);
  };
  const parse = (t) => {
    if (t === '' || t === null) return '';
    const n = Number(t);
    if (!Number.isFinite(n)) return '';
    return usdMode ? toSyp(n) : n;
  };

  const [text, setText] = useState(() => display(value));
  // Keep the typed text in sync when the value changes from outside or the currency/rate changes.
  useEffect(() => {
    if (parse(text) !== (value === '' || value === null || value === undefined ? '' : Number(value))) setText(display(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, usdMode, rate]);

  const switchTo = (m) => {
    setMode(m);
    try {
      localStorage.setItem(PREF_KEY, m);
    } catch {
      /* ignore */
    }
  };

  const other = usdMode ? (value === '' || value === undefined ? null : `≈ ${num(value)} ل.س`) : toUsd(value) !== null ? `≈ $${num(toUsd(value))}` : null;

  return (
    <div className={cx('money-input', size === 'sm' && 'is-sm', className)}>
      <div className="money-input-box">
        <input
          className={cx('input', size === 'sm' && 'input-sm')}
          type="number"
          min="0"
          step={usdMode ? '0.01' : '1'}
          inputMode="decimal"
          dir="ltr"
          value={text}
          placeholder={placeholder ? (usdMode && rate ? String(round2(Number(placeholder) / rate)) : placeholder) : undefined}
          onChange={(e) => {
            setText(e.target.value);
            onChange(parse(e.target.value));
          }}
          {...rest}
        />
        {rate > 0 ? (
          <div className="money-toggle" role="group" aria-label="العملة">
            <button type="button" className={cx(!usdMode && 'is-active')} onClick={() => switchTo('SYP')}>
              ل.س
            </button>
            <button type="button" className={cx(usdMode && 'is-active')} onClick={() => switchTo('USD')}>
              $
            </button>
          </div>
        ) : (
          <span className="money-unit">ل.س</span>
        )}
      </div>
      {hint && other && <span className="money-hint">{other}</span>}
    </div>
  );
}
