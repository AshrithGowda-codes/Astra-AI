"use client"

import React, { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { useAuthStore } from "@/store/auth"
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { FileText, CheckCircle, ExternalLink, AlertTriangle, FileCheck, Search, Info, MapPin, Settings2 } from "lucide-react"
import { fetchApi } from "@/lib/api"
import { Input } from "@/components/ui/Input"

export default function SchemesPage() {
  const { token, user } = useAuthStore()
  const [data, setData] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")
  const [activeTab, setActiveTab] = useState("eligible")
  const [isChecking, setIsChecking] = useState(false)

  // Language state
  const [language, setLanguage] = useState<'en' | 'kn'>('en')

  // Search state
  const [searchQuery, setSearchQuery] = useState("")

  useEffect(() => {
    fetchProfile()
    fetchSchemes()
  }, [token])

  const fetchProfile = async () => {
    try {
      const pData = await fetchApi("/api/profile/me")
      setProfile(pData)
      if (pData?.preferred_language === 'Kannada') {
        setLanguage('kn')
      }
    } catch (e: any) {
      console.error(e)
    }
  }

  const fetchSchemes = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const json = await fetchApi("/api/schemes")
      setData(json)
    } catch (err: any) {
      if (err.message === "Failed to fetch" || err.message.includes("network")) {
        setError("Unable to load government schemes. Please check the connection and try again.")
      } else {
        setError(err.message || "Unable to load government schemes. Please try again.")
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleCheckEligibility = async () => {
    setIsChecking(true)
    await fetchSchemes()
    setIsChecking(false)
  }

  const [selectedScheme, setSelectedScheme] = useState<any>(null)

  const t = {
    title: language === 'kn' ? 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಸಹಾಯಕ' : 'Government Scheme Assistant',
    subtitle: language === 'kn' ? 'ನಿಮ್ಮ ಜಮೀನಿಗೆ ಸಂಬಂಧಿಸಿದ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ ಮತ್ತು ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ಬಗ್ಗೆ ಮಾರ್ಗದರ್ಶನ ಪಡೆಯಿರಿ.' : 'Find government schemes relevant to your farm and get guidance on how to apply.',
    farmerProfile: language === 'kn' ? 'ರೈತರ ಪ್ರೊಫೈಲ್' : 'FARMER PROFILE',
    name: language === 'kn' ? 'ಹೆಸರು' : 'Name',
    location: language === 'kn' ? 'ಸ್ಥಳ' : 'Location',
    land: language === 'kn' ? 'ಭೂಮಿ' : 'Land Holding',
    crop: language === 'kn' ? 'ಮುಖ್ಯ ಬೆಳೆ' : 'Primary Crop',
    category: language === 'kn' ? 'ವರ್ಗ' : 'Category',
    notProvided: language === 'kn' ? 'ಒದಗಿಸಿಲ್ಲ' : 'Not provided',
    checkEligibility: language === 'kn' ? 'ಅರ್ಹತೆಯನ್ನು ಪರಿಶೀಲಿಸಿ' : 'Check Eligibility',
    yourEligibility: language === 'kn' ? 'ನಿಮ್ಮ ಅರ್ಹತೆ' : 'Your Eligibility',
    allSchemes: language === 'kn' ? 'ಎಲ್ಲಾ ಯೋಜನೆಗಳು' : 'All Schemes',
    potentiallyRelevant: language === 'kn' ? 'ಸಂಭಾವ್ಯವಾಗಿ ಪ್ರಸ್ತುತ' : 'Potentially Relevant',
    viewDetails: language === 'kn' ? 'ವಿವರಗಳನ್ನು ವೀಕ್ಷಿಸಿ' : 'View Details',
    searchSchemes: language === 'kn' ? 'ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ...' : 'Search schemes...',
    noSchemes: language === 'kn' ? 'ಯಾವುದೇ ಸಂಭಾವ್ಯ ಯೋಜನೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ.' : 'No potentially relevant schemes were found based on the information currently available in your profile.',
    noProfile: language === 'kn' ? 'ಯೋಜನೆಗಳನ್ನು ನೋಡಲು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಪೂರ್ಣಗೊಳಿಸಿ.' : 'Complete your farmer profile to see potentially relevant schemes.',
    whyRelevant: language === 'kn' ? 'ಏಕೆ ಪ್ರಸ್ತುತ' : 'Why relevant',
    eligibility: language === 'kn' ? 'ಅರ್ಹತೆ' : 'Eligibility',
    benefits: language === 'kn' ? 'ಪ್ರಯೋಜನಗಳು' : 'Benefits',
    howToApply: language === 'kn' ? 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವುದು ಹೇಗೆ' : 'How to Apply',
    documents: language === 'kn' ? 'ದಾಖಲೆಗಳು' : 'Documents',
    officialPortal: language === 'kn' ? 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ' : 'Open Official Portal',
    lastVerified: language === 'kn' ? 'ಕೊನೆಯದಾಗಿ ಪರಿಶೀಲಿಸಲಾಗಿದೆ' : 'Last verified',
    disclaimer: language === 'kn' ? 'ಪ್ರಮುಖ: ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಆಧರಿಸಿ ASTRA ಸಂಭಾವ್ಯ ಯೋಜನೆಗಳನ್ನು ತೋರಿಸುತ್ತದೆ. ಇದು ಅಧಿಕೃತ ಅರ್ಹತೆಯನ್ನು ಖಾತರಿಪಡಿಸುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.' : 'Important: ASTRA shows schemes that may be relevant based on your profile. It does not guarantee eligibility, benefit amount, application approval or availability. Always verify current eligibility, deadlines, benefits and documents on the official government portal.'
  }

  const renderSchemeModal = () => {
    if (!selectedScheme) return null
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSelectedScheme(null)}>
        <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
          <div className="p-6 border-b sticky top-0 bg-white z-10 flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{selectedScheme.name}</h2>
              <p className="text-muted-foreground mt-1">{selectedScheme.short_description || selectedScheme.description}</p>
            </div>
            <button onClick={() => setSelectedScheme(null)} className="text-gray-400 hover:text-gray-700 bg-gray-100 p-2 rounded-full">✕</button>
          </div>
          
          <div className="p-6 space-y-6">
            {selectedScheme.match_reason && (
              <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                <h4 className="font-semibold text-green-900 mb-1 flex items-center gap-2"><CheckCircle className="h-4 w-4" /> {t.whyRelevant}</h4>
                <p className="text-green-800 text-sm">{selectedScheme.match_reason}</p>
              </div>
            )}
            
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-gray-900">{t.eligibility}</h4>
                <p className="text-gray-700 mt-1 whitespace-pre-wrap text-sm">{selectedScheme.eligibility}</p>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-900">{t.benefits}</h4>
                <p className="text-gray-700 mt-1 whitespace-pre-wrap text-sm">{selectedScheme.benefits}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm bg-gray-50 p-4 rounded-lg border">
                <div>
                  <span className="font-semibold text-gray-900 block">Applicable Crops</span>
                  <span className="text-gray-700">{selectedScheme.applicable_crops}</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-900 block">Applicable State</span>
                  <span className="text-gray-700">{selectedScheme.applicable_states}</span>
                </div>
              </div>

              {selectedScheme.application_process && (
                <div>
                  <h4 className="font-semibold text-gray-900">{t.howToApply}</h4>
                  <p className="text-gray-700 mt-1 whitespace-pre-wrap text-sm">{selectedScheme.application_process}</p>
                </div>
              )}
              
              {selectedScheme.documents && (
                <div>
                  <h4 className="font-semibold text-gray-900">{t.documents}</h4>
                  <p className="text-gray-700 mt-1 whitespace-pre-wrap text-sm">{selectedScheme.documents}</p>
                </div>
              )}
            </div>
          </div>
          
          <div className="p-6 border-t bg-gray-50 sticky bottom-0 flex flex-col sm:flex-row justify-between items-center gap-4 rounded-b-xl">
            <div className="text-xs text-gray-500">
              <p>Official Source: {selectedScheme.source_name}</p>
              <p>{t.lastVerified}: {selectedScheme.last_verified}</p>
            </div>
            <a href={selectedScheme.official_portal} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
              <Button className="w-full sm:w-auto gap-2 bg-[#116B3A] hover:bg-[#2E8B57] text-white">
                {t.officialPortal} <ExternalLink className="h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      </div>
    )
  }

  const renderSchemeCard = (scheme: any, isEligible: boolean) => (
    <Card key={scheme.id} className="overflow-hidden hover:shadow-md transition-shadow border-gray-200">
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <div className="h-10 w-10 shrink-0 bg-[#EAF7EF] rounded-full flex items-center justify-center text-[#116B3A]">
            <FileText className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-gray-900 text-lg leading-tight mb-1">{scheme.name}</h3>
            <p className="text-sm text-gray-600 line-clamp-2 mb-3">{scheme.short_description || scheme.description}</p>
            
            <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
              {isEligible ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold bg-[#EAF7EF] text-[#116B3A] px-2.5 py-1 rounded-md border border-green-200">
                  <CheckCircle className="h-3.5 w-3.5" /> + {t.potentiallyRelevant}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium bg-gray-100 text-gray-600 px-2.5 py-1 rounded-md">
                  <Info className="h-3.5 w-3.5" /> {scheme.categories?.split(",")[0]}
                </span>
              )}
              
              <Button variant="outline" size="sm" onClick={() => setSelectedScheme(scheme)} className="text-xs font-medium bg-white border-gray-300 hover:bg-gray-50">
                {t.viewDetails}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )

  const getFilteredSchemes = () => {
    if (!data) return []
    let list = activeTab === 'eligible' ? data.eligible_schemes : data.all_schemes
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      list = list.filter((s: any) => 
        s.name.toLowerCase().includes(q) || 
        s.categories?.toLowerCase().includes(q) ||
        (s.short_description && s.short_description.toLowerCase().includes(q))
      )
    }
    
    return list
  }

  const filteredSchemes = getFilteredSchemes()

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6">
        
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">{t.title}</h1>
          <p className="text-gray-500 mt-1">{t.subtitle}</p>
        </div>

        <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3 rounded-lg flex gap-3 text-sm shadow-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" />
          <p className="font-medium">{t.disclaimer}</p>
        </div>

        {error ? (
          <div className="p-4 bg-red-50 text-red-900 border border-red-200 rounded-lg">
            {error}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* LEFT COLUMN: Farmer Profile */}
            <div className="lg:col-span-4 sticky top-6">
              <Card className="border-gray-200 shadow-sm overflow-hidden">
                <div className="bg-gray-50 border-b border-gray-200 px-4 py-3">
                  <h3 className="font-bold text-gray-800 text-sm uppercase tracking-wider">{t.farmerProfile}</h3>
                </div>
                <CardContent className="p-0">
                  <div className="divide-y divide-gray-100">
                    <div className="p-4 flex flex-col gap-1">
                      <span className="text-xs text-gray-500 font-medium uppercase">{t.name}</span>
                      <span className="text-sm font-semibold text-gray-900">{profile?.full_name || user?.full_name || t.notProvided}</span>
                    </div>
                    <div className="p-4 flex flex-col gap-1">
                      <span className="text-xs text-gray-500 font-medium uppercase">{t.location}</span>
                      <span className="text-sm font-semibold text-gray-900 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-gray-400" />
                        {profile?.location || t.notProvided}
                      </span>
                    </div>
                    <div className="p-4 flex flex-col gap-1">
                      <span className="text-xs text-gray-500 font-medium uppercase">{t.land}</span>
                      <span className="text-sm font-semibold text-gray-900">{profile?.farm_size_acres ? `${profile.farm_size_acres} Acres` : t.notProvided}</span>
                    </div>
                    <div className="p-4 flex flex-col gap-1">
                      <span className="text-xs text-gray-500 font-medium uppercase">{t.crop}</span>
                      <span className="text-sm font-semibold text-gray-900">{profile?.crop_type ? profile.crop_type : t.notProvided}</span>
                    </div>
                    <div className="p-4 flex flex-col gap-1">
                      <span className="text-xs text-gray-500 font-medium uppercase">{t.category}</span>
                      <span className="text-sm font-semibold text-gray-900">{t.notProvided}</span>
                    </div>
                  </div>
                </CardContent>
                <div className="p-4 bg-gray-50 border-t border-gray-200">
                  <Button 
                    onClick={handleCheckEligibility} 
                    disabled={isChecking || isLoading}
                    className="w-full bg-[#116B3A] hover:bg-[#2E8B57] text-white"
                  >
                    {isChecking ? "Checking..." : t.checkEligibility}
                  </Button>
                </div>
              </Card>
            </div>

            {/* RIGHT COLUMN: Schemes */}
            <div className="lg:col-span-8 space-y-4">
              <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-1 flex flex-col sm:flex-row gap-2 justify-between items-center">
                <div className="flex gap-1 w-full sm:w-auto">
                  <button 
                    className={`flex-1 sm:flex-none px-4 py-2 text-sm font-semibold rounded-md transition-colors ${activeTab === 'eligible' ? 'bg-[#EAF7EF] text-[#116B3A]' : 'text-gray-600 hover:bg-gray-100'}`}
                    onClick={() => setActiveTab('eligible')}
                  >
                    {t.yourEligibility} {data && `(${data.eligible_schemes.length})`}
                  </button>
                  <button 
                    className={`flex-1 sm:flex-none px-4 py-2 text-sm font-semibold rounded-md transition-colors ${activeTab === 'all' ? 'bg-[#EAF7EF] text-[#116B3A]' : 'text-gray-600 hover:bg-gray-100'}`}
                    onClick={() => setActiveTab('all')}
                  >
                    {t.allSchemes} {data && `(${data.all_schemes.length})`}
                  </button>
                </div>
                
                {activeTab === 'all' && (
                  <div className="relative w-full sm:w-64 px-1 sm:px-0 mt-2 sm:mt-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input 
                      placeholder={t.searchSchemes} 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 h-9 w-full bg-gray-50 border-gray-200 text-sm"
                    />
                  </div>
                )}
              </div>

              {activeTab === 'all' && (
                <div className="flex flex-wrap gap-2 px-1">
                  {['All', 'Income Support', 'Crop Insurance', 'Credit', 'Irrigation', 'Farm Mechanization', 'Soil Health', 'Solar Energy', 'Infrastructure', 'Arecanut', 'Karnataka State Schemes'].map(cat => (
                    <button 
                      key={cat}
                      onClick={() => setSearchQuery(cat === 'All' ? '' : cat)}
                      className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                        (searchQuery === cat || (cat === 'All' && !searchQuery))
                          ? 'bg-[#116B3A] text-white border-[#116B3A]' 
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-4">
                {isLoading ? (
                  <div className="h-40 flex items-center justify-center bg-white border border-gray-200 rounded-lg">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#116B3A]"></div>
                  </div>
                ) : filteredSchemes.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4">
                    {filteredSchemes.map((s: any) => renderSchemeCard(s, activeTab === 'eligible' || (data.eligible_schemes.some((es: any) => es.id === s.id))))}
                  </div>
                ) : (
                  <div className="text-center p-12 bg-white rounded-lg border border-gray-200 shadow-sm">
                    <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No Schemes Found</h3>
                    <p className="text-gray-500 max-w-md mx-auto">{!profile ? t.noProfile : activeTab === 'eligible' ? t.noSchemes : "No schemes match your search criteria."}</p>
                  </div>
                )}
              </div>
            </div>
            
          </div>
        )}
      </div>
      
      {renderSchemeModal()}
      
    </DashboardLayout>
  )
}
