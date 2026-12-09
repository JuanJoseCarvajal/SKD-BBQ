import type { Estimate } from '../domain/estimate.ts';
import { useI18n } from '../i18n/I18nProvider.tsx';
import s from './Studio.module.css';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Itemized preliminary estimate. A line without an SKD-approved price says so instead of showing a number. */
export function EstimateTable({ estimate }: { estimate: Estimate }) {
  const { t, locale } = useI18n();
  const et = t.studio.estimate;
  const num = new Intl.NumberFormat(locale === 'es' ? 'es-US' : 'en-US', { maximumFractionDigits: 1 });
  const name = (key: string) => (et.lines as Record<string, string>)[key] ?? (t.studio.modules as Record<string, string>)[key] ?? key;
  return (
    <div className={s.estimate}>
      <table className={s.table}>
        <caption className={s.tableCaption}>{et.preliminary}</caption>
        <thead><tr><th scope="col">{et.item}</th><th scope="col" className={s.num}>{et.quantity}</th><th scope="col" className={s.num}>{et.price}</th></tr></thead>
        <tbody>
          {estimate.lines.map((l) => (
            <tr key={l.key}>
              <th scope="row">{name(l.key)}</th>
              <td className={s.num}>{l.unit === 'lot' ? '—' : `${num.format(l.quantity)} ${et.units[l.unit]}`.trim()}</td>
              <td className={s.num}>{l.amountUSD === null ? <span className={s.pending}>{et.pendingPrice}</span> : usd.format(l.amountUSD)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={s.note}>{et.note}</p>
    </div>
  );
}
