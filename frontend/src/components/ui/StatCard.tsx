import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./Card";

export interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: React.ReactNode;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  className?: string;
}

export const StatCard = React.forwardRef<HTMLDivElement, StatCardProps>(
  ({ title, value, description, icon, trend, trendValue, className = "" }, ref) => {
    return (
      <Card ref={ref} className={className}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          {icon && <div className="text-muted-foreground">{icon}</div>}
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-primary">{value}</div>
          {(description || trendValue) && (
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              {trend === "up" && <span className="text-success">↑</span>}
              {trend === "down" && <span className="text-error">↓</span>}
              {trendValue && (
                <span
                  className={
                    trend === "up" ? "text-success" : trend === "down" ? "text-error" : ""
                  }
                >
                  {trendValue}
                </span>
              )}
              {description && <span>{description}</span>}
            </p>
          )}
        </CardContent>
      </Card>
    );
  }
);
StatCard.displayName = "StatCard";
