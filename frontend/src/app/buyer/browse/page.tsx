"use client"

import React, { useState, useEffect, useMemo, Suspense } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { useAuthStore } from "@/store/auth"
import { Card, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Label } from "@/components/ui/Label"
import { 
  Search, MapPin, Heart, Activity, X, Filter, RotateCcw, 
  CheckCircle2, AlertCircle, Phone, ArrowUpDown, ChevronDown, Check
} from "lucide-react"
import { getMarketplaceImageUrl } from "@/lib/utils"
import { fetchApi } from "@/lib/api"

function BrowseCropsContent() {
  const { token, user } = useAuthStore()
  const searchParams = useSearchParams()
  const initialLocation = searchParams.get("location") || ""

  const [listings, setListings] = useState<any[]>([])
  const [savedFarmerIds, setSavedFarmerIds] = useState<Set<number>>(new Set())
  const [savingFarmerId, setSavingFarmerId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)

  // Filters State
  const [search, setSearch] = useState("")
  const [selectedCrop, setSelectedCrop] = useState<string>("All")
  const [selectedVariety, setSelectedVariety] = useState<string>("All")
  const [selectedLocation, setSelectedLocation] = useState<string>(initialLocation)
  const [selectedDelivery, setSelectedDelivery] = useState<string>("All")
  const [maxPrice, setMaxPrice] = useState<string>("")
  const [sortBy, setSortBy] = useState<string>("newest")

  // Enquiry Modal State
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false)
  const [selectedListing, setSelectedListing] = useState<any>(null)
  const [enqMessage, setEnqMessage] = useState("")
  const [enqQuantity, setEnqQuantity] = useState("")
  const [enqPrice, setEnqPrice] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submissionFeedback, setSubmissionFeedback] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  // Listing Detail Modal State
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [detailListing, setDetailListing] = useState<any>(null)

  // Buyer Profile
  const [buyerProfile, setBuyerProfile] = useState<any>(null)

  const loadData = async () => {
    if (!token) return
    setIsLoading(true)
    setApiError(null)

    try {
      const [listingsData, savedData, profileData] = await Promise.allSettled([
        fetchApi("/api/marketplace/listings"),
        fetchApi("/api/marketplace/saved-farmers"),
        fetchApi("/api/profile/buyer/me")
      ])

      if (listingsData.status === 'fulfilled') {
        setListings(listingsData.value || [])
      } else {
        setApiError("Failed to load crop listings. Please retry.")
      }

      if (savedData.status === 'fulfilled' && Array.isArray(savedData.value)) {
        setSavedFarmerIds(new Set(savedData.value.map((sf: any) => sf.farmer_id)))
      }

      if (profileData.status === 'fulfilled') {
        setBuyerProfile(profileData.value)
      }
    } catch (err: any) {
      setApiError("Connection error while loading marketplace.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [token])

  // Extract filter options dynamically from listings
  const cropOptions = useMemo(() => {
    const set = new Set<string>()
    listings.forEach(l => {
      if (l.crop_type) {
        const baseCrop = l.crop_type.split("(")[0].trim()
        set.add(baseCrop)
      }
    })
    return ["All", ...Array.from(set)]
  }, [listings])

  const varietyOptions = useMemo(() => {
    const set = new Set<string>()
    listings.forEach(l => {
      if (l.variety && l.variety !== "Common") set.add(l.variety)
    })
    return ["All", "Common", ...Array.from(set)]
  }, [listings])

  const locationOptions = useMemo(() => {
    const set = new Set<string>()
    listings.forEach(l => {
      if (l.location) set.add(l.location.trim())
    })
    return ["All", ...Array.from(set).sort()]
  }, [listings])

  // Clear all filters
  const handleClearFilters = () => {
    setSearch("")
    setSelectedCrop("All")
    setSelectedVariety("All")
    setSelectedLocation("All")
    setSelectedDelivery("All")
    setMaxPrice("")
    setSortBy("newest")
  }

  // Filter & sort listings
  const filteredListings = useMemo(() => {
    return listings
      .filter(l => {
        // Text Search
        const q = search.toLowerCase().trim()
        if (q) {
          const matchCrop = (l.crop_type || "").toLowerCase().includes(q)
          const matchVariety = (l.variety || "").toLowerCase().includes(q)
          const matchLocation = (l.location || "").toLowerCase().includes(q)
          const matchFarmer = (l.farmer_name || "").toLowerCase().includes(q)
          if (!matchCrop && !matchVariety && !matchLocation && !matchFarmer) return false
        }

        // Crop Category Filter
        if (selectedCrop !== "All") {
          if (!l.crop_type.toLowerCase().includes(selectedCrop.toLowerCase())) return false
        }

        // Variety Filter
        if (selectedVariety !== "All") {
          if ((l.variety || "").toLowerCase() !== selectedVariety.toLowerCase()) return false
        }

        // Location Filter
        if (selectedLocation !== "All" && selectedLocation !== "") {
          if ((l.location || "").toLowerCase() !== selectedLocation.toLowerCase()) return false
        }

        // Delivery Charge Payer Filter
        if (selectedDelivery !== "All") {
          if ((l.delivery_charge_payer || "").toUpperCase() !== selectedDelivery.toUpperCase()) return false
        }

        // Max Price Filter
        if (maxPrice && !isNaN(Number(maxPrice))) {
          if (l.asking_price > Number(maxPrice)) return false
        }

        return true
      })
      .sort((a, b) => {
        if (sortBy === "price_asc") return a.asking_price - b.asking_price
        if (sortBy === "price_desc") return b.asking_price - a.asking_price
        if (sortBy === "qty_desc") return b.quantity - a.quantity
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      })
  }, [listings, search, selectedCrop, selectedVariety, selectedLocation, selectedDelivery, maxPrice, sortBy])

  // Save / Unsave Farmer Action
  const toggleSaveFarmer = async (farmerId: number, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!farmerId || savingFarmerId === farmerId) return

    setSavingFarmerId(farmerId)
    const isCurrentlySaved = savedFarmerIds.has(farmerId)

    try {
      if (isCurrentlySaved) {
        await fetchApi(`/api/marketplace/saved-farmers/${farmerId}`, { method: "DELETE" })
        setSavedFarmerIds(prev => {
          const next = new Set(prev)
          next.delete(farmerId)
          return next
        })
      } else {
        await fetchApi(`/api/marketplace/saved-farmers/${farmerId}`, { method: "POST" })
        setSavedFarmerIds(prev => new Set(prev).add(farmerId))
      }
    } catch (err: any) {
      alert("Failed to update saved farmer: " + (err.message || "Unknown error"))
    } finally {
      setSavingFarmerId(null)
    }
  }

  const openEnquiry = (listing: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    setSelectedListing(listing)
    setEnqMessage(`I am interested in procuring your ${listing.crop_type} (${listing.variety || 'Common'}) listed from ${listing.location}.`)
    setEnqQuantity(listing.quantity.toString())
    setEnqPrice(listing.asking_price.toString())
    setSubmissionFeedback(null)
    setEnquiryModalOpen(true)
  }

  const openDetails = (listing: any) => {
    setDetailListing(listing)
    setDetailModalOpen(true)
  }

  const submitEnquiry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedListing) return

    const parsedQty = parseFloat(enqQuantity)
    const parsedPrice = parseFloat(enqPrice)

    if (isNaN(parsedQty) || parsedQty <= 0) {
      setSubmissionFeedback({ type: 'error', text: 'Please enter a valid positive quantity.' })
      return
    }
    if (parsedQty > selectedListing.quantity) {
      setSubmissionFeedback({
        type: 'error',
        text: `Requested quantity (${parsedQty}) exceeds available quantity (${selectedListing.quantity} ${selectedListing.unit}).`
      })
      return
    }
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      setSubmissionFeedback({ type: 'error', text: 'Please enter a valid positive proposed price.' })
      return
    }
    if (!enqMessage.trim() || enqMessage.trim().length < 5) {
      setSubmissionFeedback({ type: 'error', text: 'Please provide a message of at least 5 characters.' })
      return
    }

    setIsSubmitting(true)
    setSubmissionFeedback(null)

    try {
      await fetchApi("/api/marketplace/enquiries", {
        method: "POST",
        body: JSON.stringify({
          listing_id: selectedListing.id,
          message: enqMessage.trim(),
          quantity: parsedQty,
          proposed_price: parsedPrice
        })
      })

      setSubmissionFeedback({
        type: 'success',
        text: 'Enquiry successfully submitted to farmer! You can track responses under My Enquiries.'
      })

      setTimeout(() => {
        setEnquiryModalOpen(false)
        setSubmissionFeedback(null)
      }, 2000)
    } catch (err: any) {
      setSubmissionFeedback({
        type: 'error',
        text: err.message || "Failed to send enquiry. Please check your inputs and try again."
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* TOP BANNER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Browse Crop Listings</h1>
          <p className="text-sm text-gray-500 mt-1">
            Explore live farm offerings directly from verified producers. Transparent pricing & quality assured.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#EAF7EF] text-[#116B3A] border border-[#116B3A]/20">
            {filteredListings.length} of {listings.length} Available
          </span>
        </div>
      </div>

      {/* SEARCH & FILTERS TOOLBAR */}
      <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input 
              placeholder="Search crop, variety, farmer name, or location..." 
              className="pl-9 border-gray-200 focus-visible:ring-[#116B3A]"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Crop Type Select */}
          <div>
            <select 
              value={selectedCrop} 
              onChange={e => setSelectedCrop(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-gray-200 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-[#116B3A]"
            >
              <option value="All">All Crops</option>
              {cropOptions.filter(c => c !== "All").map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Variety Select */}
          <div>
            <select 
              value={selectedVariety} 
              onChange={e => setSelectedVariety(e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-gray-200 bg-white text-sm focus:outline-none focus:ring-1 focus:ring-[#116B3A]"
            >
              <option value="All">All Varieties</option>
              {varietyOptions.filter(v => v !== "All").map(v => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Secondary Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-gray-100">
          {/* Location Select */}
          <div>
            <select 
              value={selectedLocation} 
              onChange={e => setSelectedLocation(e.target.value)}
              className="w-full h-9 px-3 rounded-md border border-gray-200 bg-white text-xs focus:outline-none focus:ring-1 focus:ring-[#116B3A]"
            >
              <option value="All">All Locations</option>
              {locationOptions.filter(l => l !== "All").map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          {/* Delivery Charge Payer */}
          <div>
            <select 
              value={selectedDelivery} 
              onChange={e => setSelectedDelivery(e.target.value)}
              className="w-full h-9 px-3 rounded-md border border-gray-200 bg-white text-xs focus:outline-none focus:ring-1 focus:ring-[#116B3A]"
            >
              <option value="All">Delivery: Any Payer</option>
              <option value="FARMER">Farmer Pays Delivery</option>
              <option value="BUYER">Buyer Pays Delivery</option>
            </select>
          </div>

          {/* Max Asking Price */}
          <div>
            <Input 
              type="number"
              placeholder="Max Price (₹)"
              className="h-9 text-xs border-gray-200 focus-visible:ring-[#116B3A]"
              value={maxPrice}
              onChange={e => setMaxPrice(e.target.value)}
            />
          </div>

          {/* Sort & Reset Actions */}
          <div className="flex items-center gap-2">
            <select 
              value={sortBy} 
              onChange={e => setSortBy(e.target.value)}
              className="flex-1 h-9 px-2 rounded-md border border-gray-200 bg-white text-xs focus:outline-none focus:ring-1 focus:ring-[#116B3A]"
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="qty_desc">Quantity: High to Low</option>
            </select>

            <Button 
              onClick={handleClearFilters}
              variant="outline"
              className="h-9 px-3 text-xs text-gray-600 hover:text-gray-900 border-gray-200 shrink-0 flex items-center gap-1"
              title="Clear all filters"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear
            </Button>
          </div>
        </div>
      </div>

      {/* LISTINGS GRID */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-16 text-gray-500">
          <Activity className="h-8 w-8 text-[#116B3A] animate-spin mb-3" />
          <p className="text-sm">Loading verified crop listings...</p>
        </div>
      ) : apiError ? (
        <Card className="border-red-200 bg-red-50 text-center p-8">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-red-700 font-medium mb-3">{apiError}</p>
          <Button onClick={loadData} className="bg-red-600 hover:bg-red-700 text-white text-xs">
            Retry
          </Button>
        </Card>
      ) : filteredListings.length === 0 ? (
        <Card className="border-dashed bg-white text-center p-16 shadow-sm">
          <Search className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-800 mb-1">No crop listings match your criteria</h3>
          <p className="text-xs text-gray-500 mb-4">Try clearing filters or searching for alternative crops or locations.</p>
          <Button onClick={handleClearFilters} className="bg-[#116B3A] text-white hover:bg-[#0f5c32] text-xs">
            Reset All Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredListings.map(listing => {
            const isSaved = savedFarmerIds.has(listing.farmer_id)
            return (
              <Card 
                key={listing.id} 
                onClick={() => openDetails(listing)}
                className="overflow-hidden border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col group h-full cursor-pointer bg-white"
              >
                <div className="relative h-44 w-full bg-gray-100 overflow-hidden">
                  <img 
                    src={getMarketplaceImageUrl(listing.image_url, listing.crop_type)} 
                    alt={listing.crop_type} 
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none'
                    }}
                  />
                  
                  {/* Save Farmer Heart Badge */}
                  <button 
                    onClick={(e) => toggleSaveFarmer(listing.farmer_id, e)}
                    disabled={savingFarmerId === listing.farmer_id}
                    className={`absolute top-2.5 right-2.5 h-8 w-8 rounded-full flex items-center justify-center transition-all shadow-sm ${
                      isSaved ? 'bg-white text-red-500' : 'bg-white/90 text-gray-400 hover:text-red-500 hover:bg-white'
                    }`}
                    title={isSaved ? "Saved Farmer - click to unsave" : "Save this farmer"}
                  >
                    <Heart className={`h-4 w-4 ${isSaved ? 'fill-current text-red-500' : ''}`} />
                  </button>

                  <div className="absolute bottom-2 left-2">
                    <span className="bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                      {listing.variety || "Common"}
                    </span>
                  </div>
                </div>

                <CardContent className="p-4 flex-1 flex flex-col">
                  <div className="mb-2">
                    <h3 className="font-bold text-base text-gray-900 line-clamp-1">{listing.crop_type}</h3>
                    <p className="text-xs text-[#116B3A] font-semibold flex items-center gap-1 mt-0.5">
                      Farmer: {listing.farmer_name}
                    </p>
                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                      <MapPin className="h-3 w-3 text-gray-400 shrink-0" /> {listing.location}
                    </p>
                    <div className="text-[11px] text-gray-600 bg-gray-50 p-1.5 rounded mt-2 border border-gray-100">
                      Delivery: <span className="font-semibold text-gray-800">{listing.delivery_charge_payer === 'FARMER' ? 'Paid by Farmer' : 'Paid by Buyer'}</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-3 flex justify-between items-end border-t border-gray-50">
                    <div>
                      <p className="text-[10px] text-gray-400 mb-0.5">Asking Price</p>
                      <p className="font-bold text-[#116B3A] text-base">₹{listing.asking_price.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-gray-400 mb-0.5">Available</p>
                      <p className="font-semibold text-xs text-gray-700">{listing.quantity} {listing.unit}</p>
                    </div>
                  </div>
                </CardContent>

                <div className="p-3 pt-0 flex gap-2">
                  <Button 
                    onClick={(e) => {
                      e.stopPropagation()
                      openDetails(listing)
                    }}
                    variant="outline" 
                    className="flex-1 text-xs h-9 border-gray-200 hover:bg-gray-50"
                  >
                    Details
                  </Button>
                  <Button 
                    onClick={(e) => openEnquiry(listing, e)} 
                    className="flex-1 bg-[#116B3A] hover:bg-[#0f5c32] text-white shadow-sm text-xs h-9"
                  >
                    Enquire
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* LISTING DETAILS MODAL */}
      {detailModalOpen && detailListing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="relative h-48 bg-gray-100">
              <img 
                src={getMarketplaceImageUrl(detailListing.image_url, detailListing.crop_type)} 
                alt={detailListing.crop_type}
                className="w-full h-full object-cover"
              />
              <button 
                onClick={() => setDetailModalOpen(false)}
                className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/90 hover:bg-white text-gray-600 flex items-center justify-center shadow"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{detailListing.crop_type}</h2>
                  <p className="text-xs text-gray-500">Variety: <span className="font-semibold text-gray-800">{detailListing.variety || 'Common'}</span></p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold text-[#116B3A]">₹{detailListing.asking_price.toLocaleString()}</p>
                  <p className="text-[11px] text-gray-400">per {detailListing.unit}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3 rounded-lg border border-gray-100 text-xs">
                <div>
                  <span className="text-gray-400">Farmer:</span>
                  <p className="font-semibold text-gray-900 mt-0.5">{detailListing.farmer_name}</p>
                </div>
                <div>
                  <span className="text-gray-400">Location:</span>
                  <p className="font-semibold text-gray-900 mt-0.5">{detailListing.location}</p>
                </div>
                <div>
                  <span className="text-gray-400">Available Quantity:</span>
                  <p className="font-semibold text-gray-900 mt-0.5">{detailListing.quantity} {detailListing.unit}</p>
                </div>
                <div>
                  <span className="text-gray-400">Delivery Terms:</span>
                  <p className="font-semibold text-gray-900 mt-0.5">{detailListing.delivery_charge_payer === 'FARMER' ? 'Paid by Farmer' : 'Paid by Buyer'}</p>
                </div>
              </div>

              {detailListing.description && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-700 mb-1">Description</h4>
                  <p className="text-xs text-gray-600 bg-gray-50 p-2.5 rounded border border-gray-100 leading-relaxed">
                    {detailListing.description}
                  </p>
                </div>
              )}

              <div className="pt-2 flex gap-3">
                <Button 
                  onClick={() => {
                    setDetailModalOpen(false)
                    openEnquiry(detailListing)
                  }}
                  className="w-full bg-[#116B3A] text-white hover:bg-[#0f5c32] h-10 font-semibold text-sm"
                >
                  Contact Farmer / Send Enquiry
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ENQUIRY SUBMISSION MODAL */}
      {enquiryModalOpen && selectedListing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-gray-50">
              <h3 className="font-bold text-base text-gray-900">Send Enquiry to Farmer</h3>
              <button onClick={() => setEnquiryModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={submitEnquiry} className="p-5 space-y-4">
              {submissionFeedback && (
                <div className={`p-3 rounded-lg text-xs font-medium flex items-center gap-2 ${
                  submissionFeedback.type === 'success' 
                    ? 'bg-green-50 border border-green-200 text-green-800' 
                    : 'bg-red-50 border border-red-200 text-red-700'
                }`}>
                  {submissionFeedback.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                  )}
                  <span>{submissionFeedback.text}</span>
                </div>
              )}

              <div className="bg-[#EAF7EF]/50 border border-[#116B3A]/20 p-3 rounded-lg flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-[#116B3A]">{selectedListing.crop_type} ({selectedListing.variety || 'Common'})</p>
                  <p className="text-xs text-gray-600">Farmer: {selectedListing.farmer_name} • {selectedListing.location}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-900">₹{selectedListing.asking_price.toLocaleString()}</p>
                  <p className="text-xs text-gray-500">per {selectedListing.unit}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <Label className="text-gray-500">Buyer Account</Label>
                  <p className="font-semibold border p-2 rounded bg-gray-50 text-gray-800 truncate">{user?.full_name}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-gray-500">Contact Number</Label>
                  <p className="font-semibold border p-2 rounded bg-gray-50 text-gray-800 truncate">
                    {buyerProfile?.contact_phone ? (
                      buyerProfile.contact_phone
                    ) : (
                      <span className="text-amber-600 font-medium">
                        Profile pending (<Link href="/buyer/profile" className="underline hover:text-amber-700">Add info</Link>)
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs text-gray-700">Quantity Desired ({selectedListing.unit})</Label>
                  <Input 
                    type="number" 
                    min="0.1" 
                    step="0.1" 
                    max={selectedListing.quantity} 
                    value={enqQuantity} 
                    onChange={e => setEnqQuantity(e.target.value)} 
                    required 
                    className="text-xs"
                  />
                  <span className="text-[10px] text-gray-400">Available: {selectedListing.quantity}</span>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-gray-700">Proposed Price (₹ / unit)</Label>
                  <Input 
                    type="number" 
                    min="1"
                    value={enqPrice} 
                    onChange={e => setEnqPrice(e.target.value)} 
                    required 
                    className="text-xs"
                  />
                  <span className="text-[10px] text-gray-400">Listed asking: ₹{selectedListing.asking_price}</span>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs text-gray-700">Message to Farmer</Label>
                <textarea 
                  value={enqMessage}
                  onChange={e => setEnqMessage(e.target.value)}
                  className="w-full border border-gray-300 rounded-md p-2.5 text-xs focus:ring-1 focus:ring-[#116B3A] focus:border-[#116B3A] min-h-[75px] outline-none"
                  placeholder="Detail your procurement terms, delivery requirements, or payment terms..."
                  required
                />
              </div>

              <div className="pt-2 flex gap-3">
                <Button type="button" variant="outline" className="flex-1 text-xs" onClick={() => setEnquiryModalOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isSubmitting || submissionFeedback?.type === 'success'} 
                  className="flex-1 bg-[#116B3A] text-white hover:bg-[#0f5c32] text-xs font-semibold"
                >
                  {isSubmitting ? "Sending Enquiry..." : "Confirm & Send"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default function BrowseCropsPage() {
  return (
    <DashboardLayout allowedRoles={["buyer", "admin"]}>
      <Suspense fallback={
        <div className="flex justify-center p-16">
          <Activity className="h-8 w-8 text-[#116B3A] animate-spin" />
        </div>
      }>
        <BrowseCropsContent />
      </Suspense>
    </DashboardLayout>
  )
}