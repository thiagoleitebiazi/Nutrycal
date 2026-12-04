import * as React from "react"
import { cn } from "@/lib/utils"
const Image = React.forwardRef(({ src, fittingType = "fill", className, ...props }, ref) => (
  <img ref={ref} src={src} className={cn("object-cover", fittingType === "fit" && "object-contain", className)} {...props} />
));
Image.displayName = "Image";
export { Image };
