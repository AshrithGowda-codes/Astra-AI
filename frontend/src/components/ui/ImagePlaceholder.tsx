import * as React from "react";

export interface ImagePlaceholderProps extends React.HTMLAttributes<HTMLDivElement> {
  aspectRatio?: "square" | "video" | "wide" | "4:3";
  text?: string;
  icon?: React.ReactNode;
}

export const ImagePlaceholder = React.forwardRef<HTMLDivElement, ImagePlaceholderProps>(
  ({ className = "", aspectRatio = "video", text, icon, ...props }, ref) => {
    const aspectRatios = {
      square: "aspect-square",
      video: "aspect-video",
      wide: "aspect-[21/9]",
      "4:3": "aspect-[4/3]",
    };

    return (
      <div
        ref={ref}
        className={`flex flex-col items-center justify-center bg-background border border-dashed border-border rounded-lg text-muted ${aspectRatios[aspectRatio]} ${className}`}
        {...props}
      >
        {icon && <div className="mb-2">{icon}</div>}
        {text && <span className="text-sm font-medium">{text}</span>}
        {!icon && !text && <span className="text-sm font-medium">Image Placeholder</span>}
      </div>
    );
  }
);
ImagePlaceholder.displayName = "ImagePlaceholder";
