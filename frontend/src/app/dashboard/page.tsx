"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/Card"
import { StatCard } from "@/components/ui/StatCard"
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder"
import { useAuthStore } from "@/store/auth"
import { MapPin, Thermometer, CloudRain, Sprout, TrendingUp, ShieldCheck, Landmark, Activity, ScanSearch, ArrowRight, UserCircle } from "lucide-react"
import { fetchApi } from "@/lib/api"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

export default function FarmerDashboard() {
  const { user, token } = useAuthStore()
  const [profile, setProfile] = useState<any>(null)
  const [weather, setWeather] = useState<any>(null)
  const [marketData, setMarketData] = useState<any>(null)
  const [history, setHistory] = useState<any[]>([])
  const [isProfileLoading, setIsProfileLoading] = useState(true)
  const [isWeatherLoading, setIsWeatherLoading] = useState(true)
  const [isMarketLoading, setIsMarketLoading] = useState(true)

  useEffect(() => {
    if (token) {
      fetchDashboardData()
    }
  }, [token])


  const fetchDashboardData = async () => {
    try {
      setIsProfileLoading(true)
      let profData = null
      try {
        profData = await fetchApi('/api/profile/me')
        setProfile(profData)
      } catch (err: any) {
        console.error("Profile fetch error:", err)
        if (err.message && (err.message.includes("404") || err.message.toLowerCase().includes("not found"))) {
          window.location.href = "/onboarding"
        }
      }
      setIsProfileLoading(false)

      const loc = profData?.location
      if (loc) {
        setIsWeatherLoading(true)
        fetchApi(`/api/weather/current?location=${encodeURIComponent(loc)}`)
          .then(data => setWeather(data))
          .catch(err => setWeather(null))
          .finally(() => setIsWeatherLoading(false))
      } else {
        setIsWeatherLoading(false)
        setWeather({ is_live: false, message: "No location set in profile." })
      }

      const crop = profData?.crop_type || "Arecanut"
      setIsMarketLoading(true)
      fetchApi(`/api/market/analysis?crop=${crop}&state=Karnataka&market=All&days=30`)
      .then(data => setMarketData(data))
      .catch(err => setMarketData(null))
      .finally(() => setIsMarketLoading(false))
      
      fetchApi('/api/detection/history')
      .then(data => setHistory(data || []))
      .catch(err => console.error(err))
      
    } catch (error) {
      console.error("Dashboard data error:", error)
      setIsProfileLoading(false)
      setIsWeatherLoading(false)
      setIsMarketLoading(false)
    }
  }
  const getHealthStatus = () => {
      if (!history || history.length === 0) return "Unknown"
      const recent = history[0]
      return recent.is_healthy ? "Healthy" : "Attention Needed"
  }


  const locationName = profile?.location || "Location"

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <Card className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-5 shadow-sm border-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.full_name}!</h1>
            <p className="text-sm text-gray-500 mt-1">Here's an overview of your farm.</p>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-4 bg-[#F8FAFC] p-3 rounded-lg border border-gray-100">
              <div className="h-10 w-10 rounded-full bg-[#116B3A]/10 flex items-center justify-center">
                  {weather?.condition?.toLowerCase().includes("rain") ? <CloudRain className="h-5 w-5 text-[#116B3A]" /> : <Thermometer className="h-5 w-5 text-[#116B3A]" />}
              </div>
              <div>
                  <p className="text-xs font-semibold flex items-center gap-1 text-gray-500"><MapPin className="h-3 w-3" /> {locationName}</p>
                  {weather && weather.temperature_c != null ? (
                      <div className="flex items-baseline gap-2">
                          <span className="text-lg font-bold text-gray-900">{Math.round(weather.temperature_c)}&deg;C</span>
                          <span className="text-xs text-gray-500 capitalize">{weather.condition}</span>
                      </div>
                  ) : (
                      <p className="text-xs text-gray-400">Weather unavailable</p>
                  )}
              </div>
            </div>
            
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard
                title="Acres of Land"
                value={profile?.farm_size_acres || 0}
                icon={<MapPin className="h-5 w-5 text-blue-600" />}
                className="border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            />
            <StatCard
                title="Primary Crop"
                value={profile?.crop_type || "None"}
                icon={<Sprout className="h-5 w-5 text-emerald-600" />}
                className="border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            />
            <StatCard
                title="Crop Health"
                value={getHealthStatus()}
                icon={<ShieldCheck className="h-5 w-5 text-[#116B3A]" />}
                className="border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            />
            <StatCard
                title="Current Market Price"
                value={marketData?.latest?.modal_price ? `₹ ${marketData.latest.modal_price.toLocaleString()}` : "N/A"}
                description={marketData?.latest?.unit ? `per ${marketData.latest.unit.replace("Rs/","")}` : ""}
                icon={<TrendingUp className="h-5 w-5 text-amber-600" />}
                className="border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="col-span-1 lg:col-span-2 border-gray-100 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-lg">Crop Health Overview</CardTitle>
                    <CardDescription>Historical disease scan results</CardDescription>
                </CardHeader>
                <CardContent>
                    {history && history.length > 0 ? (
                        <div className="h-64 w-full mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={[...history].reverse().map(h => ({ date: new Date(h.created_at).toLocaleDateString(), healthScore: h.is_healthy ? 100 : (100 - (h.confidence * 100)) }))} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} dx={-10} domain={[0, 100]} />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        labelStyle={{ color: '#888', marginBottom: '4px' }}
                                    />
                                    <Line type="monotone" dataKey="healthScore" name="Health Score" stroke="#116B3A" strokeWidth={3} dot={{ r: 4, fill: '#116B3A', strokeWidth: 0 }} activeDot={{ r: 6, strokeWidth: 0 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <ImagePlaceholder 
                            aspectRatio="video" 
                            text="Insufficient scan history - Upload more crop images to build health trends."
                            icon={<Activity className="h-8 w-8" />} 
                            className="w-full bg-gray-50 h-64 border-dashed rounded-xl"
                        />
                    )}
                </CardContent>
            </Card>

            <Card className="col-span-1 border-gray-100 shadow-sm">
                <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <Link href="/dashboard/detection" className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-white hover:bg-[#EAF7EF] hover:border-[#116B3A]/30 transition-all group">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-white group-hover:text-[#116B3A]">
                                <ScanSearch className="h-5 w-5" />
                            </div>
                            <span className="font-semibold text-gray-700 group-hover:text-[#116B3A]">Detect Disease</span>
                        </div>
                        <ArrowRight className="h-5 w-5 text-gray-300 group-hover:text-[#116B3A]" />
                    </Link>

                    <Link href="/dashboard/market" className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-white hover:bg-[#EAF7EF] hover:border-[#116B3A]/30 transition-all group">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-white group-hover:text-[#116B3A]">
                                <TrendingUp className="h-5 w-5" />
                            </div>
                            <span className="font-semibold text-gray-700 group-hover:text-[#116B3A]">Check Market Price</span>
                        </div>
                        <ArrowRight className="h-5 w-5 text-gray-300 group-hover:text-[#116B3A]" />
                    </Link>

                    <Link href="/dashboard/advisory" className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-white hover:bg-[#EAF7EF] hover:border-[#116B3A]/30 transition-all group">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-white group-hover:text-[#116B3A]">
                                <Sprout className="h-5 w-5" />
                            </div>
                            <span className="font-semibold text-gray-700 group-hover:text-[#116B3A]">Get AI Advisory</span>
                        </div>
                        <ArrowRight className="h-5 w-5 text-gray-300 group-hover:text-[#116B3A]" />
                    </Link>

                    <Link href="/dashboard/schemes" className="flex items-center justify-between p-3 rounded-xl border border-gray-100 bg-white hover:bg-[#EAF7EF] hover:border-[#116B3A]/30 transition-all group">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-white group-hover:text-[#116B3A]">
                                <Landmark className="h-5 w-5" />
                            </div>
                            <span className="font-semibold text-gray-700 group-hover:text-[#116B3A]">Explore Schemes</span>
                        </div>
                        <ArrowRight className="h-5 w-5 text-gray-300 group-hover:text-[#116B3A]" />
                    </Link>
                </CardContent>
            </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}

