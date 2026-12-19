import * as React from "react";

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "success" | "warning" | "error" | "info" | "outline" | "secondary" | "destructive";
}

export const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className = "", variant = "default", ...props }, ref) => {
    const baseStyles = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-astra-primary";
    
    const variants = {
      default: "bg-astra-primary text-white",
      success: "bg-success text-white",
      warning: "bg-warning text-white",
      error: "bg-error text-white",
      destructive: "bg-error text-white",
      info: "bg-info text-white",
      outline: "text-primary border border-border",
      secondary: "bg-secondary text-white",
    };

    return (
      <div
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${className}`}
        {...props}
      />
    );
  }
);
Badge.displayName = "Badge";
