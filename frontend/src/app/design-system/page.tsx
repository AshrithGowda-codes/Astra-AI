import { Sidebar } from "@/components/layout/Sidebar"
import { TopNav } from "@/components/layout/TopNav"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { Badge } from "@/components/ui/Badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/Tabs"
import { Loading } from "@/components/ui/Loading"
import { EmptyState } from "@/components/ui/EmptyState"
import { ErrorState } from "@/components/ui/ErrorState"

export default function Home() {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col">
        <TopNav />
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-5xl mx-auto space-y-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">Design System</h1>
              <p className="text-muted-foreground">Preview of ASTRA AI reusable components.</p>
            </div>
            
            <section>
              <h2 className="text-xl font-semibold mb-4">Buttons</h2>
              <div className="flex flex-wrap gap-4">
                <Button>Default Button</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="danger">Danger</Button>
                <Button variant="ghost">Ghost</Button>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-4">Badges</h2>
              <div className="flex flex-wrap gap-4">
                <Badge>Active</Badge>
                <Badge variant="secondary">Pending</Badge>
                <Badge variant="outline">Draft</Badge>
                <Badge variant="destructive">Error</Badge>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-4">Form Inputs</h2>
              <div className="max-w-sm space-y-4">
                <Input placeholder="Enter crop name..." />
                <Input type="number" placeholder="Enter market price..." />
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-4">Tabs</h2>
              <Tabs>
                <TabsList>
                  <TabsTrigger active>Overview</TabsTrigger>
                  <TabsTrigger>Analytics</TabsTrigger>
                  <TabsTrigger>Reports</TabsTrigger>
                </TabsList>
              </Tabs>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-4">Cards</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Arecanut Price</CardTitle>
                    <CardDescription>Shimoga APMC Market</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-primary">₹ 42,500 <span className="text-sm font-normal text-muted-foreground">/ quintal</span></p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Paddy Crop Health</CardTitle>
                    <CardDescription>Field 1 - Healthy</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Badge variant="secondary" className="mb-2">No diseases detected</Badge>
                    <p className="text-sm text-muted-foreground">Last scanned: 2 hours ago</p>
                  </CardContent>
                </Card>
              </div>
            </section>

            <section>
              <h2 className="text-xl font-semibold mb-4">States</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="p-4">
                  <Loading />
                </Card>
                <Card className="p-4">
                  <EmptyState />
                </Card>
                <Card className="p-4">
                  <ErrorState />
                </Card>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  )
}
