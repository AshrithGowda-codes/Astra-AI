"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { useAuthStore } from "@/store/auth"
import { Card, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { 
  Package, Search, Activity, Phone, MapPin, 
  ExternalLink, CheckCircle, RefreshCw, Calendar, Truck
} from "lucide-react"
import { fetchApi } from "@/lib/api"

export default function OrdersPage() {
  const { token } = useAuthStore()
  const [orders, setOrders] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("All")

  const fetchOrders = async (showLoading = true) => {
    if (!token) return
    if (showLoading) setIsLoading(true)
    setIsRefreshing(true)
    try {
      const data = await fetchApi("/api/marketplace/orders")
      setOrders(Array.isArray(data) ? data : [])
    } catch (e) {
      console.error("Failed to fetch orders:", e)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [token])

  const filteredOrders = orders.filter(ord => {
    // Status Filter
    if (statusFilter !== "All" && ord.status !== statusFilter) return false

    // Search Query
    const q = search.toLowerCase().trim()
    if (!q) return true
    return (
      (ord.order_id || "").toLowerCase().includes(q) ||
      (ord.crop_type || "").toLowerCase().includes(q) ||
      (ord.farmer_name || "").toLowerCase().includes(q) ||
      (ord.farmer_location || "").toLowerCase().includes(q)
    )
  })

  return (
    <DashboardLayout allowedRoles={["buyer", "admin"]}>
      <div className="space-y-6 pb-12 max-w-6xl mx-auto">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Procurement Orders</h1>
            <p className="text-sm text-gray-500 mt-1">
              Confirmed trade agreements originating from accepted farmer enquiries.
            </p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input 
                type="text" 
                placeholder="Search orders, farmers..." 
                className="pl-9 pr-4 py-2 border border-gray-200 text-xs h-9 focus-visible:ring-[#116B3A]"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="text-xs border border-gray-200 rounded-lg px-2.5 h-9 bg-white outline-none focus:border-[#116B3A]"
            >
              <option value="All">All Statuses</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Completed">Completed</option>
            </select>
            <Button
              onClick={() => fetchOrders(false)}
              variant="outline"
              disabled={isRefreshing}
              className="text-xs h-9 px-3 border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* ORDERS TABLE / LIST */}
        <Card className="border-gray-100 bg-white overflow-hidden shadow-sm">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16 text-gray-500">
              <Activity className="h-8 w-8 text-[#116B3A] animate-spin mb-3" />
              <p className="text-sm">Loading procurement orders...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center p-16">
              <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-base font-semibold text-gray-900 mb-1">No Orders Found</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
                When a farmer accepts your crop enquiry, an authorized procurement order is automatically created here with direct contact details.
              </p>
              <Link href="/buyer/browse">
                <Button className="bg-[#116B3A] hover:bg-[#0f5c32] text-white text-xs">
                  Browse Marketplace Listings
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-gray-500 font-semibold border-b border-gray-100 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5">Order Ref</th>
                    <th className="px-5 py-3.5">Crop Details</th>
                    <th className="px-5 py-3.5">Farmer & Contact</th>
                    <th className="px-5 py-3.5">Quantity</th>
                    <th className="px-5 py-3.5">Agreed Price</th>
                    <th className="px-5 py-3.5">Total Amount</th>
                    <th className="px-5 py-3.5">Delivery Term</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.order_id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-5 py-4 font-bold text-gray-900 whitespace-nowrap">
                        {ord.order_id}
                        <Link 
                          href={`/buyer/enquiries`}
                          className="block text-[10px] text-[#116B3A] font-medium hover:underline mt-0.5"
                        >
                          View Thread &rarr;
                        </Link>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-bold text-gray-900 text-sm block">{ord.crop_type}</span>
                        <span className="text-gray-500 text-[11px]">{ord.variety}</span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-semibold text-gray-900 block">{ord.farmer_name}</span>
                        <span className="text-gray-500 text-[11px] flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-gray-400" /> {ord.farmer_location}
                        </span>
                        {ord.farmer_phone && (
                          <span className="text-[#116B3A] font-semibold text-[11px] flex items-center gap-1 mt-0.5">
                            <Phone className="h-3 w-3" /> {ord.farmer_phone}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 font-semibold text-gray-800 whitespace-nowrap">
                        {ord.quantity} {ord.unit}
                      </td>
                      <td className="px-5 py-4 font-semibold text-gray-900 whitespace-nowrap">
                        ₹{ord.agreed_price?.toLocaleString()}
                        <span className="text-[10px] text-gray-400 block font-normal">per {ord.unit}</span>
                      </td>
                      <td className="px-5 py-4 font-bold text-[#116B3A] text-sm whitespace-nowrap">
                        ₹{ord.total_amount?.toLocaleString()}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-[11px] text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                          <Truck className="h-3 w-3 text-gray-500" />
                          {ord.delivery_charge_payer === 'FARMER' ? 'Farmer Pays' : 'Buyer Pays'}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-100 text-green-800 border border-green-200">
                          {ord.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-gray-500 whitespace-nowrap text-[11px]">
                        {new Date(ord.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </DashboardLayout>
  )
}