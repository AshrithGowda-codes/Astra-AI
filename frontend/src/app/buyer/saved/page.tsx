"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { useAuthStore } from "@/store/auth"
import { Card, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { 
  MapPin, Star, User, ChevronRight, X, Phone, 
  Trash2, Sprout, Search, Activity, ExternalLink 
} from "lucide-react"
import { fetchApi } from "@/lib/api"

export default function SavedFarmersPage() {
  const { token } = useAuthStore()
  const router = useRouter()
  const [savedFarmers, setSavedFarmers] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedFarmer, setSelectedFarmer] = useState<any>(null)
  const [search, setSearch] = useState("")

  const loadSavedFarmers = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const data = await fetchApi("/api/marketplace/saved-farmers")
      setSavedFarmers(Array.isArray(data) ? data : [])
    } catch (e) {
      console.error("Failed to load saved farmers:", e)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadSavedFarmers()
  }, [token])

  const handleUnsave = async (farmerId: number, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await fetchApi(`/api/marketplace/saved-farmers/${farmerId}`, { method: "DELETE" })
      setSavedFarmers(prev => prev.filter(f => f.farmer_id !== farmerId))
      if (selectedFarmer?.farmer_id === farmerId) {
        setSelectedFarmer(null)
      }
    } catch (err: any) {
      alert("Failed to unsave farmer: " + (err.message || "Unknown error"))
    }
  }

  const filteredFarmers = savedFarmers.filter(f => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return (
      (f.farmer_name || "").toLowerCase().includes(q) ||
      (f.location || "").toLowerCase().includes(q) ||
      (f.primary_crop || "").toLowerCase().includes(q)
    )
  })

  return (
    <DashboardLayout allowedRoles={["buyer", "admin"]}>
      <div className="space-y-6 pb-12 max-w-5xl mx-auto">
        {/* HEADER */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#022c22]">Saved Farmers</h1>
            <p className="text-sm text-gray-500 mt-1">
              Your bookmarked agricultural producers for recurring and reliable supply partnerships.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="bg-[#EAF7EF] text-[#116B3A] px-4 py-2 rounded-lg border border-[#116B3A]/20 flex items-center gap-2">
              <Star className="h-4 w-4 fill-current text-yellow-500" />
              <span className="text-sm font-semibold">{savedFarmers.length} Saved</span>
            </div>
          </div>
        </div>

        {/* SEARCH BAR */}
        {savedFarmers.length > 0 && (
          <div className="bg-white p-3 rounded-xl border border-gray-100 shadow-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Search saved farmers by name, location, or crop..." 
                className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#116B3A]"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* SAVED FARMERS GRID */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 text-gray-500">
            <Activity className="h-8 w-8 text-[#116B3A] animate-spin mb-3" />
            <p className="text-sm">Loading your bookmarked farmers...</p>
          </div>
        ) : filteredFarmers.length === 0 ? (
          <Card className="border-dashed bg-white text-center p-16 shadow-sm">
            <Star className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-800 mb-1">
              {savedFarmers.length === 0 ? "No Saved Farmers Yet" : "No Matching Farmers"}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
              {savedFarmers.length === 0 
                ? "Browse crop listings in the marketplace and click the heart icon on any card to save farmers for quick access."
                : "No saved farmer matches your search term."}
            </p>
            {savedFarmers.length === 0 && (
              <Link href="/buyer/browse">
                <Button className="bg-[#116B3A] hover:bg-[#0f5c32] text-white text-xs">
                  Browse Marketplace Listings
                </Button>
              </Link>
            )}
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredFarmers.map(farmer => (
              <Card 
                key={farmer.id} 
                onClick={() => setSelectedFarmer(farmer)}
                className="border border-gray-100 shadow-sm hover:shadow-md transition-shadow bg-white flex flex-col cursor-pointer group"
              >
                <CardContent className="p-5 flex-1 flex flex-col">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 bg-[#EAF7EF] rounded-full flex items-center justify-center text-[#116B3A] border border-[#116B3A]/20">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-gray-900 group-hover:text-[#116B3A] transition-colors">
                          {farmer.farmer_name}
                        </h3>
                        <div className="flex items-center gap-1 text-[11px] text-yellow-600 mt-0.5">
                          <Star className="h-3 w-3 fill-current text-yellow-500" />
                          <span className="font-semibold">{farmer.rating}</span>
                          <span className="text-gray-400">• Verified</span>
                        </div>
                      </div>
                    </div>
                    
                    <button 
                      onClick={(e) => handleUnsave(farmer.farmer_id, e)}
                      className="text-gray-400 hover:text-red-500 p-1.5 rounded-full hover:bg-red-50 transition-colors"
                      title="Remove from saved farmers"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-1.5 mt-2 mb-4 flex-1 text-xs">
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                      <span className="truncate">{farmer.location}</span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <Sprout className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>Specialization: <strong className="text-gray-800">{farmer.primary_crop}</strong></span>
                    </div>
                    <div className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded border border-gray-100 mt-2">
                      Active Listings: <strong className="text-[#116B3A]">{farmer.active_listings_count} available</strong>
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1 text-xs h-8 border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center justify-between"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedFarmer(farmer)
                      }}
                    >
                      Farmer Info <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                    <Button 
                      className="flex-1 text-xs h-8 bg-[#116B3A] hover:bg-[#0f5c32] text-white flex items-center justify-center gap-1"
                      onClick={(e) => {
                        e.stopPropagation()
                        router.push(`/buyer/browse?location=${encodeURIComponent(farmer.location)}`)
                      }}
                    >
                      View Crops <ExternalLink className="h-3 w-3" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* FARMER DETAIL MODAL */}
      {selectedFarmer && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="bg-[#EAF7EF] p-5 relative">
              <button 
                onClick={() => setSelectedFarmer(null)}
                className="absolute top-4 right-4 h-7 w-7 rounded-full bg-white/70 hover:bg-white flex items-center justify-center text-[#116B3A] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
              
              <div className="flex items-center gap-3.5">
                <div className="h-14 w-14 bg-white rounded-full shadow-sm flex items-center justify-center text-[#116B3A] border-2 border-[#116B3A]/20">
                  <User className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#022c22]">{selectedFarmer.farmer_name}</h2>
                  <div className="flex items-center gap-2.5 mt-0.5">
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <MapPin className="h-3 w-3" /> {selectedFarmer.location}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-yellow-700 bg-yellow-100/70 px-1.5 py-0.2 rounded">
                      <Star className="h-3 w-3 fill-current text-yellow-500" /> {selectedFarmer.rating}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-0.5">Primary Produce</span>
                  <p className="font-semibold text-gray-900">{selectedFarmer.primary_crop}</p>
                </div>
                <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-0.5">Active Offerings</span>
                  <p className="font-semibold text-gray-900">{selectedFarmer.active_listings_count} Listings</p>
                </div>
                <div className="bg-gray-50 p-2.5 rounded-lg border border-gray-100 col-span-2">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block mb-0.5">Verified Contact</span>
                  <p className="font-semibold text-gray-900 flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#116B3A]" />
                    {selectedFarmer.mobile_number || "Direct contact disclosed upon enquiry acceptance"}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-2 flex gap-2">
                <Button 
                  onClick={() => {
                    const loc = selectedFarmer.location
                    setSelectedFarmer(null)
                    router.push(`/buyer/browse?location=${encodeURIComponent(loc)}`)
                  }}
                  className="flex-1 bg-[#116B3A] hover:bg-[#0f5c32] text-white text-xs h-10 font-semibold"
                >
                  View Farmer's Active Listings
                </Button>
                <Button 
                  onClick={(e) => handleUnsave(selectedFarmer.farmer_id, e)}
                  variant="outline"
                  className="border-red-200 text-red-600 hover:bg-red-50 text-xs h-10 px-3"
                >
                  Unsave
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}