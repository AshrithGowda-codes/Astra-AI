"use client"

import React, { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { useAuthStore } from "@/store/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Leaf, CheckCircle2, AlertTriangle, Send } from "lucide-react"
import { fetchApi } from "@/lib/api"

const translations = {
  English: {
    header: "AI Crop Advisory",
    subtitle: "Get personalized recommendations based on your crop, location, weather and soil data.",
    unavailable: "Unavailable",
    weatherDataUnavailable: "Weather data unavailable.",
    soilDataUnavailable: "Soil data unavailable.",
    marketDataUnavailable: "Market data unavailable.",
    tabs: {
      current_advisory: "Current Advisory",
      irrigation: "Irrigation",
      fertilizer_soil: "Fertilizer",
      pest_control: "Pest Control",
      harvest_market: "Harvesting",
      disease_management: "Disease Management",
      weather_advisory: "Weather Advisory",
      crop_growth: "Crop Growth",
    },
    todaysAdvisory: "Today's Advisory",
    weather: "Weather",
    diseasePrevention: "Disease Prevention",
    general: "General",
    aiRecommendation: "AI Recommendation",
    disclaimer: "Disclaimer: AI recommendations are for guidance only. For pesticide use, consult verified agricultural experts and do not rely on AI-generated dosages.",
    errorUnavailable: "Advisory is temporarily unavailable. Please try again later.",
    loading: "Loading advisory...",
    infoUnavailable: "Information unavailable.",
    askAstraTitle: "Ask ASTRA specific questions",
    askAstraPlaceholder: "E.g., Which exact fertilizer brand is best for my soil?",
  },
  Kannada: {
    header: "AI ಬೆಳೆ ಸಲಹೆ",
    subtitle: "ನಿಮ್ಮ ಬೆಳೆ, ಸ್ಥಳ, ಹವಾಮಾನ ಮತ್ತು ಮಣ್ಣಿನ ಆಧಾರದ ಮೇಲೆ ವೈಯಕ್ತಿಕಗೊಳಿಸಿದ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಿರಿ.",
    unavailable: "ಲಭ್ಯವಿಲ್ಲ",
    weatherDataUnavailable: "ಹವಾಮಾನ ಡೇಟಾ ಲಭ್ಯವಿಲ್ಲ.",
    soilDataUnavailable: "ಮಣ್ಣಿನ ಡೇಟಾ ಲಭ್ಯವಿಲ್ಲ.",
    marketDataUnavailable: "ಮಾರುಕಟ್ಟೆ ಡೇಟಾ ಲಭ್ಯವಿಲ್ಲ.",
    tabs: {
      current_advisory: "ಪ್ರಸ್ತುತ ಸಲಹೆ",
      irrigation: "ನೀರಾವರಿ",
      fertilizer_soil: "ಗೊಬ್ಬರ",
      pest_control: "ಕೀಟ ನಿಯಂತ್ರಣ",
      harvest_market: "ಕೊಯ್ಲು",
      disease_management: "ರೋಗ ನಿರ್ವಹಣೆ",
      weather_advisory: "ಹವಾಮಾನ ಸಲಹೆ",
      crop_growth: "ಬೆಳೆಯ ಬೆಳವಣಿಗೆ",
    },
    todaysAdvisory: "ಇಂದಿನ ಸಲಹೆ",
    weather: "ಹವಾಮಾನ",
    diseasePrevention: "ರೋಗ ತಡೆಗಟ್ಟುವಿಕೆ",
    general: "ಸಾಮಾನ್ಯ",
    aiRecommendation: "AI Recommendation (Kannada)",
    disclaimer: "ಹಕ್ಕು ನಿರಾಕರಣೆ: AI ಶಿಫಾರಸುಗಳು ಮಾರ್ಗದರ್ಶನಕ್ಕಾಗಿ ಮಾತ್ರ. ಕೀಟನಾಶಕಗಳ ಬಳಕೆಗಾಗಿ, ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ ಮತ್ತು AI-ಉತ್ಪಾದಿತ ಡೋಸೇಜ್‌ಗಳನ್ನು ಅವಲಂಬಿಸಬೇಡಿ.",
    errorUnavailable: "ಸಲಹೆ ತಾತ್ಕಾಲಿಕವಾಗಿ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ನಂತರ ಪ್ರಯತ್ನಿಸಿ.",
    loading: "ಸಲಹೆ ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
    infoUnavailable: "ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ.",
    askAstraTitle: "ASTRA ನಿರ್ದಿಷ್ಟ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ",
    askAstraPlaceholder: "ಉದಾ., ನನ್ನ ಮಣ್ಣಿಗೆ ಯಾವ ಗೊಬ್ಬರ ಉತ್ತಮ?",
  }
}

export default function AdvisoryPage() {
  const { token } = useAuthStore()
  const [advisory, setAdvisory] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [language, setLanguage] = useState<"English" | "Kannada">("English")
  const [activeTab, setActiveTab] = useState('current_advisory')
  const [customQuestion, setCustomQuestion] = useState("")
  const [askAstraLoading, setAskAstraLoading] = useState(false)
  
  // Context state
  const [weatherData, setWeatherData] = useState<any>(null)
  const [marketData, setMarketData] = useState<any>(null)
  const [profileData, setProfileData] = useState<any>(null)
  const [diseaseContext, setDiseaseContext] = useState<string | null>(null)

  const t = translations[language];

  const TABS = [
    { id: 'current_advisory', label: t.tabs.current_advisory },
    { id: 'irrigation', label: t.tabs.irrigation },
    { id: 'fertilizer_soil', label: t.tabs.fertilizer_soil },
    { id: 'pest_control', label: t.tabs.pest_control },
    { id: 'harvest_market', label: t.tabs.harvest_market },
    { id: 'disease_management', label: t.tabs.disease_management },
    { id: 'weather_advisory', label: t.tabs.weather_advisory },
    { id: 'crop_growth', label: t.tabs.crop_growth },
  ];

  const fetchContextAndAdvisory = async (question?: string) => {
    if (!token) return
    if (!question) setIsLoading(true)
    else setAskAstraLoading(true)
    
    setError("")

    try {
      // 1. Fetch context data safely
      let prof = profileData;
      if (!prof) {
        try {
          prof = await fetchApi("/api/profile/me");
          setProfileData(prof);
        } catch (e) {
          console.error("Profile fetch error:", e);
        }
      }

      let weath = weatherData;
      if (!weath && prof?.location) {
        try {
          weath = await fetchApi(`/api/weather/current?location=${encodeURIComponent(prof.location)}`);
          setWeatherData(weath);
        } catch (e) {
          console.error("Weather fetch error:", e);
        }
      }

      // In a real flow, disease context would be passed or fetched from history. 
      // We will leave it optional as it's passed during E2E testing from detection to here.

      // 2. Fetch comprehensive advisory
      const reqBody = {
        language,
        weather_data: weath,
        custom_question: question || null,
        disease_context: diseaseContext || null
      };

      const data = await fetchApi("/api/advisory/comprehensive", {
        method: "POST",
        body: JSON.stringify(reqBody)
      })
      
      if (question) {
        setAdvisory((prev: any) => ({ ...prev, ask_astra_response: data.ask_astra_response }))
      } else {
        setAdvisory(data)
      }
      
    } catch (err: any) {
      setError(err.message || t.errorUnavailable)
    } finally {
      setIsLoading(false)
      setAskAstraLoading(false)
    }
  }

  useEffect(() => {
    fetchContextAndAdvisory()
  }, [token, language])

  const handleAskAstra = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customQuestion.trim()) return
    fetchContextAndAdvisory(customQuestion)
  }

  const today = new Date().toLocaleDateString("en-GB", {
    day: 'numeric', month: 'short', year: 'numeric'
  });

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6 p-4">
        
        {/* Compact Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">{t.header}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {t.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select 
              value={language}
              onChange={(e) => setLanguage(e.target.value as "English" | "Kannada")}
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm bg-white"
            >
              <option value="English">English</option>
              <option value="Kannada">Kannada</option>
            </select>
            {/* Selectors from profile */}
            <select disabled className="border border-gray-300 rounded-md px-3 py-1.5 text-sm bg-white text-black opacity-100 cursor-default">
              <option>{profileData?.crop_type || t.unavailable}</option>
            </select>
            <select disabled className="border border-gray-300 rounded-md px-3 py-1.5 text-sm bg-white text-black opacity-100 cursor-default">
              <option>{profileData?.location || t.unavailable}</option>
            </select>
            <Button onClick={() => fetchContextAndAdvisory()} variant="outline" size="sm" className="ml-2">Refresh Advisory</Button>
          </div>
        </div>

        {/* Horizontal Tab Bar */}
        <div className="border-b border-gray-200">
          <div className="flex overflow-x-auto hide-scrollbar">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`whitespace-nowrap py-3 px-4 text-sm font-medium transition-colors ${
                  activeTab === tab.id 
                    ? 'border-b-2 border-green-600 text-green-700 bg-white' 
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="mt-4">
          {isLoading ? (
            <div className="space-y-4">
              <Card className="border border-gray-200 shadow-sm rounded-xl animate-pulse">
                <CardHeader className="pb-2">
                  <div className="h-6 bg-gray-200 rounded w-1/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/6 mt-2"></div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-5/6"></div>
                  <div className="h-4 bg-gray-200 rounded w-4/6"></div>
                </CardContent>
              </Card>
            </div>
          ) : error ? (
            <Card className="border border-red-200 bg-red-50 shadow-sm rounded-xl">
              <CardContent className="p-6 text-red-800 text-sm flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                {error}
              </CardContent>
            </Card>
          ) : advisory ? (
            <div className="space-y-6">
              
              <div className="flex flex-wrap gap-3 mb-2 text-xs font-medium text-gray-600">
                <span className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded">Profile ✓</span>
                <span className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded">Weather {advisory.weather_context ? '✓' : 'Not available'}</span>
                <span className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded">Market {advisory.market_context ? '✓' : 'Not available'}</span>
                <span className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded">Disease {advisory.disease_context ? '✓' : 'Not available'}</span>
              </div>
              
              {activeTab === 'current_advisory' ? (
                <>
                  <Card className="border border-gray-200 shadow-sm rounded-xl bg-white overflow-hidden">
                    <div className="p-6">
                      <h2 className="text-xl font-bold text-gray-900">{advisory.advisory?.title || t.todaysAdvisory}</h2>
                      <p className="text-sm text-gray-500 mt-1 mb-6">{today}</p>
                      
                      <div className="space-y-4">
                        {(advisory.advisory?.recommendations || []).map((rec: string, idx: number) => (
                          <div key={idx} className="flex gap-3 items-start">
                            <CheckCircle2 className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                            <div className="text-gray-700">{rec}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Card>

                  <Card className="border border-green-200 bg-green-50/50 shadow-sm rounded-xl overflow-hidden">
                    <div className="p-6">
                      <h2 className="text-lg font-bold text-green-800 flex items-center gap-2 mb-3">
                        <Leaf className="h-5 w-5" />
                        {t.aiRecommendation}
                      </h2>
                      <p className="text-gray-800 text-sm leading-relaxed">
                        {advisory.advisory?.summary}
                      </p>
                    </div>
                  </Card>
                </>
              ) : (
                <Card className="border border-gray-200 shadow-sm rounded-xl bg-white">
                  <CardHeader className="border-b border-gray-100 p-5">
                    <CardTitle className="text-lg">{TABS.find(t => t.id === activeTab)?.label}</CardTitle>
                  </CardHeader>
                  <CardContent className="p-5">
                    <p className="text-sm leading-relaxed whitespace-pre-line text-gray-700">
                      {advisory.advisory?.[activeTab] || t.infoUnavailable}
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Disclaimer */}
              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl flex gap-3 text-sm">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                <p>{advisory.disclaimer || t.disclaimer}</p>
              </div>

            </div>
          ) : null}
        </div>

      </div>
    </DashboardLayout>
  )
}
