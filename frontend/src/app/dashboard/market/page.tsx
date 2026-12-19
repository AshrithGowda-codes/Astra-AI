"use client"

import React, { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { useAuthStore } from "@/store/auth"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { AlertCircle, TrendingUp, TrendingDown, Minus, RefreshCw, Calendar, Database, MapPin } from "lucide-react"
import { fetchApi } from "@/lib/api"
import { Button } from "@/components/ui/Button"

// Dynamic import for Recharts
import dynamic from 'next/dynamic'
const LineChart = dynamic(() => import('recharts').then(mod => mod.LineChart), { ssr: false })
const Line = dynamic(() => import('recharts').then(mod => mod.Line), { ssr: false })
const XAxis = dynamic(() => import('recharts').then(mod => mod.XAxis), { ssr: false })
const YAxis = dynamic(() => import('recharts').then(mod => mod.YAxis), { ssr: false })
const CartesianGrid = dynamic(() => import('recharts').then(mod => mod.CartesianGrid), { ssr: false })
const Tooltip = dynamic(() => import('recharts').then(mod => mod.Tooltip), { ssr: false })
const ResponsiveContainer = dynamic(() => import('recharts').then(mod => mod.ResponsiveContainer), { ssr: false })

export default function MarketPricesPage() {
  const { token } = useAuthStore()
  
  const [profileLoaded, setProfileLoaded] = useState(false)
  const [stateMissing, setStateMissing] = useState(false)
  
  const [crop, setCrop] = useState("")
  const [state, setState] = useState("")
  const [market, setMarket] = useState("All")
  
  const [availableStates, setAvailableStates] = useState<string[]>([])
  const [availableMarkets, setAvailableMarkets] = useState<string[]>([])
  
  const [data, setData] = useState<any>(null)
  const [comparison, setComparison] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  useEffect(() => {
    async function loadProfile() {
      if (!token) return
      try {
        const prof = await fetchApi('/api/profile/me')
        if (prof?.crop_type) {
           setCrop(prof.crop_type === 'Both' ? 'Arecanut' : prof.crop_type)
        } else {
           setCrop('Arecanut')
        }
        
        if (prof?.state) {
           setState(prof.state)
        } else {
           // Try to infer state from location string if state field is genuinely missing
           if (prof?.location && prof.location.toLowerCase().includes('karnataka')) {
               setState('Karnataka')
           } else if (prof?.location && prof.location.toLowerCase().includes('kerala')) {
               setState('Kerala')
           } else {
               setStateMissing(true)
           }
        }
      } catch (err) {
        console.error("Failed to load profile:", err)
        setStateMissing(true)
      } finally {
        setProfileLoaded(true)
      }
    }
    loadProfile()
  }, [token])

  useEffect(() => {
    async function fetchStates() {
      if (!token || !profileLoaded || !crop) return
      try {
        const states = await fetchApi(`/api/market/states?crop=${crop}`)
        setAvailableStates(states)
      } catch (err) {
        console.error("Failed to fetch states:", err)
      }
    }
    fetchStates()
  }, [crop, token, profileLoaded])

  useEffect(() => {
    async function fetchLocations() {
      if (!token || !profileLoaded || !crop || !state || stateMissing) return
      try {
        const json = await fetchApi(`/api/market/locations?crop=${crop}&state=${state}`)
        setAvailableMarkets(json)
        if (!json.includes(market) && market !== "All") {
           setMarket("All")
        }
      } catch (err) {
        console.error("Failed to fetch locations:", err)
      }
    }
    fetchLocations()
  }, [crop, state, token, profileLoaded, stateMissing])

  const fetchData = async (forceRefresh = false) => {
    if (!token || !profileLoaded || stateMissing || !state || !crop) {
      if (profileLoaded && stateMissing) setIsLoading(false)
      return
    }
    
    if (!forceRefresh) setIsLoading(true)
    else setIsRefreshing(true)
    
    try {
      const qs = `?crop=${crop}&state=${state}&market=${market}&days=180${forceRefresh ? '&force_refresh=true' : ''}`
      const json = await fetchApi(`/api/market/analysis${qs}`)
      setData(json)
      
      const compJson = await fetchApi(`/api/market/comparison?crop=${crop}&state=${state}&days=180`)
      setComparison(compJson)
      
      setLastUpdated(new Date())
    } catch (err) {
      console.error("Failed to fetch analysis:", err)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [crop, state, market, token, profileLoaded, stateMissing])
  
  const handleRefresh = () => {
    fetchData(true)
  }

  // Calculate trend from last 2 records
  let currentTrend = null
  let currentTrendVal = 0
  if (data?.history?.length >= 2) {
    const latest = data.history[data.history.length - 1].price
    const prev = data.history[data.history.length - 2].price
    if (prev > 0) {
      currentTrendVal = ((latest - prev) / prev) * 100
      if (currentTrendVal > 0) currentTrend = "up"
      else if (currentTrendVal < 0) currentTrend = "down"
      else currentTrend = "flat"
    }
  }
  
  const formatUnit = (unitStr: string | null) => {
    if (!unitStr) return "quintal"
    return unitStr.toLowerCase().replace("rs/", "").replace("rs", "").trim()
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-6 pb-12 p-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Market Price Intelligence</h1>
            <p className="text-slate-500 mt-1 flex items-center gap-2">
              Latest reported market prices from verified data sources.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2 text-sm text-slate-500">
             <div className="flex items-center gap-2 font-medium bg-slate-100 px-3 py-1.5 rounded-full">
               <Database className="w-4 h-4 text-slate-600" />
               Source: {data?.provider || data?.source || "Multiple Providers"}
             </div>
             {lastUpdated && <div className="text-xs">Source data last updated: {lastUpdated.toLocaleTimeString()}</div>}
             <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isRefreshing || stateMissing} className="gap-2 mt-1">
               <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
               Refresh
             </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="p-4 md:p-6">
            {stateMissing ? (
              <div className="text-amber-800 flex flex-col items-start gap-2">
                <div className="flex gap-2 items-center font-medium">
                  <AlertCircle className="w-5 h-5" />
                  State not provided
                </div>
                <p className="text-sm">Please update your profile with a valid State to view accurate market prices.</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-4">
                <div className="space-y-1 flex-1 min-w-[200px]">
                  <label className="text-sm font-medium text-slate-700">Crop</label>
                  <select 
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors capitalize"
                    value={crop}
                    onChange={(e) => setCrop(e.target.value)}
                    disabled={!profileLoaded}
                  >
                    <option value="Arecanut">Arecanut</option>
                    <option value="Paddy">Paddy</option>
                  </select>
                </div>
                <div className="space-y-1 flex-1 min-w-[200px]">
                  <label className="text-sm font-medium text-slate-700">State</label>
                  <select 
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors capitalize"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    disabled={!profileLoaded}
                  >
                    <option value="All">All States</option>
                    <option value={state}>{state}</option>
                    {availableStates.filter(s => s !== state && s !== "All").map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1 flex-1 min-w-[200px]">
                  <label className="text-sm font-medium text-slate-700">APMC Market</label>
                  <select 
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors capitalize"
                    value={market}
                    onChange={(e) => setMarket(e.target.value)}
                    disabled={!profileLoaded}
                  >
                    <option value="All">All Markets</option>
                    {availableMarkets.map(m => (
                        <option key={m} value={m}>{m} APMC</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Main Content */}
        {isLoading ? (
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : stateMissing ? null : (
          <div className="space-y-6">
            {(!data?.data_available) ? (
              <Card className="border-amber-200 bg-amber-50 shadow-sm">
                <CardContent className="p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-amber-900">
                  <div className="flex gap-4 items-start">
                    <AlertCircle className="h-6 w-6 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-semibold text-lg mb-1">Data Unavailable</h3>
                      <p className="text-sm leading-relaxed">
                        {data?.message || `No recent market observations were found for ${crop} in ${state}.`}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Current Modal Price */}
                  <Card className="lg:col-span-1 shadow-sm border-slate-200">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-slate-500">Latest Reported Price</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold text-slate-900">₹{data.latest?.modal_price?.toLocaleString() || "N/A"}</span>
                      </div>
                      <p className="text-sm text-slate-500 mb-4">per {formatUnit(data.latest?.unit)}</p>
                      
                      <div className="flex items-center gap-2 mb-4">
                        {currentTrend === 'up' && <span className="flex items-center text-green-600 bg-green-50 px-2 py-1 rounded text-sm font-medium"><TrendingUp className="w-4 h-4 mr-1" /> {Math.abs(currentTrendVal).toFixed(1)}%</span>}
                        {currentTrend === 'down' && <span className="flex items-center text-red-600 bg-red-50 px-2 py-1 rounded text-sm font-medium"><TrendingDown className="w-4 h-4 mr-1" /> {Math.abs(currentTrendVal).toFixed(1)}%</span>}
                        {currentTrend === 'flat' && <span className="flex items-center text-slate-600 bg-slate-50 px-2 py-1 rounded text-sm font-medium"><Minus className="w-4 h-4 mr-1" /> No significant change</span>}
                        {!currentTrend && <span className="text-sm text-slate-500 px-2 py-1 bg-slate-50 rounded">— Previous price unavailable</span>}
                      </div>
                      
                      <div className="flex flex-col gap-1 text-xs text-slate-500 bg-slate-50 p-3 rounded-md">
                         <div className="flex items-center gap-2">
                           <MapPin className="w-3.5 h-3.5 shrink-0" />
                           <span className="font-medium text-slate-700 truncate">{data.latest?.market}</span>
                         </div>
                         <div className="flex items-center gap-2">
                           <Calendar className="w-3.5 h-3.5 shrink-0" />
                           <span>Reported: {data.latest?.date ? new Date(data.latest?.date).toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric'}) : "N/A"}</span>
                         </div>
                         <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200">
                           <span>Variety:</span>
                           <span className="font-medium">{data.latest?.variety || 'Various'}</span>
                         </div>
                         {data.latest?.min_price && (
                           <div className="flex items-center justify-between">
                             <span>Min Price:</span>
                             <span>₹{data.latest?.min_price}</span>
                           </div>
                         )}
                         {data.latest?.max_price && (
                           <div className="flex items-center justify-between">
                             <span>Max Price:</span>
                             <span>₹{data.latest?.max_price}</span>
                           </div>
                         )}
                         <div className="flex items-center justify-between font-medium text-slate-700 mt-1">
                           <span>Modal Price:</span>
                           <span>₹{data.latest?.modal_price}</span>
                         </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  {/* AI Forecast */}
                  <Card className="lg:col-span-3 shadow-sm border-slate-200">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                         <div className="flex items-center gap-2">
                           <CardTitle className="text-sm font-medium text-slate-500 uppercase tracking-wider">Forecast</CardTitle>
                         </div>
                         {data.forecast ? (
                           <div className="flex gap-4">
                             <div className="text-center"><div className="text-xs text-slate-400 font-medium">7 Days</div><div className="text-lg font-semibold text-slate-700">₹{data.forecast.forecast_7d.price?.toLocaleString()}</div></div>
                             <div className="text-center"><div className="text-xs text-slate-400 font-medium">15 Days</div><div className="text-lg font-semibold text-slate-700">₹{data.forecast.forecast_15d.price?.toLocaleString()}</div></div>
                             <div className="text-center"><div className="text-xs text-slate-400 font-medium">30 Days</div><div className="text-lg font-semibold text-slate-700">₹{data.forecast.forecast_30d.price?.toLocaleString()}</div></div>
                           </div>
                         ) : (
                           <div className="flex gap-4">
                             <div className="text-center"><div className="text-xs text-slate-400 font-medium">7 Days</div><div className="text-lg font-semibold text-slate-300">—</div></div>
                             <div className="text-center"><div className="text-xs text-slate-400 font-medium">15 Days</div><div className="text-lg font-semibold text-slate-300">—</div></div>
                             <div className="text-center"><div className="text-xs text-slate-400 font-medium">30 Days</div><div className="text-lg font-semibold text-slate-300">—</div></div>
                           </div>
                         )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="h-full flex flex-col justify-center pb-8">
                         {data.forecast ? (
                            <div className="bg-slate-50 border border-slate-100 rounded-lg p-6 flex flex-col items-center justify-center text-center space-y-3 mt-4">
                               <div className="flex items-center justify-center gap-6 w-full max-w-lg">
                                  {[7, 15, 30].map(days => {
                                      const forecastObj = data.forecast[`forecast_${days}d`];
                                      const latest = data.latest?.modal_price;
                                      let trendIndicator = <span className="text-slate-500">→ Stable</span>;
                                      
                                      if (forecastObj && latest && latest > 0) {
                                          const diff = forecastObj.price - latest;
                                          const pct = (diff / latest) * 100;
                                          if (pct > 1) trendIndicator = <span className="text-green-600">↑ {Math.abs(pct).toFixed(1)}%</span>;
                                          else if (pct < -1) trendIndicator = <span className="text-red-600">↓ {Math.abs(pct).toFixed(1)}%</span>;
                                      }
                                      return (
                                          <div key={days} className="flex-1 flex flex-col items-center p-3 bg-white rounded shadow-sm border border-slate-100">
                                              <span className="text-xs text-slate-400 mb-1 font-medium">{days} Days</span>
                                              <span className="text-lg font-bold text-slate-700">₹{forecastObj?.price?.toLocaleString()}</span>
                                              <span className="text-xs font-medium mt-1">{trendIndicator}</span>
                                          </div>
                                      );
                                  })}
                               </div>
                               <div className="pt-2 flex flex-col items-center">
                                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest bg-slate-200/50 px-2 py-1 rounded">Model estimate</span>
                                  <p className="text-xs text-slate-500 mt-2 max-w-md">Estimated from historical market-price trends. {data.forecast.confidence === 'limited' ? 'Limited historical data (confidence is limited).' : ''}</p>
                               </div>
                            </div>
                         ) : (
                            <div className="bg-slate-50 border border-slate-100 rounded-lg p-6 flex flex-col items-center justify-center text-center space-y-2 mt-4">
                               <AlertCircle className="w-6 h-6 text-slate-400 mb-1" />
                               <h4 className="font-semibold text-slate-700 text-sm">Forecast Unavailable</h4>
                               <p className="text-xs text-slate-500 max-w-md">More historical observations are required for reliable forecasting.</p>
                            </div>
                         )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                {data.message && data.message.includes("cached") && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-md flex gap-2 text-sm">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{data.message}</span>
                  </div>
                )}
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Price Trend Chart */}
                  <Card className="lg:col-span-2 shadow-sm border-slate-200">
                    <CardHeader>
                      <CardTitle className="text-lg text-slate-900 font-semibold">Price Trend</CardTitle>
                      <CardDescription>
                        {data.history?.length > 0 
                          ? `Based on ${data.history.length} verified market observations` 
                          : "Insufficient historical observations for a reliable trend."}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {data.history?.length > 1 ? (
                        <div className="h-[320px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data.history} margin={{ top: 5, right: 20, bottom: 25, left: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                              <XAxis 
                                dataKey="date" 
                                tick={{fontSize: 12, fill: '#64748B'}} 
                                axisLine={false} 
                                tickLine={false}
                                tickFormatter={(val) => {
                                   const d = new Date(val);
                                   return d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'})
                                }}
                                dy={10}
                              />
                              <YAxis 
                                tick={{fontSize: 12, fill: '#64748B'}} 
                                axisLine={false} 
                                tickLine={false}
                                tickFormatter={(val) => `₹${val/1000}k`}
                                dx={-10}
                              />
                              <Tooltip 
                                formatter={(value: any) => [`₹${Number(value).toLocaleString()}`, 'Modal Price']}
                                labelFormatter={(label: any) => new Date(label as string).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'})}
                                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                              />
                              <Line 
                                type="monotone" 
                                dataKey="price" 
                                stroke="#10B981" 
                                strokeWidth={3} 
                                dot={{r: 4, fill: '#10B981', strokeWidth: 2, stroke: '#fff'}} 
                                activeDot={{r: 6, strokeWidth: 0}} 
                                name="Modal Price" 
                                animationDuration={1000}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      ) : (
                        <div className="h-[320px] w-full flex items-center justify-center bg-slate-50 rounded-lg border border-slate-100">
                          <div className="text-center text-slate-500">
                            <Database className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm font-medium">Insufficient historical observations</p>
                            <p className="text-xs mt-1 max-w-xs">A trend line requires multiple distinct observations over time.</p>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
 
                  {/* Market Comparison */}
                  <Card className="shadow-sm border-slate-200 flex flex-col">
                    <CardHeader>
                      <CardTitle className="text-lg text-slate-900 font-semibold">Market Comparison</CardTitle>
                      <CardDescription>Markets in {state === "All" ? "Selected States" : state}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-auto">
                      {(!comparison?.comparisons || comparison.comparisons.length === 0) ? (
                         <div className="text-center p-6 text-slate-500 text-sm">
                           No market data available for comparison in this region.
                         </div>
                      ) : (
                         <div className="space-y-4">
                           <table className="w-full text-sm">
                             <thead>
                               <tr className="text-left text-slate-500 border-b border-slate-100">
                                 <th className="pb-2 font-medium">Market</th>
                                 <th className="pb-2 font-medium text-right">Price (₹/Qtl)</th>
                                 <th className="pb-2 font-medium text-right">Trend</th>
                               </tr>
                             </thead>
                             <tbody>
                               {comparison.comparisons.map((comp: any) => (
                                 <tr key={`${comp.market}-${comp.date}`} className="border-b border-slate-50 last:border-0">
                                   <td className="py-3">
                                     <div className="font-medium text-slate-900">{comp.market}</div>
                                     <div className="text-[10px] text-slate-400">{new Date(comp.date).toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric'})}</div>
                                   </td>
                                   <td className="py-3 text-right font-semibold text-slate-700">
                                     {comp.price.toLocaleString()}
                                   </td>
                                   <td className="py-3 text-right">
                                     {comp.trend_direction === 'up' && <span className="text-green-600 font-medium inline-flex items-center"><TrendingUp className="w-3 h-3 mr-1" />{comp.trend}%</span>}
                                     {comp.trend_direction === 'down' && <span className="text-red-600 font-medium inline-flex items-center"><TrendingDown className="w-3 h-3 mr-1" />{Math.abs(comp.trend)}%</span>}
                                     {comp.trend_direction === 'flat' && <span className="text-slate-500 font-medium inline-flex items-center"><Minus className="w-3 h-3 mr-1" /></span>}
                                     {!comp.trend_direction && <span className="text-slate-400">—</span>}
                                   </td>
                                 </tr>
                               ))}
                             </tbody>
                           </table>
                         </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
