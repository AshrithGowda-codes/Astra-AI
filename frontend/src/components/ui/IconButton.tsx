import * as React from "react";

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className = "", variant = "ghost", size = "md", ...props }, ref) => {
    const baseStyles = "inline-flex items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-astra-primary disabled:opacity-50 disabled:pointer-events-none";
    
    const variants = {
      primary: "bg-astra-primary text-white hover:bg-astra-dark",
      secondary: "bg-secondary text-white hover:bg-opacity-80",
      outline: "border border-border text-primary hover:bg-background/50",
      ghost: "hover:bg-background/80 text-primary",
    };
    
    const sizes = {
      sm: "h-8 w-8",
      md: "h-10 w-10",
      lg: "h-12 w-12",
    };

    return (
      <button
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      />
    );
  }
);
IconButton.displayName = "IconButton";
