import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { API_URL } from "./api"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
})

/**
 * Standard Indian Rupee currency formatter.
 * Formats a number to ₹ standard format (e.g. 27799 -> "₹27,799").
 */
export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return "₹0"
  }
  return inrFormatter.format(amount)
}

/**
 * Compact Indian Rupee currency formatter for charts and compact badges (e.g. 27799 -> "₹28k").
 */
export function formatCompactINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(amount)) {
    return "₹0"
  }
  if (Math.abs(amount) >= 1000) {
    return `₹${(amount / 1000).toFixed(0)}k`
  }
  return `₹${amount}`
}

export function getMarketplaceImageUrl(imageUrl: string | null | undefined, cropType?: string): string {
  // Known dummy images uploaded during testing that should be treated as broken/missing
  const blockedImages = [
    "/uploads/marketplace/b1e0f0a8d7104034af3659614500b074.png",
    "/uploads/marketplace/a75d24cc1e9f41e2ad3799f59c20564e.webp",
    "/uploads/marketplace/7b21455e121a444e850c9a2a64d58503.webp",
    "/uploads/marketplace/947ce2bc6fe84abbab684cf4a6bb31dc.webp"
  ]

  if (!imageUrl || blockedImages.includes(imageUrl)) {
    if (cropType) {
      const type = cropType.toLowerCase()
      if (type.includes("arecanut")) return "/images/landing/arecanut.jpg"
      if (type.includes("paddy") || type.includes("rice")) return "/images/landing/paddy.jpg"
    }
    return "/images/landing/market.jpg"
  }
  
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) return imageUrl
  
  const baseUrl = API_URL
  const path = imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`
  const base = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl
  
  return `${base}${path}`
}