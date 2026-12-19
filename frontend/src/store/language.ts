import { create } from 'zustand';

interface LanguageState {
  language: 'en' | 'kn';
  setLanguage: (lang: 'en' | 'kn') => void;
}

const getInitialLanguage = (): 'en' | 'kn' => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('astra_language');
    if (saved === 'en' || saved === 'kn') {
      return saved;
    }
  }
  return 'en';
};

export const useLanguageStore = create<LanguageState>((set) => ({
  language: getInitialLanguage(),
  setLanguage: (lang) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('astra_language', lang);
    }
    set({ language: lang });
  },
}));
