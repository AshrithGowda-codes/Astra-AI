"use client"

import React, { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { 
  BarChart as BarChartIcon, LineChart as LineChartIcon, TrendingUp, 
  Activity, Compass, ShieldAlert, RefreshCw, AlertCircle, MapPin
} from "lucide-react"
import { fetchApi } from "@/lib/api"
import { formatINR } from "@/lib/utils"

export default function InsightsPage() {
  const [crop, setCrop] = useState<string>("Arecanut")
  const [selectedState, setSelectedState] = useState<string>("Karnataka")
  const [availableStates, setAvailableStates] = useState<string[]>([])
  const [days, setDays] = useState<number>(60)
  
  const [comparisonData, setComparisonData] = useState<any[]>([])
  const [analysisData, setAnalysisData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false)

  const loadData = async (forceRefresh = false) => {
    setIsRefreshing(true)
    if (!analysisData) setIsLoading(true)

    try {
      // 1. Fetch states
      const statesRes = await fetchApi(`/api/market/states?crop=${crop}`)
      if (Array.isArray(statesRes) && statesRes.length > 0) {
        setAvailableStates(statesRes)
        if (!statesRes.includes(selectedState)) {
          setSelectedState(statesRes[0])
        }
      }

      // 2. Fetch Comparison by APMC market
      const compRes = await fetchApi(`/api/market/comparison?crop=${crop}&state=${encodeURIComponent(selectedState)}&days=${days}`)
      setComparisonData(compRes?.comparisons || [])

      // 3. Fetch general analysis
      const anaRes = await fetchApi(`/api/market/analysis?crop=${crop}&state=${encodeURIComponent(selectedState)}&days=${days}&force_refresh=${forceRefresh}`)
      setAnalysisData(anaRes)
    } catch (err) {
      console.error("Failed to load market insights:", err)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [crop, selectedState, days])

  const history = analysisData?.history || []
  const hasData = history.length > 0 || comparisonData.length > 0

  const summary = React.useMemo(() => {
    if (!history || history.length === 0) return null
    const prices = history.map((h: any) => h.price).filter((p: number) => p > 0)
    if (prices.length === 0) return null

    const current = prices[prices.length - 1]
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const avg = Math.round(prices.reduce((a: number, b: number) => a + b, 0) / prices.length)
    const unit = history[0]?.unit || "Quintal"

    return { current, min, max, avg, unit }
  }, [history])

  // Highest market in state
  const topMarket = comparisonData.length > 0 ? comparisonData[0] : null

  return (
    <DashboardLayout allowedRoles={["buyer", "admin"]}>
      <div className="space-y-6 pb-12 max-w-5xl mx-auto">
        {/* HEADER */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#022c22]">Market Insights & Intelligence</h1>
            <p className="text-sm text-gray-500 mt-1">
              Cross-mandi price comparisons and APMC intelligence backed by official agricultural records in ₹.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={crop}
              onChange={e => setCrop(e.target.value)}
              className="text-xs font-semibold border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#116B3A]"
            >
              <option value="Arecanut">Arecanut</option>
              <option value="Paddy">Paddy</option>
            </select>

            <select
              value={selectedState}
              onChange={e => setSelectedState(e.target.value)}
              className="text-xs font-semibold border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#116B3A]"
            >
              {availableStates.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              value={days}
              onChange={e => setDays(Number(e.target.value))}
              className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#116B3A]"
            >
              <option value={30}>Last 30 Days</option>
              <option value={60}>Last 60 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>

            <Button
              onClick={() => loadData(true)}
              variant="outline"
              disabled={isRefreshing}
              className="text-xs h-9 px-3 border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Sync
            </Button>
          </div>
        </div>

        {/* LOADING & EMPTY STATES */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 text-gray-500">
            <Activity className="h-8 w-8 text-[#116B3A] animate-spin mb-3" />
            <p className="text-sm">Aggregating mandi comparison data...</p>
          </div>
        ) : !hasData ? (
          <Card className="border-dashed bg-white text-center p-12 shadow-sm">
            <AlertCircle className="h-10 w-10 text-amber-500 mx-auto mb-2" />
            <h3 className="text-base font-semibold text-gray-800">Insufficient Regional Mandi Data</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
              No recent mandi price observations were reported for {crop} in {selectedState}. Try selecting a neighboring state or a longer timeframe.
            </p>
          </Card>
        ) : (
          <>
            {/* STAT CARDS */}
            {summary && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="border-gray-100 shadow-sm bg-white p-4">
                  <p className="text-[10px] text-gray-400 uppercase tracking-wide font-bold mb-1">State Benchmark</p>
                  <p className="text-xl font-bold text-gray-900">
                    {formatINR(summary.current)}
                    <span className="text-xs font-normal text-gray-500 ml-1">/{summary.unit}</span>
                  </p>
                </Card>
                <Card className="border-gray-100 shadow-sm bg-white p-4">
                  <p className="text-[10px] text-gray-400 uppercase tracking-wide font-bold mb-1">State Average</p>
                  <p className="text-xl font-bold text-gray-900">
                    {formatINR(summary.avg)}
                    <span className="text-xs font-normal text-gray-500 ml-1">/{summary.unit}</span>
                  </p>
                </Card>
                <Card className="border-gray-100 shadow-sm bg-white p-4">
                  <p className="text-[10px] text-gray-400 uppercase tracking-wide font-bold mb-1">Highest Market Rate</p>
                  <p className="text-xl font-bold text-gray-900">
                    {formatINR(summary.max)}
                    <span className="text-xs font-normal text-gray-500 ml-1">/{summary.unit}</span>
                  </p>
                </Card>
                <Card className="border-gray-100 shadow-sm bg-white p-4">
                  <p className="text-[10px] text-gray-400 uppercase tracking-wide font-bold mb-1">Lowest Market Rate</p>
                  <p className="text-xl font-bold text-gray-900">
                    {formatINR(summary.min)}
                    <span className="text-xs font-normal text-gray-500 ml-1">/{summary.unit}</span>
                  </p>
                </Card>
              </div>
            )}

            {/* TWO COLUMNS: REAL MANDI COMPARISON & RECENT PRICE MOVEMENTS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Mandi Comparison */}
              <Card className="border-gray-100 shadow-sm bg-white flex flex-col">
                <CardHeader className="border-b border-gray-50 pb-3 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <BarChartIcon className="h-4 w-4 text-[#116B3A]" /> 
                    APMC Mandi Comparisons ({selectedState})
                  </CardTitle>
                  <span className="text-[11px] text-gray-400 font-normal">
                    {comparisonData.length} Mandis
                  </span>
                </CardHeader>
                <CardContent className="p-5 flex-1">
                  {comparisonData.length === 0 ? (
                    <p className="text-xs text-gray-500 py-6 text-center">No individual APMC comparisons available for this filter.</p>
                  ) : (
                    <div className="space-y-4">
                      {comparisonData.map((item: any, idx: number) => {
                        const maxVal = comparisonData[0]?.price || 1
                        const widthPct = Math.max(15, Math.min(100, Math.round((item.price / maxVal) * 100)))
                        return (
                          <div key={idx} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-semibold text-gray-800 flex items-center gap-1.5">
                                <MapPin className="h-3 w-3 text-gray-400" />
                                {item.market} <span className="text-gray-400 font-normal">({item.district})</span>
                              </span>
                              <span className="font-bold text-gray-900">
                                {formatINR(item.price)}
                                {item.trend !== null && (
                                  <span className={`ml-1.5 text-[10px] font-semibold ${
                                    item.trend > 0 ? 'text-green-600' : (item.trend < 0 ? 'text-red-600' : 'text-gray-400')
                                  }`}>
                                    {item.trend > 0 ? `+${item.trend}%` : `${item.trend}%`}
                                  </span>
                                )}
                              </span>
                            </div>
                            <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                              <div 
                                className="bg-[#116B3A] h-full rounded-full transition-all duration-500" 
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                            <div className="text-[10px] text-gray-400 text-right">
                              Reported on: {item.date}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Verified Mandi Advisory */}
              <div className="space-y-6 flex flex-col">
                <Card className="border-gray-100 shadow-sm bg-white flex-1">
                  <CardHeader className="border-b border-gray-50 pb-3">
                    <CardTitle className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-emerald-600" /> Procurement Strategy Notes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-5 text-xs text-gray-700 space-y-3 leading-relaxed">
                    {topMarket && (
                      <div className="p-3 bg-[#EAF7EF]/70 rounded-lg border border-[#116B3A]/20">
                        <p className="font-bold text-[#116B3A] mb-0.5">Highest Trading APMC</p>
                        <p className="text-gray-800">
                          <strong>{topMarket.market}</strong> reported the top rate of <strong>{formatINR(topMarket.price)}</strong> on {topMarket.date}.
                        </p>
                      </div>
                    )}
                    <p>
                      • Cross-mandi price spreads offer buyers opportunities to procure from emerging supply hubs with lower local transportation barriers.
                    </p>
                    <p>
                      • Ensure packaging standards and crop specifications (e.g. moisture percentage for paddy or sorting grade for arecanut) are confirmed in enquiry messages.
                    </p>
                  </CardContent>
                </Card>

                <Card className="border-amber-200/80 shadow-sm bg-amber-50/50">
                  <CardHeader className="border-b border-amber-100 pb-2.5 pt-3">
                    <CardTitle className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <ShieldAlert className="h-4 w-4 text-amber-600" /> Authentic Data Commitment
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-3.5 text-xs text-amber-800 space-y-1.5">
                    <p>
                      ASTRA AI does not fabricate hypothetical market demand indicators, fictitious price curves, or speculative trends.
                    </p>
                    <p className="text-[11px] text-amber-700">
                      All metrics are computed strictly from real records provided through AgMARKNET and open agricultural data sources in ₹.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}