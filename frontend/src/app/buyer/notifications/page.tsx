"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { Card, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { 
  Bell, CheckCircle, CheckCircle2, MessageSquare, 
  MessageCircle, RefreshCw, Activity, ArrowRight, ShieldAlert 
} from "lucide-react"
import { fetchApi } from "@/lib/api"
import { useAuthStore } from "@/store/auth"

export default function NotificationsPage() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const loadNotifications = async (showLoading = true) => {
    if (showLoading) setIsLoading(true)
    setIsRefreshing(true)
    try {
      const res = await fetchApi("/api/notifications")
      if (res && Array.isArray(res.notifications)) {
        setNotifications(res.notifications)
        setUnreadCount(res.unread_count || 0)
      } else if (Array.isArray(res)) {
        setNotifications(res)
        setUnreadCount(res.filter((n: any) => !n.is_read).length)
      }
    } catch (err) {
      console.error("Failed to load notifications:", err)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  const markAsRead = async (id: number, type?: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    try {
      await fetchApi(`/api/notifications/${id}/read`, { method: "PATCH" })
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
      setUnreadCount(prev => Math.max(0, prev - 1))
    } catch (err) {
      console.error(err)
    }
  }

  const markAllAsRead = async () => {
    try {
      await fetchApi("/api/notifications/read-all", { method: "PATCH" })
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch (err) {
      console.error(err)
    }
  }

  const handleNotificationClick = (notif: any) => {
    if (!notif.is_read) {
      markAsRead(notif.id, notif.type)
    }
    // Navigate buyer to relevant page
    if (['BUYER_ENQUIRY', 'BUYER_REPLY', 'ENQUIRY_ACCEPTED', 'ENQUIRY_REJECTED'].includes(notif.type)) {
      if (notif.type === 'ENQUIRY_ACCEPTED') {
        router.push('/buyer/orders')
      } else {
        router.push('/buyer/enquiries')
      }
    } else if (notif.type === 'MARKET_ALERT') {
      router.push('/buyer/trends')
    } else {
      router.push('/buyer/enquiries')
    }
  }

  return (
    <DashboardLayout allowedRoles={["buyer", "admin"]}>
      <div className="space-y-6 pb-12 max-w-3xl mx-auto">
        {/* HEADER */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Bell className="h-6 w-6 text-[#116B3A]" /> Notifications
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Live updates regarding your crop enquiries, farmer replies, and deal acceptances.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button
                onClick={markAllAsRead}
                variant="outline"
                className="text-xs h-9 px-3 border-[#116B3A]/30 text-[#116B3A] hover:bg-[#EAF7EF]"
              >
                Mark all as read
              </Button>
            )}
            <Button
              onClick={() => loadNotifications(false)}
              variant="outline"
              disabled={isRefreshing}
              className="text-xs h-9 px-3 border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* NOTIFICATIONS LIST */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 text-gray-500">
            <Activity className="h-8 w-8 text-[#116B3A] animate-spin mb-3" />
            <p className="text-sm">Loading your updates...</p>
          </div>
        ) : notifications.length === 0 ? (
          <Card className="border-dashed bg-white text-center p-16 shadow-sm">
            <Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-800 mb-1">No Notifications Yet</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto mb-4">
              When farmers reply to your enquiries or accept deals, instant notifications will appear here.
            </p>
            <Link href="/buyer/browse">
              <Button className="bg-[#116B3A] hover:bg-[#0f5c32] text-white text-xs">
                Browse Crop Listings
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map(n => (
              <Card 
                key={n.id} 
                onClick={() => handleNotificationClick(n)}
                className={`border shadow-sm transition-all cursor-pointer hover:shadow-md ${
                  n.is_read ? "bg-white border-gray-100" : "bg-[#EAF7EF]/70 border-[#116B3A]/30 shadow-sm"
                }`}
              >
                <CardContent className="p-4 flex items-start gap-3.5">
                  <div className="mt-0.5 shrink-0">
                    {n.type === 'ENQUIRY_ACCEPTED' ? (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    ) : n.type === 'BUYER_REPLY' ? (
                      <MessageCircle className="h-5 w-5 text-blue-600" />
                    ) : (
                      <Bell className={`h-5 w-5 ${n.is_read ? 'text-gray-400' : 'text-[#116B3A]'}`} />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <h4 className={`text-sm ${!n.is_read ? 'font-bold text-gray-900' : 'font-semibold text-gray-800'}`}>
                        {n.title || "Notification"}
                      </h4>
                      <span className="text-[10px] text-gray-400 whitespace-nowrap">
                        {new Date(n.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <p className={`text-xs leading-relaxed ${!n.is_read ? 'text-gray-800' : 'text-gray-600'}`}>
                      {n.message}
                    </p>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#116B3A] flex items-center gap-1 hover:underline">
                        View Details <ArrowRight className="h-3 w-3" />
                      </span>
                      
                      {!n.is_read && (
                        <button 
                          onClick={(e) => markAsRead(n.id, n.type, e)}
                          className="text-[11px] text-gray-500 hover:text-gray-800"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>

                  {!n.is_read && (
                    <span className="h-2 w-2 rounded-full bg-[#116B3A] shrink-0 mt-2" />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}