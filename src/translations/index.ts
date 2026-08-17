import { en } from './en';
import { bn } from './bn';

export type TranslationKey = keyof typeof en;
export type Language = 'en' | 'bn';

export const translations = {
  en,
  bn,
};

export function t(key: TranslationKey, lang: Language = 'en', params?: Record<string, string>): string {
  const dict = translations[lang] || translations.en;
  let text = (dict as any)[key] || (translations.en as any)[key] || key;
  
  if (params) {
    Object.entries(params).forEach(([paramKey, paramVal]) => {
      text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), paramVal);
    });
  }
  
  return text;
}
