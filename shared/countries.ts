/** Countries and aggregates we fetch from the World Bank. Bangladesh is always first. */
export const COUNTRIES = ['BGD', 'IND', 'PAK', 'LKA', 'VNM', 'NPL', 'SAS'] as const
export type CountryCode = (typeof COUNTRIES)[number]
export const PEERS: CountryCode[] = ['IND', 'PAK', 'LKA', 'VNM', 'NPL', 'SAS']

export const COUNTRY_NAMES: Record<CountryCode, { en: string; bn: string }> = {
  BGD: { en: 'Bangladesh', bn: 'বাংলাদেশ' },
  IND: { en: 'India', bn: 'ভারত' },
  PAK: { en: 'Pakistan', bn: 'পাকিস্তান' },
  LKA: { en: 'Sri Lanka', bn: 'শ্রীলঙ্কা' },
  VNM: { en: 'Vietnam', bn: 'ভিয়েতনাম' },
  NPL: { en: 'Nepal', bn: 'নেপাল' },
  SAS: { en: 'South Asia', bn: 'দক্ষিণ এশিয়া' },
}

export const isCountry = (v: string): v is CountryCode => (COUNTRIES as readonly string[]).includes(v)
