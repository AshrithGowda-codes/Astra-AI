"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { useAuthStore } from "@/store/auth"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card"
import { fetchApi } from "@/lib/api"

export default function OnboardingPage() {
  const router = useRouter()
  const { token, user } = useAuthStore()
  
  const [formData, setFormData] = useState({
    location: "",
    preferred_language: "English",
    farm_size_acres: "",
    crop_type: "Arecanut",
    crop_details: ""
  })
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setIsLoading(true)

    try {
      await fetchApi("/api/profile/me", {
        method: "POST",
        body: JSON.stringify({
          ...formData,
          farm_size_acres: parseFloat(formData.farm_size_acres)
        }),
      })

      router.push("/dashboard")
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <div className="min-h-screen bg-muted/30 py-12 px-4">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Complete Your Profile</CardTitle>
              <CardDescription>
                Welcome to ASTRA AI, {user?.full_name}! Tell us about your farm so we can provide personalized advisory.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {error && (
                  <div className="p-3 text-sm bg-red-100 text-red-900 rounded-md border border-red-200">
                    {error}
                  </div>
                )}
                
                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">Location (Village / District)</label>
                  <Input
                    name="location"
                    required
                    placeholder="E.g., Shimoga, Karnataka"
                    value={formData.location}
                    onChange={handleChange}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium leading-none">Preferred Language</label>
                    <select 
                      name="preferred_language"
                      className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                      value={formData.preferred_language}
                      onChange={handleChange}
                    >
                      <option value="English">English</option>
                      <option value="Kannada">Kannada</option>
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium leading-none">Primary Crop</label>
                    <select 
                      name="crop_type"
                      className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                      value={formData.crop_type}
                      onChange={handleChange}
                    >
                      <option value="Arecanut">Arecanut</option>
                      <option value="Paddy">Paddy</option>
                      <option value="Both">Both</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">Farm Size (Acres)</label>
                  <Input
                    name="farm_size_acres"
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    placeholder="E.g., 5.5"
                    value={formData.farm_size_acres}
                    onChange={handleChange}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium leading-none">Crop Details (Optional)</label>
                  <textarea
                    name="crop_details"
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                    placeholder="Any specific varieties, age of plants, or current issues?"
                    value={formData.crop_details}
                    onChange={handleChange}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Saving..." : "Save Profile & Continue"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </ProtectedRoute>
  )
}
