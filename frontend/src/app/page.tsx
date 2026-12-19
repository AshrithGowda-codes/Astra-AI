'use client';
import PublicNavbar from '@/components/layout/PublicNavbar';
import Footer from '@/components/layout/Footer';
import { Leaf, DollarSign, CloudSun, Users, CheckCircle, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { useLanguageStore } from '@/store/language';
import { translations } from '@/lib/translations/landing';
import { useState, useEffect } from 'react';

import Image from 'next/image';

const ImagePlaceholder = ({ src, alt, className }: { src: string, alt: string, className?: string }) => {
  const [hasError, setHasError] = useState(false);

  return (
    <div className={`relative ${className || ''}`}>
      {!hasError ? (
        <Image 
          src={src} 
          alt={alt} 
          fill
          className="object-cover z-10"
          onError={() => setHasError(true)}
        />
      ) : (
        <div className="absolute inset-0 bg-gray-100 flex items-center justify-center text-gray-400 text-sm border-2 border-dashed rounded-xl z-0">
          Image will be added here
        </div>
      )}
    </div>
  );
};

export default function Home() {
  const { language } = useLanguageStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const t = mounted ? translations[language] : translations['en'];

  return (
    <div className="flex flex-col min-h-screen bg-stone-50">
      <PublicNavbar />
      
      <main className="flex-grow">
        {/* HERO SECTION */}
        <section className="bg-green-50 pt-20 pb-16 px-6">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-12">
            <div className="md:w-1/2 space-y-6">
              <h1 className="text-4xl md:text-5xl font-extrabold text-green-900 leading-tight">
                {t.hero.title}
              </h1>
              <p className="text-lg text-gray-700 leading-relaxed">
                {t.hero.desc}
              </p>
              <div className="flex flex-wrap gap-4 pt-4">
                <Link href="/register" className="bg-green-700 text-white px-8 py-3 rounded-md font-semibold text-lg hover:bg-green-800 transition-colors shadow-sm">
                  {t.hero.getStarted}
                </Link>
                <Link href="#features" className="bg-white text-green-800 border border-green-700 px-8 py-3 rounded-md font-semibold text-lg hover:bg-green-50 transition-colors">
                  {t.hero.exploreFeatures}
                </Link>
              </div>
            </div>
            <div className="md:w-1/2 w-full h-80 md:h-96 relative">
              <ImagePlaceholder 
                src="/images/landing/hero-farmer.jpg" 
                alt="Happy Farmer" 
                className="w-full h-full rounded-3xl shadow-xl border-4 border-white overflow-hidden" 
              />
            </div>
          </div>
        </section>

        {/* PROBLEM SECTION */}
        <section className="py-20 px-6 bg-white">
          <div className="max-w-7xl mx-auto text-center">
            <h2 className="text-3xl font-bold text-green-900 mb-12">{t.problem.title}</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="bg-green-50 rounded-2xl p-6 text-center hover:shadow-md transition-shadow">
                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-green-800">
                  <Leaf size={32} />
                </div>
                <h3 className="font-semibold text-gray-900 text-lg">{t.problem.cropDiseases}</h3>
              </div>
              <div className="bg-green-50 rounded-2xl p-6 text-center hover:shadow-md transition-shadow">
                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-green-800">
                  <DollarSign size={32} />
                </div>
                <h3 className="font-semibold text-gray-900 text-lg">{t.problem.marketPrices}</h3>
              </div>
              <div className="bg-green-50 rounded-2xl p-6 text-center hover:shadow-md transition-shadow">
                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-green-800">
                  <CloudSun size={32} />
                </div>
                <h3 className="font-semibold text-gray-900 text-lg">{t.problem.weather}</h3>
              </div>
              <div className="bg-green-50 rounded-2xl p-6 text-center hover:shadow-md transition-shadow">
                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-green-800">
                  <Users size={32} />
                </div>
                <h3 className="font-semibold text-gray-900 text-lg">{t.problem.connection}</h3>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="py-20 px-6 bg-stone-100">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-green-900 mb-2">{t.features.title}</h2>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { name: t.features.diseaseDetection, icon: <Smartphone size={24} /> },
                { name: t.features.marketPrice, icon: <DollarSign size={24} /> },
                { name: t.features.advisory, icon: <Leaf size={24} /> },
                { name: t.features.weather, icon: <CloudSun size={24} /> },
                { name: t.features.schemes, icon: <CheckCircle size={24} /> },
                { name: t.features.marketplace, icon: <Users size={24} /> },
                { name: t.features.aiAssistant, icon: <Smartphone size={24} /> },
                { name: t.features.notifications, icon: <CheckCircle size={24} /> },
              ].map((feature, idx) => (
                <div key={idx} className="bg-white p-6 rounded-xl shadow-sm hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
                  <div className="text-green-600 mb-4">{feature.icon}</div>
                  <h3 className="font-bold text-gray-900 mb-1">{feature.name}</h3>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how-it-works" className="py-20 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-green-900 mb-2">{t.howItWorks.title}</h2>
            </div>
            
            <div className="flex flex-col md:flex-row justify-between items-start relative">
              <div className="hidden md:block absolute top-8 left-0 right-0 h-0.5 bg-green-200 z-0"></div>
              
              {[
                { num: "01", name: t.howItWorks.step1 },
                { num: "02", name: t.howItWorks.step2 },
                { num: "03", name: t.howItWorks.step3 },
                { num: "04", name: t.howItWorks.step4 }
              ].map((step, idx) => (
                <div key={idx} className="relative z-10 flex flex-col items-center text-center w-full md:w-1/4 mb-10 md:mb-0 px-4">
                  <div className="w-16 h-16 rounded-full bg-green-700 text-white flex items-center justify-center text-2xl font-bold mb-6 shadow-md">
                    {step.num}
                  </div>
                  <h3 className="font-bold text-gray-900 text-lg mb-2">{step.name}</h3>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FOCUS CROPS */}
        <section className="py-20 px-6 bg-stone-100">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-green-900 mb-2">{t.crops.title}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div className="bg-white rounded-3xl overflow-hidden shadow-md group">
                <div className="h-64 overflow-hidden relative">
                  <ImagePlaceholder src="/images/landing/arecanut.jpg" alt="Arecanut" className="w-full h-full" />
                </div>
                <div className="p-8">
                  <h3 className="text-2xl font-bold text-green-900 mb-1">{t.crops.arecanut}</h3>
                  <div className="mt-4 space-y-2">
                    <p className="flex items-center text-gray-700"><CheckCircle className="w-5 h-5 text-green-600 mr-2" /> {t.features.diseaseDetection}</p>
                    <p className="flex items-center text-gray-700"><CheckCircle className="w-5 h-5 text-green-600 mr-2" /> {t.features.marketPrice}</p>
                    <p className="flex items-center text-gray-700"><CheckCircle className="w-5 h-5 text-green-600 mr-2" /> {t.features.advisory}</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white rounded-3xl overflow-hidden shadow-md group">
                <div className="h-64 overflow-hidden relative">
                  <ImagePlaceholder src="/images/landing/paddy.jpg" alt="Paddy" className="w-full h-full" />
                </div>
                <div className="p-8">
                  <h3 className="text-2xl font-bold text-green-900 mb-1">{t.crops.paddy}</h3>
                  <div className="mt-4 space-y-2">
                    <p className="flex items-center text-gray-700"><CheckCircle className="w-5 h-5 text-green-600 mr-2" /> {t.features.diseaseDetection}</p>
                    <p className="flex items-center text-gray-700"><CheckCircle className="w-5 h-5 text-green-600 mr-2" /> {t.features.marketPrice}</p>
                    <p className="flex items-center text-gray-700"><CheckCircle className="w-5 h-5 text-green-600 mr-2" /> {t.features.weather}</p>
                    <p className="flex items-center text-gray-700"><CheckCircle className="w-5 h-5 text-green-600 mr-2" /> {t.features.advisory}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>



        {/* REAL PRODUCT PREVIEW */}
        <section className="py-20 px-6 bg-white overflow-hidden">
          <div className="max-w-7xl mx-auto">
            <div className="flex gap-6 overflow-x-auto pb-8 snap-x snap-mandatory hide-scrollbar">
              {['disease-detection.jpg', 'market.jpg', 'advisory.jpg', 'farmer-marketplace.jpg'].map((img, idx) => (
                <div key={idx} className="min-w-[300px] md:min-w-[400px] h-64 md:h-80 snap-center shrink-0 relative">
                  <ImagePlaceholder src={`/images/landing/${img}`} alt={`Product preview ${idx + 1}`} className="w-full h-full rounded-xl shadow-lg border border-gray-100 overflow-hidden" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* WHY ASTRA AI & IMPACT */}
        <section id="about" className="py-20 px-6 bg-stone-100">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16">
            <div>
              <h2 className="text-3xl font-bold text-green-900 mb-8">{t.whyAstra.title}</h2>
              
              <ul className="space-y-6">
                {[
                  t.whyAstra.farmerCentric,
                  t.whyAstra.aiPowered,
                  t.whyAstra.dataInformed,
                  t.whyAstra.contextAware,
                  t.whyAstra.languages
                ].map((pt, idx) => (
                  <li key={idx} className="flex items-start">
                    <CheckCircle className="text-green-600 mt-1 mr-4 shrink-0" size={24} />
                    <div>
                      <strong className="text-lg text-gray-900 block">{pt}</strong>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            
            <div className="bg-white p-10 rounded-3xl shadow-md border-t-4 border-green-600 flex flex-col justify-center">
              <h3 className="text-2xl font-bold text-gray-900 mb-8 border-b pb-4">Our Impact Focus</h3>
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-2 h-12 bg-green-500 rounded-full"></div>
                  <div>
                    <h4 className="font-bold text-lg text-gray-800">{t.impact.cropAwareness}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-2 h-12 bg-green-500 rounded-full"></div>
                  <div>
                    <h4 className="font-bold text-lg text-gray-800">{t.impact.marketVisibility}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-2 h-12 bg-green-500 rounded-full"></div>
                  <div>
                    <h4 className="font-bold text-lg text-gray-800">{t.impact.aiAssistance}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-2 h-12 bg-green-500 rounded-full"></div>
                  <div>
                    <h4 className="font-bold text-lg text-gray-800">{t.impact.connection}</h4>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="relative py-24 px-6 overflow-hidden">
          <div className="absolute inset-0 z-0">
            <ImagePlaceholder src="/images/landing/cta-farm.jpg" alt="Farm Background" className="w-full h-full" />
            <div className="absolute inset-0 bg-green-900/90 z-20"></div>
          </div>
          
          <div className="relative z-30 max-w-4xl mx-auto text-center text-white">
            <h2 className="text-4xl md:text-5xl font-bold mb-10 leading-tight">
              {t.cta.title}
            </h2>
            <Link href="/register" className="inline-block bg-white text-green-900 px-10 py-4 rounded-full font-bold text-xl hover:bg-green-50 transition-colors shadow-lg transform hover:scale-105">
              {t.cta.button}
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
