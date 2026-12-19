"use client"

import React, { useState, useEffect } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { useAuthStore } from "@/store/auth"
import { Card, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { MessageSquare, Activity, Send, Phone, MapPin, CheckCircle, Clock, AlertCircle, RefreshCw } from "lucide-react"
import { fetchApi } from "@/lib/api"

export default function MyEnquiriesPage() {
  const { token, user } = useAuthStore()
  const [enquiries, setEnquiries] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<string>("All")
  const [isRefreshing, setIsRefreshing] = useState(false)

  const [replyMessage, setReplyMessage] = useState("")
  const [replyEnquiryId, setReplyEnquiryId] = useState<number | null>(null)
  const [isSendingReply, setIsSendingReply] = useState(false)

  useEffect(() => {
    if (!token) return
    fetchEnquiries()
  }, [token])

  const fetchEnquiries = async (showLoading = true) => {
    if (showLoading) setIsLoading(true)
    setIsRefreshing(true)
    try {
      const data = await fetchApi("/api/marketplace/enquiries")
      setEnquiries(Array.isArray(data) ? data : [])
    } catch (e) {
      console.error("Failed to fetch enquiries:", e)
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  const handleReply = async (enquiryId: number) => {
    if (!replyMessage.trim() || isSendingReply) return
    setIsSendingReply(true)
    try {
      await fetchApi(`/api/marketplace/enquiries/${enquiryId}/reply`, {
        method: "POST",
        body: JSON.stringify({ message: replyMessage.trim() })
      })
      setReplyMessage("")
      setReplyEnquiryId(null)
      fetchEnquiries(false)
    } catch (e: any) {
      alert("Failed to send message: " + (e.message || "Unknown error"))
    } finally {
      setIsSendingReply(false)
    }
  }

  const filteredEnquiries = enquiries.filter(e => {
    if (filterStatus === "All") return true
    return (e.status || "").toLowerCase() === filterStatus.toLowerCase()
  })

  return (
    <DashboardLayout allowedRoles={["buyer", "admin"]}>
      <div className="space-y-6 pb-12 max-w-4xl mx-auto">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Crop Enquiries</h1>
            <p className="text-sm text-gray-500 mt-1">
              Direct negotiations and messages with farmers. Phone contacts are visible once accepted.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="text-xs border border-gray-200 rounded-lg px-3 py-2 bg-white outline-none focus:border-[#116B3A]"
            >
              <option value="All">All Enquiries ({enquiries.length})</option>
              <option value="Pending">Pending</option>
              <option value="Accepted">Accepted</option>
              <option value="Replied">Replied</option>
              <option value="Rejected">Rejected</option>
            </select>
            <Button
              onClick={() => fetchEnquiries(false)}
              variant="outline"
              disabled={isRefreshing}
              className="text-xs h-9 px-3 border-gray-200 text-gray-700 hover:bg-gray-50 flex items-center gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* ENQUIRIES LIST */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-16 text-gray-500">
            <Activity className="h-8 w-8 text-[#116B3A] animate-spin mb-3" />
            <p className="text-sm">Loading your enquiry conversations...</p>
          </div>
        ) : filteredEnquiries.length === 0 ? (
          <Card className="border-dashed bg-white text-center p-16 shadow-sm">
            <MessageSquare className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-base font-semibold text-gray-800 mb-1">No enquiries found</h3>
            <p className="text-xs text-gray-500">
              {filterStatus === "All" 
                ? "You haven't initiated any crop enquiries yet. Browse listings to connect with farmers." 
                : `No enquiries with status "${filterStatus}".`}
            </p>
          </Card>
        ) : (
          <div className="space-y-5">
            {filteredEnquiries.map(enq => (
              <Card key={enq.id} className="shadow-sm overflow-hidden border-gray-200 bg-white">
                <CardContent className="p-0">
                  <div className="flex flex-col md:flex-row">
                    {/* LEFT SIDE: LISTING & FARMER CONTEXT */}
                    <div className="p-5 md:w-2/5 bg-gray-50/70 border-b md:border-b-0 md:border-r border-gray-100 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            enq.status === 'Accepted' ? 'bg-green-100 text-green-800 border border-green-200' :
                            enq.status === 'Rejected' ? 'bg-red-100 text-red-800 border border-red-200' :
                            enq.status === 'Replied' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                            'bg-yellow-100 text-yellow-800 border border-yellow-200'
                          }`}>
                            {enq.status}
                          </span>
                          <span className="text-[11px] text-gray-400">
                            {new Date(enq.created_at).toLocaleDateString()}
                          </span>
                        </div>

                        <h4 className="font-bold text-gray-900 text-base mb-1">{enq.listing_crop}</h4>
                        
                        <div className="text-xs text-gray-600 space-y-1.5 mt-2 bg-white p-2.5 rounded border border-gray-100">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Listing Price:</span>
                            <span className="font-semibold text-gray-900">₹{enq.listing_asking_price?.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Your Offer:</span>
                            <span className="font-bold text-[#116B3A]">
                              ₹{enq.proposed_price ? enq.proposed_price.toLocaleString() : enq.listing_asking_price?.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Requested Qty:</span>
                            <span className="font-semibold text-gray-900">{enq.quantity} Qtl</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Delivery Term:</span>
                            <span className="font-medium text-gray-700">
                              {enq.listing_delivery_charge_payer === 'FARMER' ? 'Paid by Farmer' : 'Paid by Buyer'}
                            </span>
                          </div>
                        </div>

                        {/* Farmer Details */}
                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <h5 className="font-semibold text-xs text-gray-700 mb-1.5">Farmer Profile</h5>
                          <p className="text-xs font-bold text-gray-900">{enq.farmer_name || "Verified Farmer"}</p>
                          {enq.farmer_location && (
                            <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="h-3 w-3 text-gray-400" /> {enq.farmer_location}
                            </p>
                          )}
                          
                          {enq.status === 'Accepted' || enq.status === 'Replied' || enq.status === 'Completed' ? (
                            <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-xs text-green-900 flex items-center gap-2">
                              <Phone className="h-3.5 w-3.5 text-green-600 shrink-0" />
                              <span className="font-bold">{enq.farmer_phone || "Contact not provided"}</span>
                            </div>
                          ) : (
                            <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded border border-amber-200 mt-2">
                              Farmer direct phone number will be unlocked once your enquiry is accepted.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* RIGHT SIDE: CONVERSATION THREAD */}
                    <div className="p-4 md:w-3/5 flex flex-col justify-between">
                      <div className="flex-1 bg-gray-50/50 rounded-lg border border-gray-200 overflow-hidden flex flex-col h-[320px]">
                        <div className="bg-white px-3.5 py-2 border-b border-gray-200 flex justify-between items-center text-xs text-gray-600 font-semibold">
                          <span>Negotiation Thread</span>
                          <span className="text-gray-400 font-normal">Enquiry #{enq.id}</span>
                        </div>
                        
                        {/* Messages List */}
                        <div className="flex-1 p-3.5 overflow-y-auto space-y-3">
                          {/* Initial Enquiry Message */}
                          <div className="flex justify-end">
                            <div className="bg-[#116B3A] text-white rounded-xl rounded-tr-none px-3.5 py-2 max-w-[85%] shadow-sm">
                              <div className="flex justify-between items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold text-green-100">You (Initial Offer)</span>
                                <span className="text-[9px] text-green-200">{new Date(enq.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                              <p className="text-xs leading-relaxed">{enq.message}</p>
                            </div>
                          </div>
                          
                          {/* Follow-up / Replies */}
                          {enq.messages && enq.messages.map((msg: any) => {
                            const isMe = msg.sender_role === 'buyer'
                            return (
                              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                <div className={`rounded-xl px-3.5 py-2 max-w-[85%] shadow-sm ${
                                  isMe 
                                    ? 'bg-[#116B3A] text-white rounded-tr-none' 
                                    : 'bg-white text-gray-800 rounded-tl-none border border-gray-200'
                                }`}>
                                  <div className="flex justify-between items-center gap-2 mb-1">
                                    <span className={`text-[10px] font-bold ${isMe ? 'text-green-100' : 'text-gray-700'}`}>
                                      {isMe ? 'You' : (msg.sender_name || 'Farmer')}
                                    </span>
                                    <span className={`text-[9px] ${isMe ? 'text-green-200' : 'text-gray-400'}`}>
                                      {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                  <p className="text-xs leading-relaxed">{msg.message}</p>
                                </div>
                              </div>
                            )
                          })}
                        </div>

                        {/* Reply Input Bar */}
                        <div className="p-2.5 border-t border-gray-200 bg-white">
                          {enq.status !== 'Rejected' ? (
                            <div className="flex gap-2">
                              <Input 
                                value={replyEnquiryId === enq.id ? replyMessage : ""} 
                                onChange={(e) => {
                                  setReplyEnquiryId(enq.id)
                                  setReplyMessage(e.target.value)
                                }}
                                placeholder="Type a follow-up or negotiation reply..." 
                                className="flex-1 text-xs h-9 border-gray-200"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleReply(enq.id)
                                }}
                              />
                              <Button 
                                onClick={() => handleReply(enq.id)} 
                                disabled={isSendingReply || (replyEnquiryId === enq.id && !replyMessage.trim())}
                                className="bg-[#116B3A] hover:bg-[#0f5c32] text-white h-9 px-3 shrink-0"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <p className="text-xs text-center text-red-600 font-medium py-1">
                              This enquiry was closed/rejected by the farmer.
                            </p>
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
      </div>
    </DashboardLayout>
  )
}