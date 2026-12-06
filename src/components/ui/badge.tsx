import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-semibold leading-4 border",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-on-primary",
        secondary: "border-outline-variant bg-surface-container-high text-on-surface-variant",
        outline: "border-outline-variant bg-surface-container-lowest text-on-surface-variant",
        success: "border-[#86EFAC] bg-success-container text-on-success-container",
        warning: "border-[#FCD34D] bg-warning-container text-on-warning-container",
        muted: "border-outline-variant bg-surface-container text-on-surface-variant",
        danger: "border-[#FECACA] bg-error-container text-on-error-container",
      },
    },
    defaultVariants: { variant: "secondary" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
