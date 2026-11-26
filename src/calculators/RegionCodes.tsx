/**
 * Справочник кодов регионов России (номерные коды автомобильных номеров)
 *
 * Поиск по названию региона, коду или федеральному округу.
 */
import { useState, useMemo } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import SeoContent from '../components/SeoContent';
import SeoHead from '../components/SeoHead';

import { regionCodes } from '../data/regionCodes';

export default function RegionCodes() {
  const [search, setSearch] = useState('');
  const lang = useLanguage();

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return regionCodes;
    return regionCodes.filter((item) => {
      return (
        item.code.includes(query) ||
        item.region.toLowerCase().includes(query) ||
        item.regionEn.toLowerCase().includes(query) ||
        item.federalDistrict.toLowerCase().includes(query) ||
        item.federalDistrictEn.toLowerCase().includes(query)
      );
    });
  }, [search]);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 animate-fade-in overflow-hidden">
      <SeoHead
        title={lang === 'ru' ? 'Коды регионов России — справочник | CalcCenter' : 'Russia Region Codes — Directory | CalcCenter'}
        description={lang === 'ru'
          ? 'Справочник кодов регионов Российской Федерации. Поиск двух- и трёхзначных автомобильных кодов.'
          : 'Directory of Russian Federation region codes. Codes for vehicle license plates and selected three-digit codes.'}
        canonical="https://calccenter.ru/region-codes"
      />
      {/* Заголовок */}
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-800 mb-2 tracking-tight">
          {lang === 'ru' ? 'Коды регионов России' : 'Russia Region Codes'}
        </h1>
        <p className="text-sm text-slate-400">
          {lang === 'ru' ? 'Номерные коды автомобильных номеров (RUS)' : 'Vehicle registration plate codes (RUS)'}
        </p>
      </div>

      <p className="mb-4 text-sm text-slate-600">{lang === 'ru' ? 'Автомобильные коды, не коды ФНС или ОКАТО. Включены двухзначные и распространённые трёхзначные коды. Старые номера могут сохранять прежние обозначения. Основание: приказ МВД №766 с изменениями, в том числе №810.' : 'Vehicle plate codes, not tax-office or OKATO codes. Includes two-digit and common three-digit codes; older plates may retain historical assignments.'} <a className="underline" href="https://publication.pravo.gov.ru/Document/View/0001202211230018">{lang === 'ru' ? 'Официальная публикация' : 'Official publication'}</a></p>
      {/* Поиск */}
      <div className="mb-6">
        <div className="relative">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ru' ? 'Найти регион или код...' : 'Find region or code...'}
            className="w-full rounded-xl border border-slate-200 bg-white pl-11 pr-4 py-3 text-slate-700 text-base font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all"
          />
        </div>
        {search && (
          <p className="mt-2 text-xs text-slate-400">
            {lang === 'ru' ? `Найдено: ${filtered.length}` : `Found: ${filtered.length}`}
          </p>
        )}
      </div>

      {/* Таблица */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="max-h-[600px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 z-10">
              <tr className="border-b border-slate-100">
                <th className="px-5 py-3 text-left font-semibold text-slate-400 w-20">
                  {lang === 'ru' ? 'Код' : 'Code'}
                </th>
                <th className="px-5 py-3 text-left font-semibold text-slate-400">
                  {lang === 'ru' ? 'Регион' : 'Region'}
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, i) => (
                <tr
                  key={`${item.code}-${item.region}-${i}`}
                  className="border-b border-slate-50 hover:bg-indigo-50/50 transition-colors"
                >
                  <td className="px-5 py-3.5 text-center">
                    <span className="inline-block w-12 text-lg font-bold text-indigo-600 bg-indigo-50 rounded-lg py-1 tabular-nums">
                      {item.code}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-700 font-medium">
                    {lang === 'ru' ? item.region : item.regionEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center mt-4">
          <p className="text-sm text-slate-300">
            {lang === 'ru' ? 'Ничего не найдено' : 'Nothing found'}
          </p>
        </div>
      )}

      <SeoContent title={lang === 'ru' ? 'Коды регионов России' : 'Russia Region Codes'} description={lang === 'ru' ? 'Справочник кодов регионов Российской Федерации. Каждый субъект РФ имеет уникальный номер, который используется в автомобильных номерах, документах и статистике.\n\nКод региона указывается на номерных знаках автомобиля справа. Например, код 77 — Москва, 78 — Санкт-Петербург.' : 'Reference directory of Russian Federation region codes.'} faq={[{ q: lang === 'ru' ? 'Как определить регион по коду?' : 'How to identify a region by code?', a: 'Посмотрите последние две цифры номерного знака или воспользуйтесь нашим справочником.' }]} />
    </div>
  );
}