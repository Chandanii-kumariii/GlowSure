import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-xl border border-[#E7E0EE] bg-[#F3EFF8]/45 px-3.5 py-2 text-sm text-[#201A25] placeholder:text-[#6F6875]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F3FA5] focus-visible:bg-white disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
