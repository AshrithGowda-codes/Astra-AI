"use client"

import React, { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { useAuthStore } from "@/store/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Users, Sprout, ShoppingCart, Activity, ShieldCheck, Server, AlertTriangle, LogOut } from "lucide-react"
import { fetchApi } from "@/lib/api"

export default function AdminDashboardPage() {
  const { token, user, logout } = useAuthStore()
  const [stats, setStats] = useState<any>(null)
  const [users, setUsers] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [userFilter, setUserFilter] = useState("")

  const fetchData = async () => {
    if (!token) return
    setIsLoading(true)
    try {
      const filterQuery = userFilter ? `?role=${userFilter}` : ""
      const [statsRes, usersRes] = await Promise.allSettled([
        fetchApi("/api/admin/stats"),
        fetchApi(`/api/admin/users${filterQuery}`)
      ])
      
      if (statsRes.status === 'fulfilled') setStats(statsRes.value)
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value)
    } catch (err) {
      console.error(err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [token, userFilter])

  const StatCard = ({ title, value, icon: Icon, colorClass }: any) => (
    <Card>
      <CardContent className="p-6 flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <h3 className="text-3xl font-bold">{value}</h3>
        </div>
        <div className={`h-12 w-12 rounded-full flex items-center justify-center ${colorClass}`}>
          <Icon className="h-6 w-6" />
        </div>
      </CardContent>
    </Card>
  )

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <div className="flex flex-col min-h-screen bg-muted/20">
        
        {/* Admin Header */}
        <header className="h-16 border-b bg-slate-900 text-slate-50 flex items-center justify-between px-6 sticky top-0 z-10">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-green-400" />
            <span className="font-bold text-xl">ASTRA Admin Portal</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm">Logged in as {user?.email}</span>
            <Button variant="outline" size="sm" onClick={logout} className="text-slate-900 gap-2 border-slate-700 bg-slate-100 hover:bg-slate-200">
              <LogOut className="h-4 w-4" /> Exit Admin
            </Button>
          </div>
        </header>

        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full space-y-8">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">System Overview</h1>
              <p className="text-muted-foreground mt-1">Manage users, listings, and monitor platform health.</p>
            </div>
            {stats && (
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium border ${stats.system_status.database_connected ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                {stats.system_status.database_connected ? <Server className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                Database: {stats.system_status.database_connected ? 'Connected' : 'Disconnected'}
              </div>
            )}
          </div>

          {isLoading && !stats ? (
             <div className="h-64 flex items-center justify-center">
               <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
             </div>
          ) : stats ? (
            <>
              {/* Analytics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard title="Total Users" value={stats.total_users} icon={Users} colorClass="bg-blue-100 text-blue-600" />
                <StatCard title="Total Farmers" value={stats.total_farmers} icon={Sprout} colorClass="bg-green-100 text-green-600" />
                <StatCard title="Total Buyers" value={stats.total_buyers} icon={ShoppingCart} colorClass="bg-purple-100 text-purple-600" />
                <StatCard title="Active Listings" value={stats.total_active_listings} icon={Activity} colorClass="bg-amber-100 text-amber-600" />
              </div>

              {/* User Management Section */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
                  <CardTitle>User Management</CardTitle>
                  <select 
                    className="h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                    value={userFilter}
                    onChange={e => setUserFilter(e.target.value)}
                  >
                    <option value="">All Roles</option>
                    <option value="farmer">Farmers</option>
                    <option value="buyer">Buyers</option>
                    <option value="admin">Admins</option>
                  </select>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
                        <tr>
                          <th className="px-6 py-4 font-medium">Name</th>
                          <th className="px-6 py-4 font-medium">Email</th>
                          <th className="px-6 py-4 font-medium">Role</th>
                          <th className="px-6 py-4 font-medium">Status</th>
                          <th className="px-6 py-4 font-medium">Joined Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {users.map(u => (
                          <tr key={u.id} className="hover:bg-muted/30">
                            <td className="px-6 py-4 font-medium">{u.full_name}</td>
                            <td className="px-6 py-4">{u.email}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                u.role === 'admin' ? 'bg-slate-800 text-slate-100' : 
                                u.role === 'farmer' ? 'bg-green-100 text-green-800' : 'bg-purple-100 text-purple-800'
                              }`}>
                                {u.role.toUpperCase()}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              {u.is_active ? 
                                <span className="text-green-600 font-medium">Active</span> : 
                                <span className="text-red-600 font-medium">Suspended</span>
                              }
                            </td>
                            <td className="px-6 py-4 text-muted-foreground">
                              {new Date(u.created_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                        {users.length === 0 && (
                          <tr>
                            <td colSpan={5} className="px-6 py-8 text-center text-muted-foreground">No users found.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {/* System Info */}
              <div className="text-xs text-muted-foreground text-right">
                System Status last checked: {new Date(stats.system_status.last_checked).toLocaleString()}
              </div>
            </>
          ) : null}

        </main>
      </div>
    </ProtectedRoute>
  )
}
