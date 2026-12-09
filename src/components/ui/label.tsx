import * as React from "react";
import { cn } from "@/lib/utils";

const Label = React.forwardRef<HTMLLabelElement, React.LabelHTMLAttributes<HTMLLabelElement>>(
  ({ className, ...props }, ref) => (
    <label ref={ref} className={cn("text-[14px] font-semibold leading-5 tracking-[0.1px] text-on-surface", className)} {...props} />
  ),
);
Label.displayName = "Label";

export { Label };
