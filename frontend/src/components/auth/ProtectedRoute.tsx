"use client"

import React, { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { useAuthStore, UserRole } from "@/store/auth"
import { Loading } from "@/components/ui/Loading"

export function ProtectedRoute({ 
  children, 
  allowedRoles 
}: { 
  children: React.ReactNode, 
  allowedRoles?: UserRole[] 
}) {
  const router = useRouter()
  const pathname = usePathname()
  const { isAuthenticated, isHydrated, user } = useAuthStore()
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  useEffect(() => {
    if (isMounted && isHydrated) {
      if (!isAuthenticated) {
        router.push("/login?redirect=" + pathname)
      } else if (allowedRoles && user && !allowedRoles.includes(user.role)) {
        router.push("/unauthorized")
      }
    }
  }, [isMounted, isHydrated, isAuthenticated, user, allowedRoles, router, pathname])

  if (!isMounted || !isHydrated) {
    return <div className="h-screen flex items-center justify-center"><Loading text="Authenticating..." /></div>
  }

  if (!isAuthenticated) {
    return null // will redirect
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return null // will redirect
  }

  return <>{children}</>
}
