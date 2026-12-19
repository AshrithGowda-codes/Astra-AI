'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { useAuthStore } from '@/store/auth'
import { Building2, Save, MapPin, Phone, Hash, Sprout, LogOut, LayoutDashboard, CheckCircle2, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import { fetchApi } from '@/lib/api'

export default function BuyerProfilePage() {
  const router = useRouter()
  const { token, user, logout } = useAuthStore()
  
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  
  const [hasProfile, setHasProfile] = useState(false)
  const [formData, setFormData] = useState({
    organization_name: '',
    gst_number: '',
    delivery_address: '',
    contact_phone: ''
  })

  useEffect(() => {
    if (user?.role !== 'buyer' && user?.role !== 'admin') {
      router.push('/dashboard')
      return
    }
    fetchProfile()
  }, [user, router])

  const fetchProfile = async () => {
    try {
      const data = await fetchApi('/api/profile/buyer/me')
      setFormData({
        organization_name: data.organization_name || '',
        gst_number: data.gst_number || '',
        delivery_address: data.delivery_address || '',
        contact_phone: data.contact_phone || ''
      })
      setHasProfile(true)
    } catch (err: any) {
      if (err.message && err.message.includes('404')) {
        setHasProfile(false)
      } else {
        setError('Failed to load company profile.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setError(null)
    setSuccess(null)

    // Validation
    if (!formData.organization_name.trim()) {
      setError("Company / Organization Name is required.")
      setIsSaving(false)
      return
    }
    if (!formData.delivery_address.trim()) {
      setError("Delivery / Warehouse Address is required.")
      setIsSaving(false)
      return
    }

    const method = hasProfile ? 'PUT' : 'POST'

    try {
      await fetchApi('/api/profile/buyer/me', {
        method,
        body: JSON.stringify(formData)
      })

      setHasProfile(true)
      setSuccess('Company profile saved successfully! Farmer enquiries and order notes will use these details.')
      setTimeout(() => setSuccess(null), 4000)
    } catch (err: any) {
      setError(err.message || 'Connection error while saving.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <DashboardLayout allowedRoles={['buyer', 'admin']}>
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        {/* Header */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Building2 className="h-6 w-6 text-[#116B3A]" /> 
              Buyer Company Profile
            </h1>
            <p className="text-gray-500 mt-1 text-xs">
              Manage your registered company information, GST number, delivery warehouse address, and contact details.
            </p>
          </div>
          <div className="px-3 py-1 bg-[#EAF7EF] border border-[#116B3A]/20 rounded-full text-xs font-semibold text-[#116B3A]">
            Verified Buyer Account
          </div>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-red-700 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-xs font-medium text-green-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
            <span>{success}</span>
          </div>
        )}

        {/* Profile Form */}
        <Card className="border-gray-100 bg-white shadow-sm">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Account Overview Bar */}
              <div className="p-3.5 bg-gray-50 rounded-lg border border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-gray-400 block">Authenticated User:</span>
                  <p className="font-bold text-gray-900 mt-0.5">{user?.full_name}</p>
                </div>
                <div>
                  <span className="text-gray-400 block">Registered Email:</span>
                  <p className="font-semibold text-gray-700 mt-0.5">{user?.email}</p>
                </div>
              </div>

              {/* Organization Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-gray-400" /> Organization / Company Name *
                </label>
                <Input
                  value={formData.organization_name}
                  onChange={e => setFormData({ ...formData, organization_name: e.target.value })}
                  placeholder="e.g. Apex Agri Traders Pvt Ltd"
                  required
                  className="text-xs h-10 border-gray-200 focus-visible:ring-[#116B3A]"
                />
              </div>

              {/* GST Number & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <Hash className="h-3.5 w-3.5 text-gray-400" /> GST Number (Optional)
                  </label>
                  <Input
                    value={formData.gst_number}
                    onChange={e => setFormData({ ...formData, gst_number: e.target.value })}
                    placeholder="e.g. 29ABCDE1234F1Z5"
                    className="text-xs h-10 border-gray-200 focus-visible:ring-[#116B3A]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-gray-400" /> Contact Phone Number *
                  </label>
                  <Input
                    value={formData.contact_phone}
                    onChange={e => setFormData({ ...formData, contact_phone: e.target.value })}
                    placeholder="e.g. +91 9876543210"
                    required
                    className="text-xs h-10 border-gray-200 focus-visible:ring-[#116B3A]"
                  />
                </div>
              </div>

              {/* Delivery Address */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-gray-400" /> Primary Delivery / Warehouse Address *
                </label>
                <textarea
                  value={formData.delivery_address}
                  onChange={e => setFormData({ ...formData, delivery_address: e.target.value })}
                  placeholder="Full street address, district, state and PIN code for produce delivery..."
                  rows={3}
                  required
                  className="w-full text-xs p-3 rounded-md border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#116B3A]"
                />
              </div>

              <div className="pt-3 flex items-center justify-between border-t border-gray-100">
                <p className="text-[11px] text-gray-400">All fields marked with * are required for order fulfillment.</p>
                <Button 
                  type="submit" 
                  disabled={isSaving}
                  className="bg-[#116B3A] hover:bg-[#0f5c32] text-white text-xs font-semibold h-10 px-5 flex items-center gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isSaving ? "Saving..." : "Save Company Profile"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}