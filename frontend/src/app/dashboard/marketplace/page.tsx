"use client"

import React, { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Label } from "@/components/ui/Label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs"
import { Store, MapPin, Edit, Trash2, Send, Clock, CheckCircle2, MessageSquare, Image as ImageIcon, X } from "lucide-react"
import { useAuthStore } from "@/store/auth"
import { getMarketplaceImageUrl } from "@/lib/utils"
import { fetchApi } from "@/lib/api"
import Link from "next/link"

export default function MarketplacePage() {
  const { token, user } = useAuthStore()
  const [activeTab, setActiveTab] = useState("sell")
  
  // Market Listings
  const [myListings, setMyListings] = useState<any[]>([])
  const [enquiries, setEnquiries] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")

  // Profile data
  const [profile, setProfile] = useState<any>(null)
  const [profileStatus, setProfileStatus] = useState<'loading' | 'loaded' | 'no_profile' | 'error'>('loading')

  // Form State
  const [cropType, setCropType] = useState("Arecanut")
  const [variety, setVariety] = useState("Common")
  const [quantity, setQuantity] = useState("")
  const [unit, setUnit] = useState("Quintals")
  const [location, setLocation] = useState("")
  const [askingPrice, setAskingPrice] = useState("")
  const [deliveryChargePayer, setDeliveryChargePayer] = useState("FARMER")
  const [description, setDescription] = useState("")
  
  // Image Upload State
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Messages state
  const [replyMessage, setReplyMessage] = useState("")
  const [replyEnquiryId, setReplyEnquiryId] = useState<number | null>(null)

  useEffect(() => {
    if (activeTab === "sell") fetchProfile()
    if (activeTab === "my-listings") fetchMyListings()
    if (activeTab === "enquiries") fetchEnquiries()
  }, [activeTab])

  const fetchProfile = async () => {
    setProfileStatus('loading')
    try {
      const data = await fetchApi("/api/profile/me")
      setProfile(data)
      setProfileStatus('loaded')
      if (data?.location) setLocation(data.location)
    } catch (e: any) {
      console.error("Failed to load profile", e)
      if (e.message?.includes('404') || e.message?.includes('not found') || e.message?.toLowerCase().includes('not found')) {
        setProfileStatus('no_profile')
      } else {
        setProfileStatus('error')
      }
    }
  }

  const fetchMyListings = async () => {
    setIsLoading(true)
    try {
      const data = await fetchApi("/api/marketplace/listings/me")
      setMyListings(data)
    } catch (err) {
      setError("Unable to load your listings.")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchEnquiries = async () => {
    setIsLoading(true)
    try {
      const data = await fetchApi("/api/marketplace/enquiries")
      setEnquiries(data)
    } catch (err) {
      setError("Unable to load enquiries.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setSelectedImage(file)
      setImagePreview(URL.createObjectURL(file))
    }
  }

  const removeImage = () => {
    setSelectedImage(null)
    setImagePreview(null)
  }

  const uploadImage = async (): Promise<string | null> => {
    if (!selectedImage) return null
    const formData = new FormData()
    formData.append("file", selectedImage)
    
    try {
      const data = await fetchApi("/api/marketplace/upload-image", {
        method: "POST",
        body: formData
      })
      return data.image_url
    } catch (e) {
      console.error("Upload error", e)
    }
    return null
  }

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile || !profile.mobile_number) {
      alert("Please complete your profile (My Farm) and add your mobile number before listing.")
      return
    }
    setIsSubmitting(true)
    try {
      let uploadedUrl = null
      if (selectedImage) {
        uploadedUrl = await uploadImage()
      }
      
      await fetchApi("/api/marketplace/listings", {
        method: "POST",
        body: JSON.stringify({
          crop_type: cropType,
          variety: variety,
          quantity: parseFloat(quantity),
          unit,
          location,
          asking_price: parseFloat(askingPrice),
          delivery_charge_payer: deliveryChargePayer,
          description,
          image_url: uploadedUrl
        })
      })

        setCropType("Arecanut")
        setVariety("Common")
        setQuantity("")
        setUnit("Quintals")
        setLocation(profile?.location || "")
        setAskingPrice("")
        setDescription("")
        setDeliveryChargePayer("FARMER")
        removeImage()
        setActiveTab("my-listings")
    } catch (error) {
      console.error("Create listing error", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteListing = async (id: number) => {
    if(!confirm("Delete this listing?")) return
    try {
      await fetchApi(`/api/marketplace/listings/${id}`, {
        method: "DELETE"
      })
      fetchMyListings()
    } catch (e) {
      console.error(e)
    }
  }

  const handleEnquiryAction = async (enquiryId: number, action: 'accept' | 'reject') => {
    try {
      await fetchApi(`/api/marketplace/enquiries/${enquiryId}/${action}`, {
        method: "POST"
      })
      fetchEnquiries()
    } catch (e) {
      console.error(e)
    }
  }

  const handleReply = async (enquiryId: number) => {
    if (!replyMessage.trim()) return
    try {
      await fetchApi(`/api/marketplace/enquiries/${enquiryId}/reply`, {
        method: "POST",
        body: JSON.stringify({ message: replyMessage })
      })
      setReplyMessage("")
      setReplyEnquiryId(null)
      fetchEnquiries()
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Crop Marketplace</h1>
          <p className="text-gray-500">Connect directly with buyers and get the best price for your produce.</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3 bg-white shadow-sm border">
            <TabsTrigger value="sell" className="data-[state=active]:bg-[#116B3A] data-[state=active]:text-white rounded-md transition-all">Sell</TabsTrigger>
            <TabsTrigger value="my-listings" className="data-[state=active]:bg-[#116B3A] data-[state=active]:text-white rounded-md transition-all">My Listings</TabsTrigger>
            <TabsTrigger value="enquiries" className="data-[state=active]:bg-[#116B3A] data-[state=active]:text-white rounded-md transition-all">Enquiries</TabsTrigger>
          </TabsList>

          <TabsContent value="sell" className="mt-6">
            {profileStatus === 'loading' ? (
              <div className="flex items-center justify-center h-40">
                <div className="animate-spin h-8 w-8 border-4 border-[#116B3A] border-t-transparent rounded-full"></div>
              </div>
            ) : profileStatus === 'error' ? (
              <Card className="max-w-2xl mx-auto border-red-200 bg-red-50 shadow-sm">
                <CardContent className="p-6 text-center">
                  <h3 className="text-lg font-bold text-red-800 mb-2">Error</h3>
                  <p className="text-red-700 mb-4">Unable to connect to the farmer profile service. Please try again.</p>
                  <Button onClick={fetchProfile} className="bg-red-600 hover:bg-red-700 text-white">Retry</Button>
                </CardContent>
              </Card>
            ) : profileStatus === 'no_profile' || (profileStatus === 'loaded' && (!profile || !profile.mobile_number)) ? (
              <Card className="max-w-2xl mx-auto border-amber-200 bg-amber-50 shadow-sm">
                <CardContent className="p-6 text-center">
                  <h3 className="text-lg font-bold text-amber-800 mb-2">Profile Incomplete</h3>
                  <p className="text-amber-700 mb-4">Please add your mobile number before creating a listing.</p>
                  <Link href="/dashboard/profile">
                    <Button className="bg-amber-600 hover:bg-amber-700 text-white">Go to My Farm Profile</Button>
                  </Link>
                </CardContent>
              </Card>
            ) : profileStatus === 'loaded' && profile && profile.mobile_number ? (
            <Card className="max-w-2xl mx-auto shadow-sm border-gray-200">
              <CardHeader>
                <CardTitle>Create Crop Listing</CardTitle>
                <CardDescription>Enter details about the crop you want to sell.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateListing} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="cropType">Crop</Label>
                      <select id="cropType" value={cropType} onChange={e => setCropType(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50" required>
                        <option value="Arecanut">Arecanut</option>
                        <option value="Paddy">Paddy</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="variety">Variety</Label>
                      <Input id="variety" value={variety} onChange={e => setVariety(e.target.value)} placeholder="e.g. Rashi, Red Matta" required />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2 col-span-1">
                      <Label htmlFor="quantity">Quantity</Label>
                      <Input id="quantity" type="number" min="0.1" step="0.1" value={quantity} onChange={e => setQuantity(e.target.value)} required />
                    </div>
                    <div className="space-y-2 col-span-1">
                      <Label htmlFor="unit">Unit</Label>
                      <select id="unit" value={unit} onChange={e => setUnit(e.target.value)} disabled className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
                        <option value="Quintals">Quintals</option>
                      </select>
                    </div>
                    <div className="space-y-2 col-span-1">
                      <Label htmlFor="price">Expected Price (₹)</Label>
                      <Input id="price" type="number" min="1" value={askingPrice} onChange={e => setAskingPrice(e.target.value)} required />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="location">Location</Label>
                      <Input id="location" value={location} onChange={e => setLocation(e.target.value)} placeholder="e.g. Ujire" required />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-md border border-gray-100">
                    <div className="space-y-1">
                      <Label className="text-gray-500 text-xs">Farmer Name</Label>
                      <p className="font-medium">{profile?.full_name}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-gray-500 text-xs">Mobile Number</Label>
                      <p className="font-medium">{profile?.mobile_number}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label>Delivery Charges</Label>
                    <div className="flex gap-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="deliveryCharge" value="FARMER" checked={deliveryChargePayer === 'FARMER'} onChange={() => setDeliveryChargePayer('FARMER')} className="text-[#116B3A] focus:ring-[#116B3A]" />
                        <span className="text-sm font-medium">Farmer will pay</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="deliveryCharge" value="BUYER" checked={deliveryChargePayer === 'BUYER'} onChange={() => setDeliveryChargePayer('BUYER')} className="text-[#116B3A] focus:ring-[#116B3A]" />
                        <span className="text-sm font-medium">Buyer will pay</span>
                      </label>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Crop Image Upload (Optional)</Label>
                    {imagePreview ? (
                      <div className="relative w-full h-48 rounded-lg overflow-hidden border border-gray-200 group">
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Button type="button" variant="destructive" onClick={removeImage} className="gap-2">
                            <X className="h-4 w-4" /> Remove Image
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-[#116B3A]/30 rounded-lg cursor-pointer bg-[#EAF7EF]/30 hover:bg-[#EAF7EF]/50 transition-colors">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <ImageIcon className="w-10 h-10 mb-3 text-[#116B3A]/50" />
                          <p className="mb-1 text-sm font-semibold text-gray-700">Click to upload crop image</p>
                          <p className="text-xs text-gray-500">JPG, JPEG, PNG, WebP supported</p>
                        </div>
                        <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                      </label>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="desc">Description (Optional)</Label>
                    <textarea 
                      id="desc" 
                      value={description} 
                      onChange={e => setDescription(e.target.value)} 
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" 
                      placeholder="Add any details about quality, moisture content, etc."
                    />
                  </div>
                  
                  <Button type="submit" className="w-full bg-[#116B3A] hover:bg-[#2E8B57] text-white" disabled={isSubmitting}>
                    {isSubmitting ? "Creating Listing..." : "Create Listing"}
                  </Button>
                </form>
              </CardContent>
            </Card>
            ) : null}
          </TabsContent>

          <TabsContent value="my-listings" className="mt-6">
            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <div className="animate-spin h-8 w-8 border-4 border-[#116B3A] border-t-transparent rounded-full"></div>
              </div>
            ) : myListings.length === 0 ? (
              <div className="text-center bg-white p-12 rounded-xl shadow-sm border border-gray-100">
                <Store className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-gray-900">You haven't created any listings.</h3>
                <Button onClick={() => setActiveTab("sell")} className="mt-4 bg-[#116B3A] hover:bg-[#2E8B57] text-white">Create Listing</Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myListings.map(l => (
                  <Card key={l.id} className="overflow-hidden shadow-sm border-gray-200 hover:shadow-md transition-shadow">
                    <div className="w-full h-40 bg-gray-100 relative">
                      {l.image_url ? (
                          <img 
                            src={getMarketplaceImageUrl(l.image_url)} 
                            alt={l.crop_type} 
                            className="w-full h-full object-cover" 
                          />
                      ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-200 text-gray-400">
                            <ImageIcon className="h-10 w-10" />
                          </div>
                      )}
                      <div className="absolute top-2 right-2 px-2 py-1 bg-white/90 rounded text-xs font-bold text-[#116B3A] uppercase tracking-wider backdrop-blur-sm shadow-sm">{l.status}</div>
                    </div>
                    <CardContent className="p-4">
                      <h3 className="text-lg font-bold text-gray-900">{l.crop_type} ({l.variety || 'Common'})</h3>
                      <div className="space-y-1.5 mt-2 text-sm text-gray-600">
                        <p className="flex justify-between"><span>Quantity:</span> <span className="font-medium text-gray-900">{l.quantity} {l.unit}</span></p>
                        <p className="flex justify-between"><span>Expected Price:</span> <span className="font-bold text-[#116B3A]">₹{l.asking_price.toLocaleString()} / {l.unit}</span></p>
                        <p className="flex justify-between"><span>Location:</span> <span className="flex items-center gap-1 font-medium text-gray-900"><MapPin className="h-3.5 w-3.5 text-gray-400"/> {l.location}</span></p>
                        <p className="flex justify-between border-t pt-1.5 mt-1"><span>Delivery:</span> <span className="font-medium">{l.delivery_charge_payer === 'FARMER' ? 'Farmer pays' : 'Buyer pays'}</span></p>
                      </div>
                    </CardContent>
                    <CardFooter className="p-3 bg-gray-50 border-t flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleDeleteListing(l.id)} className="flex-1 text-red-600 border-red-200 hover:text-red-700 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5 mr-1" /> Delete</Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="enquiries" className="mt-6">
            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <div className="animate-spin h-8 w-8 border-4 border-[#116B3A] border-t-transparent rounded-full"></div>
              </div>
            ) : enquiries.length === 0 ? (
              <div className="text-center bg-white p-12 rounded-xl shadow-sm border border-gray-100">
                <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-gray-900">No enquiries received yet.</h3>
              </div>
            ) : (
              <div className="space-y-4">
                {enquiries.map(enq => (
                  <Card key={enq.id} className="shadow-sm overflow-hidden">
                    <CardContent className="p-0">
                      <div className="flex flex-col md:flex-row">
                        <div className="p-5 md:w-1/3 bg-gray-50 border-r border-gray-100">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="px-2 py-0.5 rounded text-xs font-semibold bg-[#EAF7EF] text-[#116B3A] uppercase tracking-wider">{enq.status}</span>
                            <span className="text-xs text-gray-500">{new Date(enq.created_at).toLocaleDateString()}</span>
                          </div>
                          <h4 className="font-bold text-gray-900 text-lg mb-1">{enq.listing_crop}</h4>
                          <div className="text-sm text-gray-600 space-y-1">
                            <p>Listing Expected Price: ₹{enq.listing_asking_price}</p>
                            <p>Delivery: {enq.listing_delivery_charge_payer === 'FARMER' ? 'Farmer pays' : 'Buyer pays'}</p>
                          </div>
                          
                          <div className="mt-4 pt-4 border-t border-gray-200">
                            <h5 className="font-semibold text-gray-800 mb-1">Buyer Details</h5>
                            <p className="text-sm font-medium">{enq.buyer_name}</p>
                            {enq.buyer_phone && <p className="text-sm text-gray-600">{enq.buyer_phone}</p>}
                          </div>
                        </div>

                        <div className="p-5 md:w-2/3 flex flex-col">
                          <div className="flex-1 bg-white rounded-md border border-gray-200 overflow-hidden flex flex-col h-[300px]">
                            <div className="bg-gray-50 px-4 py-2 border-b border-gray-200 font-semibold text-sm text-gray-700">
                              Conversation ({enq.quantity ? `${enq.quantity} Qtl requested` : ''})
                            </div>
                            
                            <div className="flex-1 p-4 overflow-y-auto space-y-3">
                              <div className="flex justify-start">
                                <div className="bg-gray-100 rounded-lg rounded-tl-none px-4 py-2 max-w-[80%]">
                                  <p className="text-xs font-bold text-gray-700 mb-1">Buyer</p>
                                  <p className="text-sm text-gray-800">{enq.message}</p>
                                </div>
                              </div>
                              
                              {enq.messages && enq.messages.map((msg: any) => (
                                <div key={msg.id} className={`flex ${msg.sender_role === 'farmer' ? 'justify-end' : 'justify-start'}`}>
                                  <div className={`${msg.sender_role === 'farmer' ? 'bg-[#116B3A] text-white rounded-tr-none' : 'bg-gray-100 text-gray-800 rounded-tl-none'} rounded-lg px-4 py-2 max-w-[80%]`}>
                                    <p className={`text-xs font-bold mb-1 ${msg.sender_role === 'farmer' ? 'text-green-100' : 'text-gray-700'}`}>
                                      {msg.sender_role === 'farmer' ? 'You' : 'Buyer'}
                                    </p>
                                    <p className="text-sm">{msg.message}</p>
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="p-3 border-t border-gray-200 bg-white">
                              {enq.status === 'Pending' ? (
                                <div className="flex gap-2 justify-end">
                                  <Button size="sm" onClick={() => handleEnquiryAction(enq.id, 'accept')} className="bg-[#116B3A] hover:bg-[#2E8B57] text-white"><CheckCircle2 className="h-4 w-4 mr-1" /> Accept Enquiry</Button>
                                  <Button size="sm" variant="outline" onClick={() => handleEnquiryAction(enq.id, 'reject')} className="text-red-600 border-red-200 hover:bg-red-50"><X className="h-4 w-4 mr-1" /> Reject</Button>
                                </div>
                              ) : enq.status !== 'Rejected' ? (
                                <div className="flex gap-2">
                                  <Input 
                                    value={replyEnquiryId === enq.id ? replyMessage : ""} 
                                    onChange={(e) => {
                                      setReplyEnquiryId(enq.id)
                                      setReplyMessage(e.target.value)
                                    }}
                                    placeholder="Type your reply..." 
                                    className="flex-1"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleReply(enq.id)
                                    }}
                                  />
                                  <Button onClick={() => handleReply(enq.id)} className="bg-[#116B3A] hover:bg-[#2E8B57] text-white">
                                    <Send className="h-4 w-4" />
                                  </Button>
                                </div>
                              ) : (
                                <p className="text-sm text-center text-red-500 font-medium">This enquiry was rejected.</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
