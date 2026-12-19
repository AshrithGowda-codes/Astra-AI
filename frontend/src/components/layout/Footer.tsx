'use client';

import Link from 'next/link';
import { useLanguageStore } from '@/store/language';
import { translations } from '@/lib/translations/landing';
import { useState, useEffect } from 'react';

export default function Footer() {
  const { language } = useLanguageStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const t = mounted ? translations[language] : translations['en'];

  return (
    <footer className="bg-green-900 text-white py-12 px-6">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="col-span-1 md:col-span-1">
          <h3 className="text-2xl font-bold mb-2">ASTRA AI</h3>
          <p className="text-green-200">{t.footer.platform}</p>
        </div>
        
        <div>
          <h4 className="text-lg font-semibold mb-4">{t.footer.quickLinks}</h4>
          <ul className="space-y-2">
            <li><Link href="#features" className="text-green-200 hover:text-white">{t.nav.features}</Link></li>
            <li><Link href="#how-it-works" className="text-green-200 hover:text-white">{t.nav.howItWorks}</Link></li>
            <li><Link href="#about" className="text-green-200 hover:text-white">{t.nav.about}</Link></li>
            <li><Link href="#contact" className="text-green-200 hover:text-white">{t.nav.contact}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-lg font-semibold mb-4">{t.footer.focusCrops}</h4>
          <ul className="space-y-2">
            <li className="text-green-200">{t.crops.arecanut}</li>
            <li className="text-green-200">{t.crops.paddy}</li>
          </ul>
        </div>

        <div>
          <h4 className="text-lg font-semibold mb-4">{t.footer.languages}</h4>
          <ul className="space-y-2">
            <li className="text-green-200">{t.footer.english}</li>
            <li className="text-green-200">{t.footer.kannada}</li>
          </ul>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto mt-12 pt-8 border-t border-green-800 text-center text-green-300">
        <p>{t.footer.copyright}</p>
      </div>
    </footer>
  );
}
