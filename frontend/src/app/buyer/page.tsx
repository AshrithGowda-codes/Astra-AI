"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { useAuthStore } from "@/store/auth"
import { 
  Search, ShieldCheck, Handshake, Leaf, TrendingUp, 
  MapPin, Heart, MessageSquare, ArrowRight, Activity, ShoppingCart, RefreshCw
} from "lucide-react"
import { fetchApi } from "@/lib/api"
import { formatINR } from "@/lib/utils"

export default function BuyerDashboardPage() {
  const { token, user } = useAuthStore()
  const router = useRouter()
  const [listings, setListings] = useState<any[]>([])
  const [enquiries, setEnquiries] = useState<any[]>([])
  const [orders, setOrders] = useState<any[]>([])
  const [marketTrends, setMarketTrends] = useState<any[]>([])
  const [selectedCrop, setSelectedCrop] = useState<string>("Arecanut")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  const loadData = async (showLoadingState = true) => {
    if (!token) return
    if (showLoadingState) setIsLoading(true)
    setIsRefreshing(true)
    setApiError(null)
    
    try {
      const [listingsRes, enquiriesRes, ordersRes, marketRes] = await Promise.allSettled([
        fetchApi("/api/marketplace/listings"),
        fetchApi("/api/marketplace/enquiries"),
        fetchApi("/api/marketplace/orders"),
        fetchApi(`/api/market/analysis?crop=${selectedCrop}&days=60`)
      ])

      let criticalError = false
      if (listingsRes.status === 'fulfilled') {
        setListings(listingsRes.value || [])
      } else {
        console.error("Listings API failed:", listingsRes.reason)
        criticalError = true
      }
      
      if (enquiriesRes.status === 'fulfilled') {
        setEnquiries(enquiriesRes.value || [])
      } else {
        console.error("Enquiries API failed:", enquiriesRes.reason)
        criticalError = true
      }

      if (ordersRes.status === 'fulfilled') {
        setOrders(ordersRes.value || [])
      } else {
        console.error("Orders API failed:", ordersRes.reason)
        criticalError = true
      }

      if (marketRes.status === 'fulfilled' && marketRes.value?.history) {
        setMarketTrends(marketRes.value.history.slice(-7))
      } else {
        setMarketTrends([])
      }
      
      if (criticalError) {
        setApiError("Unable to load all dashboard data. Please try again.")
      }
    } catch (err: any) {
      setApiError("Connection error while loading dashboard.")
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [token, selectedCrop])

  const topLocations = React.useMemo(() => {
    const counts: Record<string, number> = {}
    listings.forEach(l => {
      if (l.location) {
        const cleanLoc = l.location.trim()
        counts[cleanLoc] = (counts[cleanLoc] || 0) + 1
      }
    })
    return Object.entries(counts).sort((a,b) => b[1] - a[1]).slice(0, 5).map(x => x[0])
  }, [listings])

  const activeFarmerCount = React.useMemo(() => {
    return new Set(listings.map(l => l.farmer_id).filter(Boolean)).size
  }, [listings])

  return (
    <DashboardLayout allowedRoles={["buyer", "admin"]}>
      <div className="space-y-6 pb-12">
        {/* HERO SECTION */}
        <section className="relative rounded-2xl overflow-hidden h-[230px] md:h-[260px] flex items-center justify-center shadow-sm bg-gradient-to-r from-[#EAF7EF] to-[#D4EFE0] border border-[#116B3A]/15">
          <div className="relative z-20 text-center px-4 w-full max-w-2xl mt-2">
            <h1 className="text-3xl md:text-4xl font-bold text-[#116B3A] tracking-tight mb-2">
              Source Fresh. Support Farmers.
            </h1>
            <p className="text-sm md:text-base text-gray-700 mb-6 font-medium">
              Connect directly with verified agricultural growers across Karnataka and south India.
            </p>
            
            <div className="flex justify-center items-center gap-3">
              <Link href="/buyer/browse">
                <Button className="rounded-full px-6 py-2.5 h-auto text-sm font-semibold bg-[#116B3A] hover:bg-[#0f5c32] shadow text-white transition-all flex items-center gap-2">
                  <Search className="h-4 w-4" /> Browse Crop Listings
                </Button>
              </Link>
              <Button 
                onClick={() => loadData(false)} 
                variant="outline" 
                disabled={isRefreshing}
                className="rounded-full px-4 py-2.5 h-auto text-sm font-medium border-[#116B3A]/30 text-[#116B3A] hover:bg-white bg-white/70 shadow-sm"
              >
                <RefreshCw className={`h-4 w-4 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                {isRefreshing ? 'Refreshing...' : 'Refresh'}
              </Button>
            </div>
          </div>
        </section>

        {apiError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between shadow-sm">
            <p className="text-sm text-red-600 font-medium">{apiError}</p>
            <Button onClick={() => loadData()} variant="outline" className="border-red-200 text-red-600 hover:bg-red-100 text-xs h-8">
              Retry
            </Button>
          </div>
        )}

        {/* TRUST FEATURES */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white shadow-sm border border-gray-100 rounded-xl p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-[#EAF7EF] text-[#116B3A] flex items-center justify-center shrink-0">
              <Handshake className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-gray-900">Direct from Farmers</h3>
              <p className="text-xs text-gray-500">Zero commission middlemen</p>
            </div>
          </div>
          <div className="bg-white shadow-sm border border-gray-100 rounded-xl p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-gray-900">Agmarknet Benchmark</h3>
              <p className="text-xs text-gray-500">Verified official mandi data in ₹</p>
            </div>
          </div>
          <div className="bg-white shadow-sm border border-gray-100 rounded-xl p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-gray-900">Direct Contact Exchange</h3>
              <p className="text-xs text-gray-500">Phone & address revealed on accept</p>
            </div>
          </div>
        </div>

        {/* STATISTICS CARDS - ALL CLICKABLE */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card 
            onClick={() => router.push("/buyer/browse")} 
            className="border-gray-100 shadow-sm hover:shadow-md hover:border-[#116B3A]/30 transition-all cursor-pointer text-center p-4 group"
          >
            <div className="mx-auto h-10 w-10 rounded-full bg-[#116B3A]/10 text-[#116B3A] flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <Leaf className="h-5 w-5" />
            </div>
            <h4 className="text-xs font-medium text-gray-500 mb-1">Available Listings</h4>
            <p className="text-2xl font-bold text-gray-900">{isLoading ? "..." : listings.length}</p>
            <span className="text-[11px] text-[#116B3A] font-medium flex items-center justify-center gap-0.5 mt-1 group-hover:underline">
              Browse crops &rarr;
            </span>
          </Card>

          <Card 
            onClick={() => router.push("/buyer/saved")} 
            className="border-gray-100 shadow-sm hover:shadow-md hover:border-blue-300 transition-all cursor-pointer text-center p-4 group"
          >
            <div className="mx-auto h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <MapPin className="h-5 w-5" />
            </div>
            <h4 className="text-xs font-medium text-gray-500 mb-1">Active Farmers</h4>
            <p className="text-2xl font-bold text-gray-900">{isLoading ? "..." : activeFarmerCount}</p>
            <span className="text-[11px] text-blue-600 font-medium flex items-center justify-center gap-0.5 mt-1 group-hover:underline">
              View saved &rarr;
            </span>
          </Card>

          <Card 
            onClick={() => router.push("/buyer/enquiries")} 
            className="border-gray-100 shadow-sm hover:shadow-md hover:border-amber-300 transition-all cursor-pointer text-center p-4 group"
          >
            <div className="mx-auto h-10 w-10 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <MessageSquare className="h-5 w-5" />
            </div>
            <h4 className="text-xs font-medium text-gray-500 mb-1">My Enquiries</h4>
            <p className="text-2xl font-bold text-gray-900">{isLoading ? "..." : enquiries.length}</p>
            <span className="text-[11px] text-amber-600 font-medium flex items-center justify-center gap-0.5 mt-1 group-hover:underline">
              Track enquiries &rarr;
            </span>
          </Card>

          <Card 
            onClick={() => router.push("/buyer/orders")} 
            className="border-gray-100 shadow-sm hover:shadow-md hover:border-emerald-300 transition-all cursor-pointer text-center p-4 group"
          >
            <div className="mx-auto h-10 w-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <h4 className="text-xs font-medium text-gray-500 mb-1">Confirmed Orders</h4>
            <p className="text-2xl font-bold text-gray-900">{isLoading ? "..." : orders.length}</p>
            <span className="text-[11px] text-emerald-600 font-medium flex items-center justify-center gap-0.5 mt-1 group-hover:underline">
              View orders &rarr;
            </span>
          </Card>
        </div>

        {/* RECENT ENQUIRIES & RECENT ORDERS OVERVIEW */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Enquiries */}
          <Card className="border-gray-100 shadow-sm flex flex-col">
            <CardHeader className="border-b border-gray-50 pb-3 pt-4 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#116B3A]" /> Recent Enquiries
              </CardTitle>
              <Link href="/buyer/enquiries" className="text-xs text-[#116B3A] font-semibold hover:underline flex items-center gap-1">
                View all ({enquiries.length}) &rarr;
              </Link>
            </CardHeader>
            <CardContent className="p-4 flex-1">
              {isLoading ? (
                <div className="flex justify-center p-8"><Activity className="h-6 w-6 text-[#116B3A] animate-spin" /></div>
              ) : enquiries.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-500">No enquiries submitted yet.</p>
                  <Link href="/buyer/browse" className="text-xs text-[#116B3A] font-medium mt-1 inline-block hover:underline">
                    Find crops and contact a farmer
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {enquiries.slice(0, 4).map((enq) => (
                    <div key={enq.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-gray-900">{enq.listing_crop || "Crop"}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            enq.status === 'Accepted' ? 'bg-green-100 text-green-800' :
                            enq.status === 'Rejected' ? 'bg-red-100 text-red-800' :
                            enq.status === 'Replied' ? 'bg-blue-100 text-blue-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {enq.status}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">Farmer: {enq.farmer_name || "Unknown"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-gray-800">
                          {enq.proposed_price ? formatINR(enq.proposed_price) : (enq.listing_asking_price ? formatINR(enq.listing_asking_price) : '')}
                        </p>
                        <p className="text-[10px] text-gray-400">{new Date(enq.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Orders */}
          <Card className="border-gray-100 shadow-sm flex flex-col">
            <CardHeader className="border-b border-gray-50 pb-3 pt-4 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-emerald-600" /> Recent Confirmed Orders
              </CardTitle>
              <Link href="/buyer/orders" className="text-xs text-[#116B3A] font-semibold hover:underline flex items-center gap-1">
                View all ({orders.length}) &rarr;
              </Link>
            </CardHeader>
            <CardContent className="p-4 flex-1">
              {isLoading ? (
                <div className="flex justify-center p-8"><Activity className="h-6 w-6 text-[#116B3A] animate-spin" /></div>
              ) : orders.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-sm text-gray-500">No confirmed orders yet.</p>
                  <p className="text-xs text-gray-400 mt-1">Orders appear here when a farmer accepts your enquiry deal.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.slice(0, 4).map((ord) => (
                    <div key={ord.order_id} className="p-3 bg-emerald-50/40 rounded-lg border border-emerald-100 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-gray-900">{ord.crop_type} ({ord.variety})</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            {ord.status}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-0.5">Farmer: {ord.farmer_name} • {ord.farmer_location}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-[#116B3A]">{formatINR(ord.total_amount)}</p>
                        <p className="text-[10px] text-gray-500">{ord.quantity} {ord.unit}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* BOTTOM TWO COLUMNS: REAL AGMARKNET TRENDS & ACTIVE LOCATIONS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Market Price Trends (Agmarknet) */}
          <Card className="border-gray-100 shadow-sm flex flex-col">
            <CardHeader className="border-b border-gray-50 pb-3 pt-4 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[#116B3A]" /> Mandi Price Benchmark
              </CardTitle>
              <div className="flex items-center gap-2">
                <select 
                  value={selectedCrop}
                  onChange={(e) => setSelectedCrop(e.target.value)}
                  className="text-xs border border-gray-200 rounded px-2.5 py-1 bg-white outline-none focus:border-[#116B3A]"
                >
                  <option value="Arecanut">Arecanut</option>
                  <option value="Paddy">Paddy</option>
                </select>
                <Link href="/buyer/trends" className="text-xs text-[#116B3A] font-medium hover:underline">
                  Full trends &rarr;
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-4 flex-1 flex flex-col justify-center">
              {isLoading ? (
                <div className="flex justify-center p-8"><Activity className="h-6 w-6 text-[#116B3A] animate-spin" /></div>
              ) : marketTrends.length === 0 ? (
                <div className="h-40 w-full bg-gray-50 border border-gray-100 rounded-lg flex flex-col items-center justify-center p-4 text-center">
                  <p className="text-sm font-medium text-gray-700">Historical market data unavailable</p>
                  <p className="text-xs text-gray-500 mt-1">Please check back after the next mandi synchronization.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex justify-between items-end border-b border-gray-100 pb-3">
                    <div>
                      <p className="text-xs text-gray-500 font-medium">Latest Mandi Modal Price</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {formatINR(marketTrends[marketTrends.length - 1].price)}
                        <span className="text-xs font-normal text-gray-500 ml-1">
                          /{marketTrends[marketTrends.length - 1].unit || 'Quintal'}
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-gray-400">Latest observation date</p>
                      <p className="text-xs font-semibold text-gray-700">{marketTrends[marketTrends.length - 1].date}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 mb-2 font-medium">Recent 7-Day APMC Trend</p>
                    <div className="flex items-end justify-between h-24 gap-1.5 pt-2">
                      {marketTrends.map((t, idx) => {
                        const min = Math.min(...marketTrends.map(m => m.price))
                        const max = Math.max(...marketTrends.map(m => m.price))
                        const range = max - min || 1
                        const pct = Math.max(20, Math.min(100, Math.round(((t.price - min) / range) * 80 + 20)))
                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center group relative">
                            <span className="absolute -top-6 text-[10px] font-bold text-[#116B3A] opacity-0 group-hover:opacity-100 transition-opacity bg-white px-1 shadow border rounded">
                              {formatINR(t.price)}
                            </span>
                            <div className="w-full bg-[#116B3A]/25 hover:bg-[#116B3A] rounded-t transition-colors" style={{ height: `${pct}%` }}></div>
                            <span className="text-[9px] text-gray-400 mt-1 truncate max-w-[40px]">{t.date.slice(5)}</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Procuring Locations */}
          <Card className="border-gray-100 shadow-sm flex flex-col">
            <CardHeader className="border-b border-gray-50 pb-3 pt-4 flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#116B3A]" /> Top Procuring Locations
              </CardTitle>
              <Link href="/buyer/browse" className="text-xs text-[#116B3A] font-semibold hover:underline">
                Explore in Marketplace &rarr;
              </Link>
            </CardHeader>
            <CardContent className="p-4 flex gap-4">
              {isLoading ? (
                <div className="w-full flex justify-center p-8"><Activity className="h-6 w-6 text-[#116B3A] animate-spin" /></div>
              ) : (
                <>
                  <div className="w-1/2 rounded-xl bg-[#EAF7EF]/70 border border-[#116B3A]/15 flex flex-col items-center justify-center p-4 text-center">
                    <MapPin className="h-8 w-8 text-[#116B3A] mb-2 opacity-80" />
                    <p className="text-xs font-semibold text-[#116B3A]">Active Mandi Cluster</p>
                    <p className="text-sm font-bold text-gray-900 mt-1">Karnataka Hubs</p>
                    <p className="text-[11px] text-gray-500 mt-1">{listings.length} verified listings available</p>
                  </div>
                  <div className="w-1/2 flex flex-col justify-center space-y-2.5">
                    {topLocations.length > 0 ? topLocations.map((loc, i) => (
                      <Link 
                        key={loc} 
                        href={`/buyer/browse?location=${encodeURIComponent(loc)}`}
                        className="flex items-center justify-between p-1.5 rounded hover:bg-gray-50 transition-colors group"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#116B3A]/10 text-[#116B3A] text-[10px] flex items-center justify-center font-bold">
                            {i+1}
                          </span>
                          <span className="font-medium text-gray-800 text-xs group-hover:text-[#116B3A]">{loc}</span>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-gray-400 group-hover:text-[#116B3A] group-hover:translate-x-0.5 transition-all" />
                      </Link>
                    )) : (
                      <p className="text-xs text-gray-500">Location data unavailable.</p>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}