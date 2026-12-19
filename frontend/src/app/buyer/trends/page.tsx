"use client"

import React, { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { 
  TrendingUp, TrendingDown, Info, Activity, LineChart as LineChartIcon, 
  AlertCircle, RefreshCw, MapPin, Database, Calendar
} from "lucide-react"
import { 
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip 
} from "recharts"
import { fetchApi } from "@/lib/api"
import { formatINR, formatCompactINR } from "@/lib/utils"

export default function TrendsPage() {
  const [crop, setCrop] = useState<string>("Arecanut")
  const [days, setDays] = useState<number>(180)
  const [selectedState, setSelectedState] = useState<string>("All")
  const [availableStates, setAvailableStates] = useState<string[]>([])
  
  const [marketData, setMarketData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const loadData = async (forceRefresh = false) => {
    setIsRefreshing(true)
    if (!marketData) setIsLoading(true)
    setErrorMsg(null)

    try {
      // 1. Fetch available states
      const statesRes = await fetchApi(`/api/market/states?crop=${crop}`)
      if (Array.isArray(statesRes)) {
        setAvailableStates(["All", ...statesRes])
      }

      // 2. Fetch analysis records
      const url = `/api/market/analysis?crop=${crop}&state=${encodeURIComponent(selectedState)}&days=${days}&force_refresh=${forceRefresh}`
      const res = await fetchApi(url)
      setMarketData(res)
    } catch (err: any) {
      console.error("Failed to load price trends:", err)
      setErrorMsg("Failed to connect to market price services. Please retry.")
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [crop, days, selectedState])

  const history = marketData?.history || []
  const hasData = marketData?.data_available && history.length > 0

  // Calculate real statistical metrics strictly from real historical observations
  const stats = React.useMemo(() => {
    if (!hasData) return null
    const prices = history.map((h: any) => h.price).filter((p: number) => p > 0)
    if (prices.length === 0) return null

    const current = prices[prices.length - 1]
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const avg = Math.round(prices.reduce((a: number, b: number) => a + b, 0) / prices.length)

    // Calculate percentage change between first & last observation in window
    const firstPrice = prices[0]
    const pctChange = firstPrice > 0 ? (((current - firstPrice) / firstPrice) * 100).toFixed(1) : "0.0"

    const unit = history[0]?.unit || "Quintal"
    const latestDate = history[history.length - 1]?.date
    const firstDate = history[0]?.date

    return {
      current,
      min,
      max,
      avg,
      pctChange: parseFloat(pctChange),
      unit,
      latestDate,
      firstDate,
      count: prices.length
    }
  }, [history, hasData])

  // Format chart data
  const chartData = React.useMemo(() => {
    if (!hasData) return []
    return history.map((item: any) => ({
      date: item.date,
      displayDate: item.date.slice(5), // MM-DD
      price: Math.round(item.price),
      min: item.min_price ? Math.round(item.min_price) : null,
      max: item.max_price ? Math.round(item.max_price) : null,
      unit: item.unit || "Quintal"
    }))
  }, [history, hasData])

  return (
    <DashboardLayout allowedRoles={["buyer", "admin"]}>
      <div className="space-y-6 pb-12 max-w-5xl mx-auto">
        {/* HEADER */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#022c22]">Market Price Trends</h1>
            <p className="text-sm text-gray-500 mt-1">
              Actual official AgMARKNET observations cached and aggregated from APMC agricultural mandis.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            {/* Crop Selector */}
            <select
              value={crop}
              onChange={e => setCrop(e.target.value)}
              className="text-xs font-semibold border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#116B3A]"
            >
              <option value="Arecanut">Arecanut</option>
              <option value="Paddy">Paddy</option>
            </select>

            {/* Time Window Selector */}
            <select
              value={days}
              onChange={e => setDays(Number(e.target.value))}
              className="text-xs font-semibold border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#116B3A]"
            >
              <option value={30}>Past 30 Days</option>
              <option value={90}>Past 90 Days</option>
              <option value={180}>Past 180 Days</option>
              <option value={365}>Past 1 Year</option>
            </select>

            {/* State Filter */}
            {availableStates.length > 0 && (
              <select
                value={selectedState}
                onChange={e => setSelectedState(e.target.value)}
                className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#116B3A]"
              >
                {availableStates.map(s => (
                  <option key={s} value={s}>{s === "All" ? "All States" : s}</option>
                ))}
              </select>
            )}

            {/* Force Refresh Button */}
            <Button
              onClick={() => loadData(true)}
              variant="outline"
              disabled={isRefreshing}
              className="text-xs h-9 px-3 border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
              title="Refresh live from Agmarknet"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Sync Mandi
            </Button>
          </div>
        </div>

        {/* METRICS ROW */}
        {isLoading ? (
          <div className="flex justify-center p-12">
            <Activity className="h-8 w-8 text-[#116B3A] animate-spin" />
          </div>
        ) : !hasData || !stats ? (
          <Card className="border-dashed bg-white text-center p-12 shadow-sm">
            <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-2" />
            <h3 className="text-base font-semibold text-gray-800">Insufficient Market Observations</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
              No real market price observations were found for {crop} in the selected period and state.
              Please expand the time range or select a different state.
            </p>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="border-gray-100 shadow-sm bg-white p-4">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-1">Latest Modal Price</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatINR(stats.current)}
                  <span className="text-xs text-gray-500 font-normal ml-1">/{stats.unit}</span>
                </p>
                <p className={`text-xs flex items-center gap-1 mt-2 font-semibold ${
                  stats.pctChange >= 0 ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stats.pctChange >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {stats.pctChange >= 0 ? `+${stats.pctChange}%` : `${stats.pctChange}%`} in window
                </p>
              </Card>
              
              <Card className="border-gray-100 shadow-sm bg-white p-4">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-1">Period Average</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatINR(stats.avg)}
                  <span className="text-xs text-gray-500 font-normal ml-1">/{stats.unit}</span>
                </p>
                <p className="text-[11px] text-gray-400 mt-2">Over {stats.count} recorded dates</p>
              </Card>

              <Card className="border-gray-100 shadow-sm bg-white p-4">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-1">Highest Observed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatINR(stats.max)}
                  <span className="text-xs text-gray-500 font-normal ml-1">/{stats.unit}</span>
                </p>
                <p className="text-[11px] text-gray-400 mt-2">Peak benchmark</p>
              </Card>

              <Card className="border-gray-100 shadow-sm bg-white p-4">
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-bold mb-1">Lowest Observed</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatINR(stats.min)}
                  <span className="text-xs text-gray-500 font-normal ml-1">/{stats.unit}</span>
                </p>
                <p className="text-[11px] text-gray-400 mt-2">Floor benchmark</p>
              </Card>
            </div>

            {/* CHART SECTION */}
            <Card className="border-gray-100 shadow-sm bg-white">
              <CardHeader className="border-b border-gray-50 pb-4 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-gray-900 flex items-center gap-2">
                    <LineChartIcon className="h-4 w-4 text-[#116B3A]" /> 
                    {crop} Actual APMC Mandi Price Trend
                  </CardTitle>
                  <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-2">
                    <span>Source: {marketData.source || "AgMARKNET / data.gov.in"}</span>
                    <span>•</span>
                    <span>Range: {stats.firstDate} to {stats.latestDate}</span>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-semibold text-[#116B3A] bg-[#EAF7EF] px-2.5 py-1 rounded-full border border-[#116B3A]/20">
                    Real Observations ({chartData.length} records)
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis 
                        dataKey="displayDate" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#6B7280', fontSize: 11 }} 
                        dy={8}
                      />
                      <YAxis 
                        domain={['auto', 'auto']}
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#6B7280', fontSize: 11 }} 
                        tickFormatter={(value) => formatCompactINR(value)}
                        dx={-8}
                      />
                      <Tooltip 
                        contentStyle={{ 
                          borderRadius: '8px', 
                          border: '1px solid #E5E7EB', 
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                          backgroundColor: '#ffffff'
                        }}
                        formatter={(value: any) => [`${formatINR(Number(value))} / ${stats.unit}`, 'Modal Price']}
                        labelFormatter={(label: any, payload: any) => {
                          const date = payload?.[0]?.payload?.date || label
                          return `Date: ${date}`
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="price" 
                        stroke="#116B3A" 
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: '#116B3A', strokeWidth: 0 }}
                        activeDot={{ r: 6, fill: '#0f5c32', strokeWidth: 0 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* INSIGHTS & VERIFIED MARKET RULES */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Data Context */}
              <Card className="border-gray-100 shadow-sm bg-white">
                <CardHeader className="border-b border-gray-50 pb-3">
                  <CardTitle className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <Database className="h-4 w-4 text-[#116B3A]" /> Market Observation Facts
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs text-gray-600">
                  <div className="flex items-start gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#116B3A] mt-1.5 shrink-0" />
                    <p>
                      <strong>Standardized Unit:</strong> All prices are displayed strictly in <strong>₹ per {stats.unit}</strong>. Rates are not mixed across weight tiers.
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                    <p>
                      <strong>Data Frequency:</strong> Prices represent daily modal transactions officially filed by state Agricultural Produce Market Committees (APMCs).
                    </p>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <p>
                      <strong>Volatility Range:</strong> Observed prices fluctuated between {formatINR(stats.min)} and {formatINR(stats.max)} during this timeframe.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Buying Tips */}
              <Card className="border-gray-100 shadow-sm bg-[#F8FAFC]">
                <CardHeader className="border-b border-gray-200/60 pb-3">
                  <CardTitle className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-blue-600" /> Buyer Advisory
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 space-y-2.5 text-xs text-gray-700">
                  <p>• Mandi modal prices serve as reference baselines; farm-gate produce quality and moisture levels affect actual negotiated rates.</p>
                  <p>• Factor in whether the seller or buyer absorbs transport logistics before finalizing procurement offers.</p>
                  <p>• Connect directly with farmers through crop listings to confirm stock availability and packing grade.</p>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}