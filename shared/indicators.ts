/**
 * The indicator catalog: every chart on the site is one World Bank WDI series.
 * `code` is the World Bank indicator code; `id` is our URL slug (/indicator/<id>).
 * Text here is ours (UI copy); the official definition comes from the World Bank
 * metadata API and is stored with the data.
 */
export type Lang = 'en' | 'bn'
export type L10n = { en: string; bn: string }

export type TopicId = 'economy' | 'people' | 'money' | 'development' | 'environment'

export type UnitKind =
  | 'usd' // current US$, large totals (GDP, remittances)
  | 'usd_pc' // current US$ per person
  | 'intl_usd_pc' // PPP international $ per person
  | 'pct' // share, %
  | 'pct_change' // annual % change (signed)
  | 'people' // headcount
  | 'years'
  | 'per100'
  | 'per1000'
  | 'births'
  | 'bdt_per_usd'
  | 'tco2'
  | 'ugm3'

export interface Indicator {
  id: string
  code: string
  topic: TopicId
  name: L10n
  /** Short label for cards and legends. */
  short: L10n
  unit: UnitKind
  /** Shown under the chart: what the numbers mean. */
  unitNote: L10n
  chart: 'line' | 'area' | 'bar'
  /** One-line editorial framing (no numbers, so it can't go stale). */
  blurb: L10n
  /** False when peer values aren't comparable (e.g. each country's own currency). */
  peers: boolean
  /** Decimal places for values in tooltips and tables. */
  decimals: number
}

export const TOPICS: { id: TopicId; name: L10n; blurb: L10n }[] = [
  {
    id: 'economy',
    name: { en: 'Economy', bn: 'অর্থনীতি' },
    blurb: {
      en: 'Output, growth, trade, investment and the money Bangladeshis abroad send home.',
      bn: 'উৎপাদন, প্রবৃদ্ধি, বাণিজ্য, বিনিয়োগ এবং প্রবাসী আয়।',
    },
  },
  {
    id: 'people',
    name: { en: 'People', bn: 'জনসংখ্যা' },
    blurb: {
      en: 'How many people live in Bangladesh, where, and for how long.',
      bn: 'বাংলাদেশে কত মানুষ, কোথায় থাকেন এবং কত দিন বাঁচেন।',
    },
  },
  {
    id: 'money',
    name: { en: 'Money & Prices', bn: 'টাকা ও দাম' },
    blurb: {
      en: 'The taka against other currencies, inflation, reserves and fuel prices.',
      bn: 'অন্যান্য মুদ্রার বিপরীতে টাকা, মূল্যস্ফীতি, রিজার্ভ ও জ্বালানির দাম।',
    },
  },
  {
    id: 'development',
    name: { en: 'Development', bn: 'উন্নয়ন' },
    blurb: {
      en: 'Electricity, internet, phones, literacy and poverty.',
      bn: 'বিদ্যুৎ, ইন্টারনেট, মোবাইল, সাক্ষরতা ও দারিদ্র্য।',
    },
  },
  {
    id: 'environment',
    name: { en: 'Environment', bn: 'পরিবেশ' },
    blurb: {
      en: 'Emissions, air quality, forests and renewable energy.',
      bn: 'নিঃসরণ, বায়ুর মান, বনভূমি ও নবায়নযোগ্য জ্বালানি।',
    },
  },
]

const I = (x: Omit<Indicator, 'decimals' | 'peers'> & { decimals?: number; peers?: boolean }): Indicator => ({
  decimals: 1,
  peers: true,
  ...x,
})

export const INDICATORS: Indicator[] = [
  // ---- Economy ---------------------------------------------------------
  I({
    id: 'gdp',
    code: 'NY.GDP.MKTP.CD',
    topic: 'economy',
    name: { en: 'GDP (current US$)', bn: 'জিডিপি (চলতি মার্কিন ডলার)' },
    short: { en: 'GDP', bn: 'জিডিপি' },
    unit: 'usd',
    unitNote: {
      en: 'Gross domestic product in current US dollars, not adjusted for inflation.',
      bn: 'চলতি মার্কিন ডলারে মোট দেশজ উৎপাদন; মূল্যস্ফীতি সমন্বয় করা হয়নি।',
    },
    chart: 'area',
    blurb: {
      en: 'The total value of everything produced in Bangladesh in a year.',
      bn: 'এক বছরে বাংলাদেশে উৎপাদিত সব পণ্য ও সেবার মোট মূল্য।',
    },
  }),
  I({
    id: 'gdp-per-capita',
    code: 'NY.GDP.PCAP.CD',
    topic: 'economy',
    name: { en: 'GDP per capita (current US$)', bn: 'মাথাপিছু জিডিপি (চলতি মার্কিন ডলার)' },
    short: { en: 'GDP per person', bn: 'মাথাপিছু জিডিপি' },
    unit: 'usd_pc',
    unitNote: {
      en: 'GDP divided by mid-year population, in current US dollars.',
      bn: 'জিডিপিকে বছরের মাঝামাঝি জনসংখ্যা দিয়ে ভাগ, চলতি মার্কিন ডলারে।',
    },
    chart: 'line',
    decimals: 0,
    blurb: {
      en: 'Average economic output per person, the most common yardstick for comparing countries.',
      bn: 'জনপ্রতি গড় উৎপাদন; দেশে দেশে তুলনার সবচেয়ে প্রচলিত মাপকাঠি।',
    },
  }),
  I({
    id: 'gdp-per-capita-ppp',
    code: 'NY.GDP.PCAP.PP.CD',
    topic: 'economy',
    name: { en: 'GDP per capita, PPP (current international $)', bn: 'মাথাপিছু জিডিপি, ক্রয়ক্ষমতা সমতা (আন্তর্জাতিক ডলার)' },
    short: { en: 'GDP per person (PPP)', bn: 'মাথাপিছু জিডিপি (পিপিপি)' },
    unit: 'intl_usd_pc',
    unitNote: {
      en: 'Adjusted for price differences between countries (purchasing power parity), current international dollars.',
      bn: 'দেশভেদে দামের পার্থক্য সমন্বয় করা (ক্রয়ক্ষমতা সমতা), চলতি আন্তর্জাতিক ডলারে।',
    },
    chart: 'line',
    decimals: 0,
    blurb: {
      en: 'Output per person after accounting for how far a dollar goes in each country.',
      bn: 'প্রতিটি দেশে এক ডলারে কতটা কেনা যায় তা হিসাবে নিয়ে জনপ্রতি উৎপাদন।',
    },
  }),
  I({
    id: 'gdp-growth',
    code: 'NY.GDP.MKTP.KD.ZG',
    topic: 'economy',
    name: { en: 'GDP growth (annual %)', bn: 'জিডিপি প্রবৃদ্ধি (বার্ষিক %)' },
    short: { en: 'GDP growth', bn: 'জিডিপি প্রবৃদ্ধি' },
    unit: 'pct_change',
    unitNote: {
      en: 'Annual change in real GDP (constant prices), percent.',
      bn: 'প্রকৃত জিডিপির (স্থির মূল্যে) বার্ষিক পরিবর্তন, শতাংশ।',
    },
    chart: 'bar',
    blurb: {
      en: 'How fast the economy grew each year, after removing inflation.',
      bn: 'মূল্যস্ফীতি বাদ দিয়ে প্রতি বছর অর্থনীতি কত দ্রুত বেড়েছে।',
    },
  }),
  I({
    id: 'remittances',
    code: 'BX.TRF.PWKR.CD.DT',
    topic: 'economy',
    name: { en: 'Personal remittances received (current US$)', bn: 'প্রবাসী আয় (চলতি মার্কিন ডলার)' },
    short: { en: 'Remittances', bn: 'প্রবাসী আয়' },
    unit: 'usd',
    unitNote: {
      en: 'Personal transfers and compensation of employees received, current US dollars (balance-of-payments basis, calendar year).',
      bn: 'প্রাপ্ত ব্যক্তিগত স্থানান্তর ও কর্মীদের পারিশ্রমিক, চলতি মার্কিন ডলারে (লেনদেন ভারসাম্যের হিসাবে, পঞ্জিকা বছর)।',
    },
    chart: 'area',
    blurb: {
      en: 'Money sent home by Bangladeshis working abroad, a lifeline for millions of families.',
      bn: 'বিদেশে কর্মরত বাংলাদেশিদের পাঠানো অর্থ, লাখো পরিবারের ভরসা।',
    },
  }),
  I({
    id: 'remittances-gdp',
    code: 'BX.TRF.PWKR.DT.GD.ZS',
    topic: 'economy',
    name: { en: 'Personal remittances received (% of GDP)', bn: 'প্রবাসী আয় (জিডিপির %)' },
    short: { en: 'Remittances, % of GDP', bn: 'প্রবাসী আয়, জিডিপির %' },
    unit: 'pct',
    unitNote: { en: 'Remittances as a share of GDP, percent.', bn: 'জিডিপির অনুপাতে প্রবাসী আয়, শতাংশ।' },
    chart: 'line',
    blurb: {
      en: 'How big remittances are relative to the whole economy.',
      bn: 'পুরো অর্থনীতির তুলনায় প্রবাসী আয় কতটা বড়।',
    },
  }),
  I({
    id: 'exports',
    code: 'NE.EXP.GNFS.CD',
    topic: 'economy',
    name: { en: 'Exports of goods and services (current US$)', bn: 'পণ্য ও সেবা রপ্তানি (চলতি মার্কিন ডলার)' },
    short: { en: 'Exports', bn: 'রপ্তানি' },
    unit: 'usd',
    unitNote: { en: 'Goods and services sold abroad, current US dollars.', bn: 'বিদেশে বিক্রি হওয়া পণ্য ও সেবা, চলতি মার্কিন ডলারে।' },
    chart: 'area',
    blurb: {
      en: 'What Bangladesh sells to the world, led by ready-made garments.',
      bn: 'বাংলাদেশ বিশ্বে যা বিক্রি করে, যার শীর্ষে তৈরি পোশাক।',
    },
  }),
  I({
    id: 'imports',
    code: 'NE.IMP.GNFS.CD',
    topic: 'economy',
    name: { en: 'Imports of goods and services (current US$)', bn: 'পণ্য ও সেবা আমদানি (চলতি মার্কিন ডলার)' },
    short: { en: 'Imports', bn: 'আমদানি' },
    unit: 'usd',
    unitNote: { en: 'Goods and services bought from abroad, current US dollars.', bn: 'বিদেশ থেকে কেনা পণ্য ও সেবা, চলতি মার্কিন ডলারে।' },
    chart: 'area',
    blurb: { en: 'What Bangladesh buys from the world: fuel, machinery, cotton, food.', bn: 'বাংলাদেশ বিশ্ব থেকে যা কেনে: জ্বালানি, যন্ত্রপাতি, তুলা, খাদ্য।' },
  }),
  I({
    id: 'fdi',
    code: 'BX.KLT.DINV.CD.WD',
    topic: 'economy',
    name: { en: 'Foreign direct investment, net inflows (current US$)', bn: 'প্রত্যক্ষ বিদেশি বিনিয়োগ, নিট প্রবাহ (চলতি মার্কিন ডলার)' },
    short: { en: 'FDI inflows', bn: 'বিদেশি বিনিয়োগ' },
    unit: 'usd',
    unitNote: {
      en: 'Net inflows of foreign direct investment (balance of payments), current US dollars.',
      bn: 'প্রত্যক্ষ বিদেশি বিনিয়োগের নিট আগমন (লেনদেন ভারসাম্য), চলতি মার্কিন ডলারে।',
    },
    chart: 'bar',
    blurb: { en: 'Long-term investment by foreign companies into Bangladesh.', bn: 'বাংলাদেশে বিদেশি কোম্পানির দীর্ঘমেয়াদি বিনিয়োগ।' },
  }),
  I({
    id: 'manufacturing',
    code: 'NV.IND.MANF.ZS',
    topic: 'economy',
    name: { en: 'Manufacturing, value added (% of GDP)', bn: 'উৎপাদন শিল্প, মূল্য সংযোজন (জিডিপির %)' },
    short: { en: 'Manufacturing share', bn: 'উৎপাদন শিল্পের অংশ' },
    unit: 'pct',
    unitNote: { en: 'Manufacturing value added as a share of GDP, percent.', bn: 'জিডিপিতে উৎপাদন শিল্পের মূল্য সংযোজনের অংশ, শতাংশ।' },
    chart: 'line',
    blurb: { en: 'How much of the economy comes from factories.', bn: 'অর্থনীতির কতটা আসে কারখানা থেকে।' },
  }),
  I({
    id: 'unemployment',
    code: 'SL.UEM.TOTL.ZS',
    topic: 'economy',
    name: { en: 'Unemployment (% of labour force, ILO modelled)', bn: 'বেকারত্ব (শ্রমশক্তির %, আইএলও মডেল)' },
    short: { en: 'Unemployment', bn: 'বেকারত্ব' },
    unit: 'pct',
    unitNote: {
      en: 'Share of the labour force without work but available for and seeking work; modelled ILO estimate.',
      bn: 'শ্রমশক্তির যে অংশ কাজ খুঁজছেন কিন্তু কাজ নেই; আইএলওর মডেলভিত্তিক প্রাক্কলন।',
    },
    chart: 'line',
    blurb: {
      en: 'A narrow measure: most Bangladeshis work informally, so low unemployment does not mean good jobs.',
      bn: 'একটি সীমিত মাপ: বেশির ভাগ মানুষ অনানুষ্ঠানিক খাতে কাজ করেন, তাই কম বেকারত্ব মানেই ভালো কাজ নয়।',
    },
  }),
  I({
    id: 'female-labour',
    code: 'SL.TLF.CACT.FE.ZS',
    topic: 'economy',
    name: { en: 'Female labour force participation (% of women 15+)', bn: 'নারী শ্রমশক্তি অংশগ্রহণ (১৫+ বয়সী নারীর %)' },
    short: { en: 'Women in the labour force', bn: 'শ্রমশক্তিতে নারী' },
    unit: 'pct',
    unitNote: { en: 'Share of women aged 15+ who work or seek work; modelled ILO estimate.', bn: '১৫+ বয়সী নারীদের মধ্যে যাঁরা কাজ করেন বা খোঁজেন; আইএলও প্রাক্কলন।' },
    chart: 'line',
    blurb: { en: 'How many women are working or looking for work.', bn: 'কতজন নারী কাজ করছেন বা কাজ খুঁজছেন।' },
  }),

  // ---- People ----------------------------------------------------------
  I({
    id: 'population',
    code: 'SP.POP.TOTL',
    topic: 'people',
    name: { en: 'Population, total', bn: 'মোট জনসংখ্যা' },
    short: { en: 'Population', bn: 'জনসংখ্যা' },
    unit: 'people',
    unitNote: { en: 'Mid-year estimate of all residents, regardless of citizenship.', bn: 'নাগরিকত্ব নির্বিশেষে সব বাসিন্দার বছরের মাঝামাঝি প্রাক্কলন।' },
    chart: 'area',
    blurb: { en: 'One of the most densely populated countries on Earth.', bn: 'পৃথিবীর সবচেয়ে ঘনবসতিপূর্ণ দেশগুলোর একটি।' },
  }),
  I({
    id: 'population-growth',
    code: 'SP.POP.GROW',
    topic: 'people',
    name: { en: 'Population growth (annual %)', bn: 'জনসংখ্যা বৃদ্ধির হার (বার্ষিক %)' },
    short: { en: 'Population growth', bn: 'জনসংখ্যা বৃদ্ধি' },
    unit: 'pct_change',
    unitNote: { en: 'Annual change in total population, percent.', bn: 'মোট জনসংখ্যার বার্ষিক পরিবর্তন, শতাংশ।' },
    chart: 'line',
    decimals: 2,
    blurb: { en: 'Growth has slowed sharply since the 1970s.', bn: '১৯৭০-এর দশকের পর বৃদ্ধির হার অনেক কমেছে।' },
  }),
  I({
    id: 'urban-population',
    code: 'SP.URB.TOTL.IN.ZS',
    topic: 'people',
    name: { en: 'Urban population (% of total)', bn: 'শহুরে জনসংখ্যা (মোটের %)' },
    short: { en: 'Urban share', bn: 'শহুরে জনসংখ্যা' },
    unit: 'pct',
    unitNote: { en: 'Share of people living in urban areas as defined by national statistics.', bn: 'জাতীয় পরিসংখ্যানের সংজ্ঞায় শহরে বসবাসকারীর অংশ।' },
    chart: 'line',
    blurb: { en: 'Bangladesh is urbanising fast, led by Dhaka and Chattogram.', bn: 'ঢাকা ও চট্টগ্রামকে কেন্দ্র করে দ্রুত নগরায়ণ হচ্ছে।' },
  }),
  I({
    id: 'life-expectancy',
    code: 'SP.DYN.LE00.IN',
    topic: 'people',
    name: { en: 'Life expectancy at birth (years)', bn: 'জন্মকালীন প্রত্যাশিত আয়ু (বছর)' },
    short: { en: 'Life expectancy', bn: 'প্রত্যাশিত আয়ু' },
    unit: 'years',
    unitNote: { en: 'Years a newborn would live if current mortality patterns stayed the same.', bn: 'বর্তমান মৃত্যুহার অপরিবর্তিত থাকলে একটি নবজাতক যত বছর বাঁচবে।' },
    chart: 'line',
    blurb: { en: 'How long a newborn can expect to live.', bn: 'একটি নবজাতক কত বছর বাঁচার আশা করতে পারে।' },
  }),
  I({
    id: 'fertility',
    code: 'SP.DYN.TFRT.IN',
    topic: 'people',
    name: { en: 'Fertility rate (births per woman)', bn: 'প্রজনন হার (নারীপ্রতি সন্তান)' },
    short: { en: 'Fertility rate', bn: 'প্রজনন হার' },
    unit: 'births',
    unitNote: { en: 'Average children a woman would have over her lifetime at current age-specific rates.', bn: 'বর্তমান বয়সভিত্তিক হারে একজন নারী জীবনে গড়ে যতজন সন্তান জন্ম দেবেন।' },
    chart: 'line',
    decimals: 2,
    blurb: { en: 'From around six children per woman to close to replacement level.', bn: 'নারীপ্রতি প্রায় ছয় সন্তান থেকে প্রতিস্থাপন স্তরের কাছাকাছি।' },
  }),
  I({
    id: 'infant-mortality',
    code: 'SP.DYN.IMRT.IN',
    topic: 'people',
    name: { en: 'Infant mortality (per 1,000 live births)', bn: 'শিশুমৃত্যু হার (প্রতি হাজার জীবিত জন্মে)' },
    short: { en: 'Infant mortality', bn: 'শিশুমৃত্যু' },
    unit: 'per1000',
    unitNote: { en: 'Babies who die before their first birthday, per 1,000 live births.', bn: 'প্রথম জন্মদিনের আগে মারা যাওয়া শিশু, প্রতি হাজার জীবিত জন্মে।' },
    chart: 'line',
    blurb: { en: 'Lower is better.', bn: 'যত কম, তত ভালো।' },
  }),

  // ---- Money & prices --------------------------------------------------
  I({
    id: 'exchange-rate',
    code: 'PA.NUS.FCRF',
    topic: 'money',
    name: { en: 'Official exchange rate (taka per US$, annual average)', bn: 'সরকারি বিনিময় হার (প্রতি মার্কিন ডলারে টাকা, বার্ষিক গড়)' },
    short: { en: 'Taka per US dollar', bn: 'ডলারপ্রতি টাকা' },
    unit: 'bdt_per_usd',
    unitNote: {
      en: 'Taka per US dollar, annual average of the official rate. Higher means a weaker taka.',
      bn: 'প্রতি মার্কিন ডলারে টাকা, সরকারি হারের বার্ষিক গড়। বেশি মানে দুর্বল টাকা।',
    },
    chart: 'line',
    peers: false,
    decimals: 2,
    blurb: { en: 'How many taka one US dollar buys, year by year.', bn: 'বছরে বছরে এক মার্কিন ডলারে কত টাকা।' },
  }),
  I({
    id: 'inflation',
    code: 'FP.CPI.TOTL.ZG',
    topic: 'money',
    name: { en: 'Inflation, consumer prices (annual %)', bn: 'মূল্যস্ফীতি, ভোক্তা মূল্য (বার্ষিক %)' },
    short: { en: 'Inflation', bn: 'মূল্যস্ফীতি' },
    unit: 'pct_change',
    unitNote: { en: 'Annual change in the consumer price index, percent (calendar year).', bn: 'ভোক্তা মূল্যসূচকের বার্ষিক পরিবর্তন, শতাংশ (পঞ্জিকা বছর)।' },
    chart: 'bar',
    blurb: { en: 'How fast everyday prices rose.', bn: 'দৈনন্দিন জিনিসের দাম কত দ্রুত বেড়েছে।' },
  }),
  I({
    id: 'reserves',
    code: 'FI.RES.TOTL.CD',
    topic: 'money',
    name: { en: 'Total reserves including gold (current US$)', bn: 'মোট রিজার্ভ, স্বর্ণসহ (চলতি মার্কিন ডলার)' },
    short: { en: 'Foreign reserves', bn: 'বৈদেশিক মুদ্রার রিজার্ভ' },
    unit: 'usd',
    unitNote: {
      en: 'Gold, foreign currency and IMF reserve positions held by the central bank, end of year, current US dollars (World Bank/IMF definition).',
      bn: 'কেন্দ্রীয় ব্যাংকের স্বর্ণ, বৈদেশিক মুদ্রা ও আইএমএফ রিজার্ভ অবস্থান, বছর শেষে, চলতি মার্কিন ডলারে (বিশ্বব্যাংক/আইএমএফ সংজ্ঞা)।',
    },
    chart: 'area',
    blurb: { en: 'The cushion that pays for imports and defends the taka.', bn: 'যে সঞ্চয় দিয়ে আমদানি ব্যয় মেটে ও টাকার মান রক্ষা হয়।' },
  }),

  // ---- Development -----------------------------------------------------
  I({
    id: 'electricity-access',
    code: 'EG.ELC.ACCS.ZS',
    topic: 'development',
    name: { en: 'Access to electricity (% of population)', bn: 'বিদ্যুৎ সুবিধা (জনসংখ্যার %)' },
    short: { en: 'Electricity access', bn: 'বিদ্যুৎ সুবিধা' },
    unit: 'pct',
    unitNote: { en: 'Share of people with access to electricity, percent.', bn: 'বিদ্যুৎ সুবিধাপ্রাপ্ত মানুষের অংশ, শতাংশ।' },
    chart: 'line',
    blurb: { en: 'How many people have electricity at home.', bn: 'কতজন মানুষের ঘরে বিদ্যুৎ আছে।' },
  }),
  I({
    id: 'internet-users',
    code: 'IT.NET.USER.ZS',
    topic: 'development',
    name: { en: 'Individuals using the internet (% of population)', bn: 'ইন্টারনেট ব্যবহারকারী (জনসংখ্যার %)' },
    short: { en: 'Internet users', bn: 'ইন্টারনেট ব্যবহারকারী' },
    unit: 'pct',
    unitNote: { en: 'Share of people who used the internet in the last three months (ITU estimate).', bn: 'গত তিন মাসে ইন্টারনেট ব্যবহারকারীর অংশ (আইটিইউ প্রাক্কলন)।' },
    chart: 'line',
    blurb: { en: 'How many people are online.', bn: 'কতজন মানুষ অনলাইনে।' },
  }),
  I({
    id: 'mobile-subscriptions',
    code: 'IT.CEL.SETS.P2',
    topic: 'development',
    name: { en: 'Mobile cellular subscriptions (per 100 people)', bn: 'মোবাইল ফোন সংযোগ (প্রতি ১০০ জনে)' },
    short: { en: 'Mobile subscriptions', bn: 'মোবাইল সংযোগ' },
    unit: 'per100',
    unitNote: { en: 'Active SIM subscriptions per 100 people; can exceed 100 because many people hold several SIMs.', bn: 'প্রতি ১০০ জনে সক্রিয় সিম; অনেকের একাধিক সিম থাকায় ১০০ ছাড়াতে পারে।' },
    chart: 'line',
    blurb: { en: 'Mobile connections, the backbone of mobile banking such as bKash and Nagad.', bn: 'মোবাইল সংযোগ, বিকাশ-নগদের মতো মোবাইল ব্যাংকিংয়ের ভিত্তি।' },
  }),
  I({
    id: 'literacy',
    code: 'SE.ADT.LITR.ZS',
    topic: 'development',
    name: { en: 'Adult literacy rate (% of people 15+)', bn: 'প্রাপ্তবয়স্ক সাক্ষরতার হার (১৫+ বয়সীদের %)' },
    short: { en: 'Adult literacy', bn: 'প্রাপ্তবয়স্ক সাক্ষরতা' },
    unit: 'pct',
    unitNote: {
      en: 'Share of people aged 15+ who can read and write a short simple statement. Surveyed only in some years, so points are sparse.',
      bn: '১৫+ বয়সীদের মধ্যে যাঁরা সহজ বাক্য পড়তে ও লিখতে পারেন। কিছু বছরেই জরিপ হয়, তাই উপাত্ত বিরল।',
    },
    chart: 'line',
    decimals: 0,
    blurb: { en: 'Measured in occasional surveys, not every year.', bn: 'প্রতি বছর নয়, মাঝে মাঝে জরিপে মাপা হয়।' },
  }),
  I({
    id: 'poverty',
    code: 'SI.POV.DDAY',
    topic: 'development',
    name: { en: 'Extreme poverty ($3.00 a day, 2021 PPP, % of population)', bn: 'চরম দারিদ্র্য (দৈনিক ৩.০০ ডলার, ২০২১ পিপিপি, জনসংখ্যার %)' },
    short: { en: 'Extreme poverty', bn: 'চরম দারিদ্র্য' },
    unit: 'pct',
    unitNote: {
      en: 'Share living on less than $3.00 a day at 2021 purchasing power parity (the World Bank international poverty line). Survey years only.',
      bn: '২০২১ ক্রয়ক্ষমতা সমতায় দৈনিক ৩.০০ ডলারের কম আয়ে বসবাসকারীর অংশ (বিশ্বব্যাংকের আন্তর্জাতিক দারিদ্র্যরেখা)। শুধু জরিপের বছর।',
    },
    chart: 'line',
    blurb: { en: 'Lower is better. Based on household surveys every few years.', bn: 'যত কম, তত ভালো। কয়েক বছর পরপর খানা জরিপের ভিত্তিতে।' },
  }),

  // ---- Environment -----------------------------------------------------
  I({
    id: 'co2-per-capita',
    code: 'EN.GHG.CO2.PC.CE.AR5',
    topic: 'environment',
    name: { en: 'CO₂ emissions per capita (t CO₂e, excl. land use)', bn: 'মাথাপিছু কার্বন ডাই-অক্সাইড নিঃসরণ (টন, ভূমি ব্যবহার বাদে)' },
    short: { en: 'CO₂ per person', bn: 'মাথাপিছু CO₂' },
    unit: 'tco2',
    unitNote: {
      en: 'Tonnes of CO₂ per person per year, excluding land use, land-use change and forestry (LULUCF).',
      bn: 'জনপ্রতি বছরে টন CO₂, ভূমি ব্যবহার, ভূমি ব্যবহার পরিবর্তন ও বনায়ন (LULUCF) বাদে।',
    },
    chart: 'line',
    decimals: 2,
    blurb: { en: 'Among the lowest per-person emitters, and among the most exposed to climate change.', bn: 'মাথাপিছু নিঃসরণে সর্বনিম্নদের একটি, অথচ জলবায়ু ঝুঁকিতে শীর্ষে।' },
  }),
  I({
    id: 'pm25',
    code: 'EN.ATM.PM25.MC.M3',
    topic: 'environment',
    name: { en: 'PM2.5 air pollution, mean annual exposure (µg/m³)', bn: 'পিএম২.৫ বায়ুদূষণ, বার্ষিক গড় সংস্পর্শ (মাইক্রোগ্রাম/ঘনমিটার)' },
    short: { en: 'PM2.5 exposure', bn: 'পিএম২.৫ দূষণ' },
    unit: 'ugm3',
    unitNote: {
      en: 'Population-weighted average fine-particle concentration. The WHO guideline is 5 µg/m³.',
      bn: 'জনসংখ্যা-ভারিত গড় সূক্ষ্ম কণার ঘনত্ব। বিশ্ব স্বাস্থ্য সংস্থার নির্দেশিত মাত্রা ৫ মাইক্রোগ্রাম/ঘনমিটার।',
    },
    chart: 'line',
    blurb: { en: 'Lower is better. Bangladesh has some of the most polluted air in the world.', bn: 'যত কম, তত ভালো। বাংলাদেশের বাতাস বিশ্বের সবচেয়ে দূষিতগুলোর একটি।' },
  }),
  I({
    id: 'forest-area',
    code: 'AG.LND.FRST.ZS',
    topic: 'environment',
    name: { en: 'Forest area (% of land area)', bn: 'বনভূমি (স্থলভাগের %)' },
    short: { en: 'Forest cover', bn: 'বনভূমি' },
    unit: 'pct',
    unitNote: { en: 'Land under natural or planted trees of at least 5 metres, percent of land area (FAO).', bn: 'অন্তত ৫ মিটার উঁচু প্রাকৃতিক বা রোপিত গাছে ঢাকা জমি, স্থলভাগের শতাংশ (এফএও)।' },
    chart: 'line',
    blurb: { en: 'Includes the Sundarbans, the largest mangrove forest in the world.', bn: 'বিশ্বের বৃহত্তম ম্যানগ্রোভ বন সুন্দরবনসহ।' },
  }),
  I({
    id: 'renewable-energy',
    code: 'EG.FEC.RNEW.ZS',
    topic: 'environment',
    name: { en: 'Renewable energy consumption (% of final energy)', bn: 'নবায়নযোগ্য জ্বালানি ব্যবহার (চূড়ান্ত জ্বালানির %)' },
    short: { en: 'Renewable energy share', bn: 'নবায়নযোগ্য জ্বালানি' },
    unit: 'pct',
    unitNote: {
      en: 'Share of renewables (including traditional biomass such as firewood) in total final energy consumption.',
      bn: 'মোট চূড়ান্ত জ্বালানি ব্যবহারে নবায়নযোগ্য উৎসের অংশ (জ্বালানি কাঠের মতো প্রচলিত জৈববস্তুসহ)।',
    },
    chart: 'line',
    blurb: { en: 'Includes traditional biomass such as firewood, so a falling share can reflect households switching to gas and grid power.', bn: 'জ্বালানি কাঠের মতো প্রচলিত জৈববস্তু অন্তর্ভুক্ত, তাই পরিবারগুলো গ্যাস ও বিদ্যুতে গেলে এ হার কমতে পারে।' },
  }),
]

export const INDICATOR_BY_ID: Record<string, Indicator> = Object.fromEntries(INDICATORS.map((i) => [i.id, i]))
export const topicOf = (id: TopicId) => TOPICS.find((t) => t.id === id)!
