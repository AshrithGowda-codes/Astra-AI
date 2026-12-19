'use client';

import Link from 'next/link';
import { useLanguageStore } from '@/store/language';
import { translations } from '@/lib/translations/landing';
import { useState, useEffect } from 'react';

export default function PublicNavbar() {
  const { language, setLanguage } = useLanguageStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const t = mounted ? translations[language].nav : translations['en'].nav;

  return (
    <nav className="flex items-center justify-between px-6 py-4 bg-white shadow-sm border-b border-green-50">
      <div className="flex items-center">
        <Link href="/">
          <div className="relative w-[90px] h-[30px] md:w-[120px] md:h-[40px]">
            <img src="/images/logo/astra-ai-logo.png" alt="ASTRA AI Logo" className="w-full h-full object-contain" />
          </div>
        </Link>
      </div>
      <div className="hidden md:flex items-center space-x-8">
        <Link href="/" className="text-gray-700 hover:text-green-700 font-medium">{t.home}</Link>
        <Link href="#features" className="text-gray-700 hover:text-green-700 font-medium">{t.features}</Link>
        <Link href="#how-it-works" className="text-gray-700 hover:text-green-700 font-medium">{t.howItWorks}</Link>
        <Link href="#about" className="text-gray-700 hover:text-green-700 font-medium">{t.about}</Link>
        <Link href="#contact" className="text-gray-700 hover:text-green-700 font-medium">{t.contact}</Link>
      </div>
      <div className="flex items-center space-x-4">
        {mounted && (
          <select 
            value={language} 
            onChange={(e) => setLanguage(e.target.value as 'en' | 'kn')}
            className="text-sm bg-gray-50 border border-gray-200 rounded-md px-2 py-1 text-gray-700 focus:outline-none focus:border-green-600"
          >
            <option value="en">English</option>
            <option value="kn">ಕನ್ನಡ</option>
          </select>
        )}
        <Link href="/login" className="hidden sm:inline-block text-green-700 font-medium hover:text-green-800">{t.login}</Link>
        <Link href="/register" className="bg-green-700 text-white px-4 py-2 rounded-md font-medium hover:bg-green-800 transition-colors whitespace-nowrap">{t.getStarted}</Link>
      </div>
    </nav>
  );
}
