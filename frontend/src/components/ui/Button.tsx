import * as React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "default" | "danger" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", size = "md", ...props }, ref) => {
    const baseStyles = "inline-flex items-center justify-center rounded-md font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-astra-primary disabled:opacity-50 disabled:pointer-events-none";
    
    const variants = {
      primary: "bg-astra-primary text-white hover:bg-astra-dark",
      default: "bg-astra-primary text-white hover:bg-astra-dark",
      secondary: "bg-secondary text-white hover:bg-opacity-80",
      outline: "border border-border text-primary hover:bg-background/50",
      ghost: "hover:bg-background text-primary",
      danger: "bg-error text-white hover:bg-error/90",
      destructive: "bg-error text-white hover:bg-error/90",
      link: "underline-offset-4 hover:underline text-astra-primary",
    };
    
    const sizes = {
      sm: "h-8 px-3 text-sm",
      md: "h-10 px-4 py-2",
      lg: "h-12 px-8 text-lg",
      icon: "h-10 w-10",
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
Button.displayName = "Button";
