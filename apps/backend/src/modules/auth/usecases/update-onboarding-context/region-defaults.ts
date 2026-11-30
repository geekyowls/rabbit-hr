import { AtsDateFormat } from '@db/enums';
import type { OrganizationAtsSettings } from '@db/entities';

type RegionDefaults = Pick<
  OrganizationAtsSettings,
  'country' | 'defaultCurrency' | 'dateFormat' | 'locale' | 'weekStartsOn'
>;

const EURO_COUNTRIES = [
  'AT',
  'BE',
  'DE',
  'ES',
  'FI',
  'FR',
  'IE',
  'IT',
  'NL',
  'PT',
];

const REGIONS: Record<string, Omit<RegionDefaults, 'country'>> = {
  GB: {
    defaultCurrency: 'GBP',
    dateFormat: AtsDateFormat.DMY,
    locale: 'en-GB',
    weekStartsOn: 1,
  },
  US: {
    defaultCurrency: 'USD',
    dateFormat: AtsDateFormat.MDY,
    locale: 'en-US',
    weekStartsOn: 0,
  },
  CA: {
    defaultCurrency: 'CAD',
    dateFormat: AtsDateFormat.ISO,
    locale: 'en-CA',
    weekStartsOn: 0,
  },
  AU: {
    defaultCurrency: 'AUD',
    dateFormat: AtsDateFormat.DMY,
    locale: 'en-AU',
    weekStartsOn: 1,
  },
  NZ: {
    defaultCurrency: 'NZD',
    dateFormat: AtsDateFormat.DMY,
    locale: 'en-NZ',
    weekStartsOn: 1,
  },
  IN: {
    defaultCurrency: 'INR',
    dateFormat: AtsDateFormat.DMY,
    locale: 'en-IN',
    weekStartsOn: 1,
  },
  SG: {
    defaultCurrency: 'SGD',
    dateFormat: AtsDateFormat.DMY,
    locale: 'en-SG',
    weekStartsOn: 1,
  },
  AE: {
    defaultCurrency: 'AED',
    dateFormat: AtsDateFormat.DMY,
    locale: 'en-AE',
    weekStartsOn: 1,
  },
};

export function regionDefaults(country?: string): Partial<RegionDefaults> {
  const code = country?.trim().toUpperCase();
  if (!code || !/^[A-Z]{2}$/.test(code)) return {};
  if (REGIONS[code]) return { country: code, ...REGIONS[code] };
  if (EURO_COUNTRIES.includes(code)) {
    return {
      country: code,
      defaultCurrency: 'EUR',
      dateFormat: AtsDateFormat.DMY,
      locale: 'en-IE',
      weekStartsOn: 1,
    };
  }
  return { country: code };
}
