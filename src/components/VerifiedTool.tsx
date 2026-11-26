import { useState } from 'react';
import SeoHead from './SeoHead';
import SeoContent from './SeoContent';
import { useLanguage } from '../hooks/useLanguage';
export type Values = Record<string, string>;
export interface ToolField { key: string; label: string; initial: string; type?: 'date' | 'text' | 'textarea' | 'select'; options?: [string, string][] | ((values: Values) => [string, string][]); clearOnChange?: string[]; show?: (values: Values) => boolean; hint?: string }
export interface ToolRow { key: string; label: string; value: number; unit?: string; digits?: number }
export default function VerifiedTool({ path, title, description, fields, compute, notes, sources }: {
  path: string; title: string; description: string; fields: ToolField[];
  compute: (values: Values) => ToolRow[]; notes: string[]; sources: [string, string][];
}) {
  const ru = useLanguage() === 'ru';
  const initial = () => Object.fromEntries(fields.map(field => [field.key, field.initial]));
  const [values, setValues] = useState<Values>(initial);
  const [submitted, setSubmitted] = useState(false);
  let rows: ToolRow[] = [], error = '';
  if (submitted) {
    try { rows = compute(values); if (rows.some(row => !Number.isFinite(row.value))) throw new Error('Проверьте числа / Check numbers'); }
    catch (reason) { const message = reason instanceof Error ? reason.message : 'Проверьте данные / Check inputs'; error = ru ? message.split(' / ')[0] : message.split(' / ')[1] || message; }
  }
  const inputClass = 'mt-2 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-3 text-slate-800';
  return <div className="mx-auto max-w-4xl px-4 py-10">
    <SeoHead title={`${title} | CalcCenter`} description={description} canonical={`https://calccenter.ru${path}`} />
    <h1 className="text-3xl font-bold text-slate-800 mb-4">{title}</h1><p className="text-sm text-slate-600 mb-6">{description}</p>
    <form className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5" noValidate onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
      {fields.filter(field => !field.show || field.show(values)).map(field => <label key={field.key} className="block text-sm font-medium text-slate-700">{field.label}
        {field.type === 'select' ? <select data-field={field.key} className={inputClass} value={values[field.key]} onChange={event => setValues({ ...values, ...Object.fromEntries((field.clearOnChange ?? []).map(key => [key, ''])), [field.key]: event.target.value })}>{(typeof field.options === 'function' ? field.options(values) : field.options)?.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          : field.type === 'textarea' ? <textarea data-field={field.key} className={inputClass} value={values[field.key]} onChange={event => setValues({ ...values, [field.key]: event.target.value })} />
          : <input data-field={field.key} className={inputClass} type={field.type === 'date' ? 'date' : 'text'} inputMode={field.type === 'date' ? undefined : 'decimal'} value={values[field.key]} onChange={event => setValues({ ...values, [field.key]: event.target.value })} />}
        {field.hint && <span className="mt-1 block text-xs font-normal text-slate-600">{field.hint}</span>}
      </label>)}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      <div className="flex gap-3"><button type="submit" className="rounded-xl bg-indigo-600 px-5 py-3 text-white font-semibold">{ru ? 'Рассчитать' : 'Calculate'}</button><button type="button" className="rounded-xl border border-slate-300 px-5 py-3" onClick={() => { setValues(initial()); setSubmitted(false); }}>{ru ? 'Сбросить' : 'Reset'}</button></div>
    </form>
    {submitted && !error && <section aria-live="polite" className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7"><h2 className="text-xl font-semibold text-slate-800 mb-4">{ru ? 'Результат' : 'Result'}</h2><dl className="grid grid-cols-1 sm:grid-cols-2 gap-5">{rows.map(row => <div key={row.key}><dt className="text-sm text-slate-600">{row.label}</dt><dd data-testid={`tool-${row.key}`} className="text-2xl font-bold text-slate-800 break-words">{row.value.toLocaleString(ru ? 'ru-RU' : 'en-US', { maximumFractionDigits: row.digits ?? 2, minimumFractionDigits: row.digits ?? 2 })}{row.unit ? ` ${row.unit}` : ''}</dd></div>)}</dl></section>}
    <SeoContent title={ru ? 'Как пользоваться калькулятором' : 'How to use this calculator'} description={notes.join('\n\n')} faq={[]} />
    <p className="mt-6 text-sm text-slate-600">{ru ? 'Источники: ' : 'Sources: '}{sources.map(([label, href], index) => <span key={href}>{index > 0 && ' · '}<a className="underline text-indigo-700" href={href}>{label}</a></span>)}</p>
  </div>;
}
