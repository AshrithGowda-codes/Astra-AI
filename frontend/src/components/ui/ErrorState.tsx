import React from "react"
import { AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "./Button"

export function ErrorState({ 
  className, 
  title = "Something went wrong",
  description = "An error occurred while loading this content.",
  onRetry
}: { 
  className?: string; 
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center p-8 text-center border rounded-lg bg-red-50/50 border-red-100", className)}>
      <div className="bg-red-100 p-3 rounded-full mb-3">
        <AlertTriangle className="h-6 w-6 text-red-600" />
      </div>
      <h3 className="text-base font-semibold text-red-900">{title}</h3>
      <p className="text-sm text-red-700 mt-1 mb-4">{description}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="border-red-200 text-red-700 hover:bg-red-100">
          Try Again
        </Button>
      )}
    </div>
  )
}
