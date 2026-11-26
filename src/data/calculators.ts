/* Категории и их калькуляторы */
interface CalculatorItem {
  path: string;
  titleRu: string;
  titleEn: string;
}

interface Category {
  id: string;
  titleRu: string;
  titleEn: string;
  calculators: CalculatorItem[];
}

export const categories: Category[] = [
  {
    id: 'basics',
    titleRu: 'Базовые',
    titleEn: 'Basic',
    calculators: [
      { path: '/classic', titleRu: 'Классический', titleEn: 'Classic' },
      { path: '/engineering', titleRu: 'Инженерный', titleEn: 'Engineering' },
    ],
  },
  {
    id: 'finance',
    titleRu: 'Финансы',
    titleEn: 'Finance',
    calculators: [
      { path: '/mortgage', titleRu: 'Ипотечный', titleEn: 'Mortgage' },
      { path: '/credit', titleRu: 'Кредитный', titleEn: 'Credit' },
      { path: '/auto-credit', titleRu: 'Автокредит', titleEn: 'Auto Loan' },
      { path: '/osago', titleRu: 'ОСАГО', titleEn: 'OSAGO' },
      { path: '/vacation', titleRu: 'Компенсация отпуска', titleEn: 'Unused Leave' },
      { path: '/penalty', titleRu: 'Пени', titleEn: 'Penalty' },
    ],
  },
  {
    id: 'taxes',
    titleRu: 'Налоги',
    titleEn: 'Taxes',
    calculators: [
      { path: '/ndfl', titleRu: 'НДФЛ', titleEn: 'Income Tax' },
      { path: '/nds', titleRu: 'НДС', titleEn: 'VAT' },
      { path: '/interest', titleRu: 'Проценты', titleEn: 'Interest' },
    ],
  },
  {
    id: 'auto',
    titleRu: 'Авто',
    titleEn: 'Auto',
    calculators: [
      { path: '/fuel', titleRu: 'Расход топлива', titleEn: 'Fuel Cost' },
      { path: '/util-fee', titleRu: 'Утильсбор', titleEn: 'Utilization Fee' },
      { path: '/customs', titleRu: 'Растаможка', titleEn: 'Customs' },
    ],
  },
  {
    id: 'health',
    titleRu: 'Здоровье',
    titleEn: 'Health',
    calculators: [
      { path: '/bmi', titleRu: 'ИМТ и калории', titleEn: 'BMI & Calories' },
    ],
  },
  {
    id: 'renovation',
    titleRu: 'Ремонт',
    titleEn: 'Renovation',
    calculators: [
      { path: '/wallpaper', titleRu: 'Обои и краска', titleEn: 'Wallpaper & Paint' },
    ],
  },
  {
    id: 'utilities',
    titleRu: 'Утилиты',
    titleEn: 'Utilities',
    calculators: [
      { path: '/days', titleRu: 'Калькулятор дней', titleEn: 'Date Calculator' },
      { path: '/password', titleRu: 'Генератор паролей', titleEn: 'Password Generator' },
      { path: '/discount', titleRu: 'Калькулятор скидок', titleEn: 'Discount Calculator' },
    ],
  },
  {
    id: 'reference',
    titleRu: 'Справочники',
    titleEn: 'Reference',
    calculators: [
      { path: '/country-codes', titleRu: 'Телефонные коды стран мира', titleEn: 'World Country Codes' },
      { path: '/region-codes', titleRu: 'Коды регионов России', titleEn: 'Russia Region Codes' },
      { path: '/unit-converter', titleRu: 'Конвертер единиц измерений', titleEn: 'Unit Converter' },
    ],
  },
];

