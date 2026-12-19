"use client"

import React, { useEffect, useState, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { 
  Bell, Menu, User, Search, LogOut, ChevronLeft, ChevronRight, 
  MessageSquare, MessageCircle, CheckCircle, XCircle, TrendingUp, 
  CloudRain, ShieldAlert, FileText, Loader2, Building2
} from "lucide-react"
import { useAppStore } from "@/store/app"
import { useAuthStore } from "@/store/auth"
import { fetchApi } from "@/lib/api"

export function TopNav() {
  const { sidebarOpen, setSidebarOpen, sidebarCollapsed, setSidebarCollapsed } = useAppStore()
  const { user, logout } = useAuthStore()
  const router = useRouter()
  const [isMobile, setIsMobile] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  
  // Notification states
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loadingNotifications, setLoadingNotifications] = useState(false)
  const [notificationError, setNotificationError] = useState("")
  
  const notificationRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    if (user) fetchNotifications()
  }, [user])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false)
      }
    }
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsNotificationOpen(false)
    }
    
    if (isNotificationOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEsc)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [isNotificationOpen])

  const fetchNotifications = async () => {
    try {
      setLoadingNotifications(true)
      setNotificationError("")
      const res = await fetchApi('/api/notifications')
      setNotifications(res.notifications || [])
      setUnreadCount(res.unread_count || 0)
    } catch (err: any) {
      setNotificationError("Unable to load notifications")
    } finally {
      setLoadingNotifications(false)
    }
  }

  const handleBellClick = () => {
    const willOpen = !isNotificationOpen
    setIsNotificationOpen(willOpen)
    if (willOpen) {
      fetchNotifications()
    }
  }

  const markAsRead = async (id: number, type: string) => {
    try {
      await fetchApi(`/api/notifications/${id}/read`, { method: 'PATCH' })
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
      setUnreadCount(prev => Math.max(0, prev - 1))
      setIsNotificationOpen(false)
      
      const isBuyer = user?.role === 'buyer'

      // Navigate appropriately based on role
      if (['BUYER_ENQUIRY', 'BUYER_REPLY', 'ENQUIRY_ACCEPTED', 'ENQUIRY_REJECTED'].includes(type)) {
        if (isBuyer) {
          if (type === 'ENQUIRY_ACCEPTED') {
            router.push('/buyer/orders')
          } else {
            router.push('/buyer/enquiries')
          }
        } else {
          router.push('/dashboard/marketplace')
        }
      } else if (type === 'MARKET_ALERT') {
        router.push(isBuyer ? '/buyer/trends' : '/dashboard/market')
      } else if (type === 'SCHEME_UPDATE') {
        router.push(isBuyer ? '/buyer' : '/dashboard/schemes')
      } else if (type === 'WEATHER_ALERT') {
        router.push(isBuyer ? '/buyer' : '/dashboard/advisory')
      }
    } catch (err) {
      console.error(err)
    }
  }

  const markAllAsRead = async () => {
    try {
      await fetchApi('/api/notifications/read-all', { method: 'PATCH' })
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch (err) {
      console.error(err)
    }
  }

  const getIconForType = (type: string) => {
    switch (type) {
      case 'BUYER_ENQUIRY': return <MessageSquare className="h-4 w-4 text-blue-500" />
      case 'BUYER_REPLY': return <MessageCircle className="h-4 w-4 text-blue-500" />
      case 'ENQUIRY_ACCEPTED': return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'ENQUIRY_REJECTED': return <XCircle className="h-4 w-4 text-red-500" />
      case 'MARKET_ALERT': return <TrendingUp className="h-4 w-4 text-purple-500" />
      case 'WEATHER_ALERT': return <CloudRain className="h-4 w-4 text-cyan-500" />
      case 'DISEASE_ALERT': return <ShieldAlert className="h-4 w-4 text-orange-500" />
      case 'SCHEME_UPDATE': return <FileText className="h-4 w-4 text-indigo-500" />
      default: return <Bell className="h-4 w-4 text-gray-500" />
    }
  }

  const formatRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const dateUtc = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    const diff = Math.floor((new Date().getTime() - dateUtc.getTime()) / 1000)
    if (diff < 60) return "Just now"
    if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)} hour ago`
    return `${Math.floor(diff / 86400)} day ago`
  }

  return (
    <header className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30 shrink-0 shadow-sm">
      <div className="flex items-center gap-4">
        {isMobile ? (
          <button 
            onClick={() => setSidebarOpen(true)}
            className="text-gray-500 hover:text-gray-900 focus:outline-none p-1.5 rounded-md hover:bg-gray-100 transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
        ) : (
          <button 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="text-gray-500 hover:text-[#116B3A] focus:outline-none p-1.5 rounded-md hover:bg-gray-100 transition-colors"
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
      </div>
      
      <div className="flex items-center gap-3 sm:gap-5">
        {/* Real Universal Notification Bell for both Buyer and Farmer */}
        <div className="relative" ref={notificationRef}>
          <button 
            onClick={handleBellClick}
            className={`text-gray-500 hover:text-gray-900 relative p-1.5 rounded-full hover:bg-gray-100 transition-colors ${isNotificationOpen ? 'bg-gray-100 text-gray-900' : ''}`}
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] flex items-center justify-center rounded-full bg-red-500 border border-white text-[10px] font-bold text-white px-1">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {isNotificationOpen && (
            <div className="absolute right-0 mt-2 w-[320px] sm:w-[380px] bg-white rounded-lg shadow-lg border border-gray-100 flex flex-col z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                <h3 className="font-semibold text-gray-900">Notifications</h3>
                {unreadCount > 0 && (
                  <button onClick={markAllAsRead} className="text-xs font-medium text-[#116B3A] hover:underline">
                    Mark all as read
                  </button>
                )}
              </div>
              
              <div className="overflow-y-auto max-h-[350px]">
                {loadingNotifications ? (
                  <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                    <Loader2 className="h-6 w-6 animate-spin mb-2" />
                    <p className="text-sm">Loading...</p>
                  </div>
                ) : notificationError ? (
                  <div className="flex flex-col items-center justify-center py-8 text-red-500">
                    <p className="text-sm mb-2">{notificationError}</p>
                    <button onClick={fetchNotifications} className="text-xs border border-red-200 px-3 py-1 rounded hover:bg-red-50 transition-colors">Retry</button>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                    <Bell className="h-8 w-8 mb-3 text-gray-300" />
                    <p className="text-sm font-medium text-gray-500">No notifications yet</p>
                  </div>
                ) : (
                  <div className="flex flex-col">
                    {notifications.map((notif) => (
                      <button
                        key={notif.id}
                        onClick={() => markAsRead(notif.id, notif.type)}
                        className={`flex gap-3 px-4 py-3 text-left border-b border-gray-50 transition-colors hover:bg-gray-50 focus:bg-gray-50 ${!notif.is_read ? 'bg-[#EAF7EF]/40' : ''}`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {getIconForType(notif.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm ${!notif.is_read ? 'font-semibold text-gray-900' : 'font-medium text-gray-800'}`}>
                            {notif.title}
                          </p>
                          <p className={`text-xs mt-0.5 line-clamp-2 ${!notif.is_read ? 'text-gray-700' : 'text-gray-500'}`}>
                            {notif.message}
                          </p>
                          <p className="text-[10px] text-gray-400 mt-1">
                            {formatRelativeTime(notif.created_at)}
                          </p>
                        </div>
                        {!notif.is_read && (
                          <div className="shrink-0 flex items-center">
                            <span className="h-2 w-2 rounded-full bg-[#116B3A]"></span>
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              
              <div className="border-t border-gray-100 p-2">
                <Link 
                  href={user?.role === 'buyer' ? '/buyer/notifications' : '/dashboard'} 
                  onClick={() => setIsNotificationOpen(false)}
                  className="block w-full py-1.5 text-xs text-center text-gray-600 hover:text-[#116B3A] hover:bg-gray-50 rounded transition-colors font-medium"
                >
                  View full notifications &rarr;
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Profile & Navigation */}
        <div className="flex items-center gap-3 border-l pl-3 sm:pl-5 border-gray-200 relative">
          <div className="hidden sm:flex flex-col items-end text-right">
            <span className="text-sm font-bold text-gray-900">{user?.full_name || "User"}</span>
            <span className="text-xs font-medium text-[#116B3A] capitalize">
              {user?.role === 'buyer' ? 'Verified Buyer' : user?.role || 'User'}
            </span>
          </div>
          <button 
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="h-9 w-9 rounded-full bg-[#EAF7EF] border border-[#116B3A]/20 flex items-center justify-center text-[#116B3A] hover:bg-[#116B3A] hover:text-white transition-colors overflow-hidden shrink-0 shadow-sm"
          >
            <User className="h-5 w-5" />
          </button>
          
          {isProfileOpen && (
            <>
              <div 
                className="fixed inset-0 z-40"
                onClick={() => setIsProfileOpen(false)}
              />
              <div className="absolute right-0 top-[120%] w-48 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-50">
                <div className="px-4 py-2 border-b border-gray-100 sm:hidden">
                  <p className="text-sm font-bold text-gray-900">{user?.full_name || "User"}</p>
                  <p className="text-xs font-medium text-gray-500 capitalize">{user?.role || 'User'}</p>
                </div>
                
                {user?.role === 'buyer' ? (
                  <Link 
                    href="/buyer/profile"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#116B3A] transition-colors"
                    onClick={() => setIsProfileOpen(false)}
                  >
                    <Building2 className="h-4 w-4" />
                    Company Profile
                  </Link>
                ) : (
                  <Link 
                    href="/dashboard/profile"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-[#116B3A] transition-colors"
                    onClick={() => setIsProfileOpen(false)}
                  >
                    <User className="h-4 w-4" />
                    My Farm Profile
                  </Link>
                )}
                
                <button
                  onClick={() => {
                    setIsProfileOpen(false)
                    logout()
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}