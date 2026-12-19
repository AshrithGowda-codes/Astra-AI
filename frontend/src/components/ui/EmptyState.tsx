import React from "react"
import { SearchX } from "lucide-react"
import { cn } from "@/lib/utils"

export function EmptyState({ 
  className, 
  title = "No results found",
  description = "We couldn't find anything matching your search." 
}: { 
  className?: string; 
  title?: string;
  description?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-12 text-center", className)}>
      <div className="bg-muted p-4 rounded-full mb-4">
        <SearchX className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground mt-1 max-w-sm">{description}</p>
    </div>
  )
}
