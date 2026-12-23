import type { L10n } from './indicators'

/**
 * Dated events that can be marked on annual charts, for context only. Each date was checked
 * against the linked page. Wording stays neutral: it never says an event moved an indicator.
 */
export interface ChartEvent {
  /** ISO date, or YYYY-MM when the source gives months. */
  date: string
  when: L10n
  name: L10n
  detail: L10n
  source: { publisher: string; url: string }
  /** Indicator ids whose charts offer this marker. */
  indicators: string[]
}

export const EVENTS: ChartEvent[] = [
  {
    date: '1971-03-26',
    when: { en: '26 Mar 1971', bn: '২৬ মার্চ ১৯৭১' },
    name: { en: 'Independence', bn: 'স্বাধীনতা' },
    detail: {
      en: 'Bangladesh declared independence. The war ended on 16 December 1971.',
      bn: 'বাংলাদেশের স্বাধীনতা ঘোষণা। যুদ্ধ শেষ হয় ১৬ ডিসেম্বর ১৯৭১।',
    },
    source: { publisher: 'Banglapedia', url: 'https://en.banglapedia.org/index.php/War_of_Liberation,_The' },
    indicators: ['gdp', 'gdp-per-capita', 'gdp-growth', 'exports', 'imports', 'manufacturing', 'population', 'population-growth', 'life-expectancy', 'fertility', 'infant-mortality', 'exchange-rate'],
  },
  {
    date: '1974-07',
    when: { en: 'Jul–Oct 1974', bn: 'জুলাই–অক্টোবর ১৯৭৪' },
    name: { en: '1974 famine', bn: '১৯৭৪ সালের দুর্ভিক্ষ' },
    detail: {
      en: 'The months when the famine was most severe.',
      bn: 'এই মাসগুলোতে দুর্ভিক্ষ সবচেয়ে তীব্র ছিল।',
    },
    source: { publisher: 'Banglapedia', url: 'https://en.banglapedia.org/index.php/Famine' },
    indicators: ['gdp', 'gdp-per-capita', 'gdp-growth', 'population', 'population-growth', 'life-expectancy', 'infant-mortality'],
  },
  {
    date: '1991-04-29',
    when: { en: '29 Apr 1991', bn: '২৯ এপ্রিল ১৯৯১' },
    name: { en: '1991 cyclone', bn: '১৯৯১ সালের ঘূর্ণিঝড়' },
    detail: {
      en: 'A severe cyclone and storm surge struck coastal districts.',
      bn: 'উপকূলীয় জেলাগুলোতে প্রবল ঘূর্ণিঝড় ও জলোচ্ছ্বাস আঘাত হানে।',
    },
    source: { publisher: 'Banglapedia', url: 'https://en.banglapedia.org/index.php/Cyclone' },
    indicators: ['gdp', 'gdp-per-capita', 'gdp-growth', 'population', 'population-growth', 'life-expectancy', 'infant-mortality'],
  },
  {
    date: '1998-07',
    when: { en: 'Jul–Sep 1998', bn: 'জুলাই–সেপ্টেম্বর ১৯৯৮' },
    name: { en: '1998 floods', bn: '১৯৯৮ সালের বন্যা' },
    detail: {
      en: 'Flooding began in the first week of July and covered about half of the country.',
      bn: 'জুলাইয়ের প্রথম সপ্তাহে বন্যা শুরু হয় এবং দেশের প্রায় অর্ধেক এলাকা প্লাবিত হয়।',
    },
    source: { publisher: 'FAO', url: 'http://www.fao.org/4/x0619e/x0619e00.htm' },
    indicators: ['gdp', 'gdp-per-capita', 'gdp-growth', 'imports', 'inflation', 'poverty'],
  },
  {
    date: '2003-05-31',
    when: { en: '31 May 2003', bn: '৩১ মে ২০০৩' },
    name: { en: 'Taka floated', bn: 'টাকার ভাসমান বিনিময় হার' },
    detail: {
      en: 'The taka was allowed to float after being fixed to the US dollar.',
      bn: 'মার্কিন ডলারের সঙ্গে নির্দিষ্ট হারের বদলে টাকার ভাসমান বিনিময় হার চালু হয়।',
    },
    source: { publisher: 'IMF', url: 'https://www.imf.org/en/News/Articles/2015/09/28/04/53/pn0384' },
    indicators: ['exports', 'imports', 'exchange-rate', 'inflation', 'reserves'],
  },
  {
    date: '2013-04-24',
    when: { en: '24 Apr 2013', bn: '২৪ এপ্রিল ২০১৩' },
    name: { en: 'Rana Plaza collapse', bn: 'রানা প্লাজা ধস' },
    detail: {
      en: 'A building housing garment factories collapsed on the outskirts of Dhaka.',
      bn: 'ঢাকার উপকণ্ঠে পোশাক কারখানার একটি ভবন ধসে পড়ে।',
    },
    source: { publisher: 'ILO', url: 'https://webapps.ilo.org/infostories/en-GB/Stories/Country-Focus/rana-plaza' },
    indicators: ['exports', 'manufacturing', 'female-labour'],
  },
  {
    date: '2020-03-08',
    when: { en: '8 Mar 2020', bn: '৮ মার্চ ২০২০' },
    name: { en: 'COVID-19', bn: 'কোভিড-১৯' },
    detail: {
      en: 'The first COVID-19 case in Bangladesh was detected.',
      bn: 'বাংলাদেশে প্রথম কোভিড-১৯ রোগী শনাক্ত হয়।',
    },
    source: { publisher: 'PubMed Central', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7582102' },
    indicators: ['gdp', 'gdp-per-capita', 'gdp-per-capita-ppp', 'gdp-growth', 'remittances', 'remittances-gdp', 'exports', 'imports', 'fdi', 'manufacturing', 'unemployment', 'female-labour', 'life-expectancy', 'inflation', 'reserves', 'internet-users', 'poverty'],
  },
  {
    date: '2022-06-25',
    when: { en: '25 Jun 2022', bn: '২৫ জুন ২০২২' },
    name: { en: 'Padma Bridge', bn: 'পদ্মা সেতু' },
    detail: { en: 'The Padma Bridge was opened.', bn: 'পদ্মা সেতু উদ্বোধন করা হয়।' },
    source: { publisher: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2022/6/25/bangladesh-unveils-its-longest-bridge-over-river-padma' },
    indicators: ['gdp', 'gdp-per-capita', 'gdp-per-capita-ppp', 'gdp-growth'],
  },
  {
    date: '2024-08-05',
    when: { en: '5 Aug 2024', bn: '৫ আগস্ট ২০২৪' },
    name: { en: 'Change of government', bn: 'সরকার পরিবর্তন' },
    detail: {
      en: 'Prime Minister Sheikh Hasina resigned. An interim government led by Muhammad Yunus took office on 8 August.',
      bn: 'প্রধানমন্ত্রী শেখ হাসিনা পদত্যাগ করেন। মুহাম্মদ ইউনূসের নেতৃত্বে অন্তর্বর্তী সরকার ৮ আগস্ট দায়িত্ব নেয়।',
    },
    source: { publisher: 'International IDEA', url: 'https://www.idea.int/democracytracker/report/bangladesh/august-2024' },
    indicators: ['gdp', 'gdp-per-capita', 'gdp-per-capita-ppp', 'gdp-growth', 'remittances', 'remittances-gdp', 'exports', 'imports', 'fdi', 'unemployment', 'exchange-rate', 'inflation', 'reserves'],
  },
]

export const eventYear = (e: ChartEvent): number => Number(e.date.slice(0, 4))

/** Events for one indicator that fall inside the charted years, oldest first. */
export function eventsFor(indicatorId: string, series: Record<string, readonly (readonly [number, number])[]>): ChartEvent[] {
  const years = Object.values(series).flatMap((s) => s.map(([y]) => y))
  if (!years.length) return []
  const from = Math.min(...years)
  const to = Math.max(...years)
  return EVENTS.filter((e) => e.indicators.includes(indicatorId) && eventYear(e) >= from && eventYear(e) <= to)
}
