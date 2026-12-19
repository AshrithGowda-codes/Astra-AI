import React from "react"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { Sidebar } from "@/components/layout/Sidebar"
import { TopNav } from "@/components/layout/TopNav"
import { UserRole } from "@/store/auth"

interface DashboardLayoutProps {
  children: React.ReactNode
  allowedRoles?: UserRole[]
}

export function DashboardLayout({ children, allowedRoles = ["farmer", "buyer", "admin"] }: DashboardLayoutProps) {
  return (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <div className="flex min-h-screen bg-background text-foreground">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
          <TopNav />
          <main className="flex-1 overflow-y-auto p-4 lg:px-7 lg:py-6">
            <div className="max-w-[1400px] mx-auto w-full">
              {children}
            </div>
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}
