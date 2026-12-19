"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { 
  Sprout, 
  TrendingUp, 
  HelpCircle, 
  LayoutDashboard, 
  Store,
  FileText,
  Bot,
  LogOut,
  Building2,
  Menu,
  ChevronLeft,
  ChevronRight,
  UserCircle,
  Search,
  MessageSquare,
  ShoppingCart,
  Heart,
  BarChart2,
  LineChart,
  Bell
} from "lucide-react"
import { useAuthStore } from "@/store/auth"
import { useAppStore } from "@/store/app"

export function Sidebar() {
  const pathname = usePathname()
  const { logout, user } = useAuthStore()
  const { sidebarOpen, setSidebarOpen, sidebarCollapsed, setSidebarCollapsed } = useAppStore()
  
  const [isMobile, setIsMobile] = useState(false)
  
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])
  
  const isBuyer = user?.role === 'buyer'
  
  const menuItems = isBuyer ? [
    { icon: LayoutDashboard, label: "Dashboard", href: "/buyer" },
    { icon: Search, label: "Browse Crops", href: "/buyer/browse" },
    { icon: MessageSquare, label: "My Enquiries", href: "/buyer/enquiries" },
    { icon: ShoppingCart, label: "My Orders", href: "/buyer/orders" },
    { icon: Heart, label: "Saved Farmers", href: "/buyer/saved" },
    { icon: LineChart, label: "Price Trends", href: "/buyer/trends" },
    { icon: BarChart2, label: "Market Insights", href: "/buyer/insights" },
    { icon: Bell, label: "Notifications", href: "/buyer/notifications" },
    { icon: Building2, label: "Buyer Profile", href: "/buyer/profile" },
  ] : [
    { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
    { icon: UserCircle, label: "My Farm", href: "/dashboard/profile" },
    { icon: Sprout, label: "Disease Detection", href: "/dashboard/detection" },
    { icon: TrendingUp, label: "Market Prices", href: "/dashboard/market" },
    { icon: HelpCircle, label: "Advisory", href: "/dashboard/advisory" },
    { icon: Store, label: "Marketplace", href: "/dashboard/marketplace" },
    { icon: FileText, label: "Schemes", href: "/dashboard/schemes" },
    { icon: Bot, label: "AI Assistant", href: "/dashboard/chat" },
  ]

  const SidebarContent = () => (
    <>
      <div className={`p-4 flex items-center h-16 ${sidebarCollapsed && !isMobile ? 'justify-center' : 'justify-between'}`}>
        {(!sidebarCollapsed || isMobile) && (
          <Link href={isBuyer ? "/buyer" : "/dashboard"} className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
            <Sprout className="h-6 w-6 shrink-0 text-white" />
            <h2 className="text-xl font-bold text-white tracking-tight">ASTRA AI</h2>
          </Link>
        )}
        {sidebarCollapsed && !isMobile && (
          <Sprout className="h-6 w-6 text-white shrink-0" />
        )}
      </div>
      
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto overflow-x-hidden scrollbar-thin">
        {menuItems.map((item) => {
          const isActive = pathname === item.href || (pathname.startsWith(item.href + '/') && item.href !== '/buyer' && item.href !== '/dashboard')
          return (
            <Link
              key={item.label}
              href={item.href}
              onClick={() => isMobile && setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all group relative text-[14px] h-[40px] ${
                isActive 
                  ? "bg-white text-[#116B3A] font-semibold shadow-sm" 
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              } ${sidebarCollapsed && !isMobile ? 'justify-center' : ''}`}
              title={sidebarCollapsed && !isMobile ? item.label : undefined}
            >
              <item.icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-[#116B3A]" : "text-white/80 group-hover:text-white"}`} />
              {(!sidebarCollapsed || isMobile) && (
                <span className="truncate">{item.label}</span>
              )}
            </Link>
          )
        })}
      </nav>
      
      <div className="p-3 mt-auto border-t border-white/10">
        <button 
          onClick={() => {
            if(isMobile) setSidebarOpen(false)
            logout()
          }}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-white/80 hover:bg-red-500/20 hover:text-white transition-colors w-full group ${
            sidebarCollapsed && !isMobile ? 'justify-center' : 'text-left'
          }`}
          title={sidebarCollapsed && !isMobile ? "Logout" : undefined}
        >
          <LogOut className="h-5 w-5 shrink-0 text-white/80 group-hover:text-red-300" />
          {(!sidebarCollapsed || isMobile) && <span className="truncate">Logout</span>}
        </button>
      </div>
    </>
  )

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isMobile && sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside 
        className={`fixed md:sticky top-0 left-0 z-50 h-screen bg-[#0E522C] flex flex-col transition-all duration-300 ease-in-out shadow-xl ${
          isMobile 
            ? (sidebarOpen ? 'translate-x-0 w-[280px]' : '-translate-x-full w-[280px]') 
            : (sidebarCollapsed ? 'w-[72px] translate-x-0' : 'w-[240px] translate-x-0')
        }`}
      >
        <SidebarContent />
      </aside>
    </>
  )
}