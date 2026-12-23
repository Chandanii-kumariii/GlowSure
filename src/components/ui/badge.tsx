import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "bg-[#DFA6A5] text-white",
        secondary: "bg-[#F8E8E6] text-[#C77D83]",
        outline: "border border-[#F0D8D6] text-[#292323] bg-white",
        warning: "bg-amber-100 text-amber-900",
        destructive: "bg-red-100 text-red-900",
        success: "bg-emerald-100 text-emerald-900",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
