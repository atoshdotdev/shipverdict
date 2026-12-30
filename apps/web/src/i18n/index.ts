import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en';

const resources = { en };
const defaultNS = 'common';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: typeof resources.en;
    enableSelector: true;
  }
}

export const i18n = createInstance();

i18n.on('languageChanged', () => {
  if (typeof document === 'undefined') return;
  const language = i18n.resolvedLanguage ?? 'en';
  document.documentElement.lang = language;
  document.documentElement.dir = i18n.dir(language);
});

void i18n.use(initReactI18next).init({
  resources,
  defaultNS,
  ns: Object.keys(resources.en),
  supportedLngs: Object.keys(resources),
  lng: 'en',
  fallbackLng: 'en',
  enableSelector: true,
  interpolation: { escapeValue: false },
});
