"use client"

import React, { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Label } from "@/components/ui/Label"
import { useAuthStore } from "@/store/auth"
import { UserCircle, MapPin, Sprout, Save } from "lucide-react"

import { fetchApi } from "@/lib/api"

export default function ProfilePage() {
  const { user, token } = useAuthStore()
  
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Existing fields from backend profile API
  const [location, setLocation] = useState("")
  const [cropType, setCropType] = useState("Arecanut")
  const [farmSize, setFarmSize] = useState("1.0")
  
  const [fullName, setFullName] = useState(user?.full_name || "")
  const [mobileNumber, setMobileNumber] = useState("")
  const [state, setState] = useState("")
  const [address, setAddress] = useState("")
  const [preferredLanguage, setPreferredLanguage] = useState("English")

  const [hasProfile, setHasProfile] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  useEffect(() => {
    async function fetchProfile() {
      if (!token) return
      
      try {
        const data = await fetchApi("/api/profile/me")
        setLocation(data.location || "")
        setCropType(data.crop_type || "Arecanut")
        setFarmSize(data.farm_size_acres?.toString() || "1.0")
        setFullName(data.full_name || user?.full_name || "")
        setMobileNumber(data.mobile_number || "")
        setState(data.state || "")
        setAddress(data.address || "")
        setPreferredLanguage(data.preferred_language || "English")
        setHasProfile(true)
      } catch (err: any) {
        if (err.message && err.message.includes("404") || err.message.includes("not found")) {
           setHasProfile(false)
        } else {
           setError("Network error while loading profile.")
        }
      } finally {
        setIsLoading(false)
      }
    }
    
    fetchProfile()
  }, [token])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setSaveSuccess(false)
    setError(null)
    
    try {
      const payload = {
        location,
        preferred_language: preferredLanguage,
        farm_size_acres: parseFloat(farmSize) || 1.0,
        crop_type: cropType,
        full_name: fullName,
        mobile_number: mobileNumber,
        state,
        address
      }
      
      const method = hasProfile ? "PUT" : "POST"
      
      await fetchApi("/api/profile/me", {
        method,
        body: JSON.stringify(payload)
      })
      
      setHasProfile(true)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err: any) {
      setError(err.message || "Network error while saving profile.")
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="animate-spin h-8 w-8 border-4 border-[#116B3A] border-t-transparent rounded-full"></div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">My Farm Profile</h1>
          <p className="text-gray-500 mt-1">Manage your personal information and farm details.</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-lg border border-red-100">
            {error}
          </div>
        )}

        {saveSuccess && (
          <div className="bg-green-50 text-green-700 p-4 rounded-lg border border-green-100">
            Profile saved successfully!
          </div>
        )}

        <form onSubmit={handleSave}>
          <Card className="border-gray-100 shadow-sm">
            <CardHeader className="bg-gray-50/50 border-b border-gray-100 pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <UserCircle className="h-5 w-5 text-[#116B3A]" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Full Name" />
                </div>
                
                <div className="space-y-2">
                  <Label>Mobile Number</Label>
                  <Input value={mobileNumber} onChange={e => setMobileNumber(e.target.value)} placeholder="Mobile Number" />
                </div>
                
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={user?.email || ""} disabled className="bg-gray-50 text-gray-500" />
                </div>
                <div className="space-y-2">
                  <Label>Preferred Language</Label>
                  <select 
                    value={preferredLanguage}
                    onChange={e => setPreferredLanguage(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    <option value="English">English</option>
                    <option value="Kannada">Kannada</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-100 shadow-sm mt-6">
            <CardHeader className="bg-gray-50/50 border-b border-gray-100 pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[#116B3A]" />
                Farm Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                <div className="space-y-2">
                  <Label>Location (City/Region)</Label>
                  <Input 
                    required 
                    value={location} 
                    onChange={e => setLocation(e.target.value)} 
                    placeholder="E.g., Ujire"
                  />
                </div>

                <div className="space-y-2">
                  <Label>State</Label>
                  <Input value={state} onChange={e => setState(e.target.value)} placeholder="State" />
                </div>

                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input value={address} onChange={e => setAddress(e.target.value)} placeholder="Address" />
                </div>

                <div className="space-y-2 md:col-span-2 border-t pt-4 mt-2">
                  <h4 className="font-medium flex items-center gap-2 mb-4 text-gray-700">
                    <Sprout className="h-4 w-4" /> Agricultural Profile
                  </h4>
                </div>

                <div className="space-y-2">
                  <Label>Primary Crop</Label>
                  <select 
                    value={cropType}
                    onChange={e => setCropType(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="Arecanut">Arecanut</option>
                    <option value="Paddy">Paddy</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Farm Size (Acres)</Label>
                  <Input 
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={farmSize}
                    onChange={e => setFarmSize(e.target.value)}
                  />
                </div>
              </div>
              
              <div className="pt-6 flex justify-end">
                <Button type="submit" disabled={isSaving} className="gap-2 bg-[#116B3A] hover:bg-[#2E8B57]">
                  <Save className="h-4 w-4" />
                  {isSaving ? "Saving..." : "Save Profile"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </DashboardLayout>
  )
}
