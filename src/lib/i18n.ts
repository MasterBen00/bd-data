import { computed, ref, watch } from 'vue'
import type { L10n, Lang } from '../../shared/indicators'
import { formatYear, toBanglaDigits } from '../../shared/format'

const initial = (): Lang => (document.documentElement.lang === 'bn' ? 'bn' : 'en')
export const lang = ref<Lang>(initial())

watch(lang, (l) => {
  document.documentElement.lang = l
  try {
    localStorage.setItem('bd-data-lang', l)
  } catch {
    /* private mode */
  }
})

const UI = {
  siteName: { en: 'Bangladesh in Data', bn: 'উপাত্তে বাংলাদেশ' },
  tagline: { en: 'Open data about Bangladesh, charted and cited.', bn: 'বাংলাদেশের উন্মুক্ত উপাত্ত, চার্টে ও সূত্রসহ।' },
  heroTitle: { en: 'Bangladesh, in numbers you can check.', bn: 'বাংলাদেশ, যাচাইযোগ্য সংখ্যায়।' },
  heroBody: {
    en: 'Interactive charts of the economy, people, money and the environment, built on open data. Every number links to its source, and every chart downloads as CSV or embeds in your story.',
    bn: 'অর্থনীতি, জনসংখ্যা, টাকা ও পরিবেশের ইন্টারঅ্যাকটিভ চার্ট, উন্মুক্ত উপাত্তের ভিত্তিতে। প্রতিটি সংখ্যার সূত্র দেওয়া আছে; প্রতিটি চার্ট CSV হিসেবে নামানো বা আপনার লেখায় এমবেড করা যায়।',
  },
  explore: { en: 'Explore topics', bn: 'বিষয়ভিত্তিক দেখুন' },
  compare: { en: 'Compare', bn: 'তুলনা' },
  topics: { en: 'Topics', bn: 'বিষয়' },
  sources: { en: 'Sources', bn: 'সূত্র' },
  headlines: { en: 'Latest figures', bn: 'সর্বশেষ পরিসংখ্যান' },
  featured: { en: 'Featured stories', bn: 'বিশেষ প্রতিবেদন' },
  vsPrev: { en: 'vs', bn: 'তুলনায়' },
  latest: { en: 'Latest', bn: 'সর্বশেষ' },
  range: { en: 'Range', bn: 'সময়কাল' },
  all: { en: 'All', bn: 'সব' },
  chart: { en: 'Chart', bn: 'চার্ট' },
  table: { en: 'Table', bn: 'সারণি' },
  compareWith: { en: 'Compare with', bn: 'তুলনা করুন' },
  downloadCsv: { en: 'CSV', bn: 'CSV' },
  embed: { en: 'Embed', bn: 'এমবেড' },
  image: { en: 'Image', bn: 'ছবি' },
  source: { en: 'Source', bn: 'সূত্র' },
  lastUpdated: { en: 'World Bank update', bn: 'বিশ্বব্যাংকের হালনাগাদ' },
  fetched: { en: 'fetched', bn: 'সংগ্রহ' },
  dataRevision: { en: 'Data revision', bn: 'উপাত্তের সংস্করণ' },
  downloadRevisionCsv: { en: 'Download changes as CSV', bn: 'পরিবর্তনের CSV ডাউনলোড করুন' },
  revisionHistory: { en: 'GDP revision history', bn: 'জিডিপির সংস্করণ ইতিহাস' },
  revisionHelp: { en: 'These timestamps show when Bangladesh in Data first observed each change. GDP values are in current US dollars.', bn: 'বাংলাদেশের উপাত্তে প্রতিটি পরিবর্তন প্রথম সংগ্রহের সময় এখানে দেখানো হয়েছে। জিডিপির মান চলতি মার্কিন ডলারে।' },
  revisionBaseline: { en: 'First archived version. Future revisions will show changes against it.', bn: 'সংরক্ষিত প্রথম সংস্করণ। পরবর্তী সংস্করণের পরিবর্তন এর সঙ্গে তুলনা করা হবে।' },
  revisionMissing: { en: 'This revision is unavailable.', bn: 'এই সংস্করণটি পাওয়া যায়নি।' },
  openRevision: { en: 'Open chart with this revision', bn: 'এই সংস্করণের চার্ট খুলুন' },
  latestRevision: { en: 'Return to latest data', bn: 'সর্বশেষ উপাত্তে ফিরুন' },
  priorValue: { en: 'Previous value', bn: 'আগের মান' },
  revisedValue: { en: 'Revised value', bn: 'সংশোধিত মান' },
  noObservation: { en: 'No value', bn: 'মান নেই' },
  events: { en: 'Events', bn: 'ঘটনা' },
  eventsNote: { en: 'Events are shown for context. A marker does not mean the event caused a change in the data.', bn: 'ঘটনাগুলো শুধু প্রেক্ষাপটের জন্য। চিহ্ন থাকার অর্থ এই নয় যে ঘটনাটি উপাত্তে পরিবর্তন ঘটিয়েছে।' },
  units: { en: 'Units', bn: 'একক' },
  definition: { en: 'Definition', bn: 'সংজ্ঞা' },
  year: { en: 'Year', bn: 'বছর' },
  date: { en: 'Date', bn: 'তারিখ' },
  loading: { en: 'Loading…', bn: 'লোড হচ্ছে…' },
  noData: {
    en: 'No data yet. The hourly job fills the database from the World Bank; try again shortly.',
    bn: 'এখনো উপাত্ত নেই। প্রতি ঘণ্টার কাজটি বিশ্বব্যাংক থেকে ডেটাবেস ভরে; একটু পরে আবার চেষ্টা করুন।',
  },
  loadError: { en: 'Could not load the data.', bn: 'উপাত্ত লোড করা যায়নি।' },
  retry: { en: 'Retry', bn: 'আবার চেষ্টা' },
  copy: { en: 'Copy', bn: 'কপি' },
  copied: { en: 'Copied', bn: 'কপি হয়েছে' },
  close: { en: 'Close', bn: 'বন্ধ' },
  embedTitle: { en: 'Embed this chart', bn: 'চার্টটি এমবেড করুন' },
  embedHelp: {
    en: 'Paste this into your page. The chart resizes to fit and links back to its source.',
    bn: 'আপনার পেজে এটি বসান। চার্টটি জায়গা অনুযায়ী মানিয়ে নেবে এবং সূত্রের লিংক দেখাবে।',
  },
  theme: { en: 'Theme', bn: 'থিম' },
  dark: { en: 'Dark', bn: 'ডার্ক' },
  light: { en: 'Light', bn: 'লাইট' },
  language: { en: 'Language', bn: 'ভাষা' },
  preview: { en: 'Preview', bn: 'প্রিভিউ' },
  indicators: { en: 'indicators', bn: 'সূচক' },
  seeAll: { en: 'See all', bn: 'সব দেখুন' },
  readChart: { en: 'Open chart', bn: 'চার্ট দেখুন' },
  madeBy: { en: 'Made by', bn: 'তৈরি করেছেন' },
  owner: { en: 'Baniamin Shams', bn: 'Baniamin Shams' },
  dataSources: { en: 'Data sources & licences', bn: 'উপাত্তের সূত্র ও লাইসেন্স' },
  wbLicence: {
    en: 'World Bank data: CC BY 4.0. Fuel prices: official announcements as reported by the cited outlets.',
    bn: 'বিশ্বব্যাংকের উপাত্ত: CC BY 4.0। জ্বালানির দাম: উল্লিখিত সংবাদমাধ্যমে প্রকাশিত সরকারি ঘোষণা।',
  },
  peers: { en: 'Neighbours', bn: 'প্রতিবেশী' },
  rankNote: { en: 'Bangladesh ranks', bn: 'বাংলাদেশের অবস্থান' },
  of: { en: 'of', bn: 'এর মধ্যে' },
  inYear: { en: 'in', bn: 'সালে' },
  notFound: { en: 'Page not found', bn: 'পাতাটি পাওয়া যায়নি' },
  backHome: { en: 'Back to the home page', bn: 'প্রথম পাতায় ফিরুন' },
  fuelPrices: { en: 'Fuel prices', bn: 'জ্বালানির দাম' },
  exchangeRates: { en: 'Exchange rates', bn: 'বিনিময় হার' },
  perLitre: { en: 'per litre', bn: 'প্রতি লিটার' },
  perKg: { en: 'per kg', bn: 'প্রতি কেজি' },
  since: { en: 'since', bn: 'থেকে' },
  noChange: { en: 'no change', bn: 'অপরিবর্তিত' },
  first: { en: 'first entry', bn: 'প্রথম তথ্য' },
  previous: { en: 'previous', bn: 'আগের' },
  verifiedFrom: { en: 'Verified from', bn: 'যাচাইয়ের সূত্র' },
  crossCheck: { en: 'cross-check', bn: 'মিলিয়ে দেখা' },
  mode: { en: 'Mode', bn: 'ধরন' },
  actual: { en: 'Actual values', bn: 'প্রকৃত মান' },
  indexed: { en: 'Indexed (=100)', bn: 'সূচক (=১০০)' },
  dualAxis: { en: 'Dual axis', bn: 'দুই অক্ষ' },
  countries: { en: 'Countries', bn: 'দেশ' },
  indicatorsCap: { en: 'Indicators', bn: 'সূচক' },
  country: { en: 'Country', bn: 'দেশ' },
  indicator: { en: 'Indicator', bn: 'সূচক' },
  add: { en: 'Add', bn: 'যোগ করুন' },
  remove: { en: 'Remove', bn: 'সরান' },
  share: { en: 'Copy link', bn: 'লিংক কপি' },
  indexNote: { en: 'Each series is divided by its value in the base year and multiplied by 100, so lines show relative change.', bn: 'প্রতিটি সিরিজকে ভিত্তিবছরের মান দিয়ে ভাগ করে ১০০ দিয়ে গুণ করা হয়েছে, তাই রেখাগুলো আপেক্ষিক পরিবর্তন দেখায়।' },
  baseYear: { en: 'base year', bn: 'ভিত্তিবছর' },
  dualNote: { en: 'Two scales on one chart can suggest relationships that are not there. Read each line against its own axis.', bn: 'এক চার্টে দুই স্কেল এমন সম্পর্কের ইঙ্গিত দিতে পারে যা আসলে নেই। প্রতিটি রেখা নিজের অক্ষের সঙ্গে মিলিয়ে পড়ুন।' },
  pickTwo: { en: 'Pick up to three.', bn: 'সর্বোচ্চ তিনটি বেছে নিন।' },
  dailySeries: { en: 'Daily rates', bn: 'দৈনিক হার' },
  annualOfficial: { en: 'Official annual average since 1971', bn: '১৯৭১ থেকে সরকারি বার্ষিক গড়' },
  takaPer: { en: 'Taka per unit', bn: 'প্রতি এককে টাকা' },
  currency: { en: 'Currency', bn: 'মুদ্রা' },
  rate: { en: 'Rate', bn: 'হার' },
  change: { en: 'Change', bn: 'পরিবর্তন' },
  product: { en: 'Product', bn: 'পণ্য' },
  price: { en: 'Price', bn: 'দাম' },
  history: { en: 'Price history', bn: 'দামের ইতিহাস' },
  allChanges: { en: 'Every verified change', bn: 'যাচাই করা সব পরিবর্তন' },
  home: { en: 'Home', bn: 'প্রথম পাতা' },
} satisfies Record<string, L10n>

export type UiKey = keyof typeof UI

export const t = (key: UiKey): string => UI[key][lang.value]
export const tl = (v: L10n): string => v[lang.value]
export const yr = (y: number) => formatYear(y, lang.value)
export const digits = (s: string | number) => (lang.value === 'bn' ? toBanglaDigits(s) : String(s))
export const isBn = computed(() => lang.value === 'bn')

/** "vs 2024" / "২০২৪ সালের তুলনায়" */
export const vsYear = (y: number) => (lang.value === 'bn' ? `${formatYear(y, 'bn')} সালের তুলনায়` : `vs ${y}`)
