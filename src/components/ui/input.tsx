import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex min-h-[44px] h-11 w-full rounded-xl border border-[#F0D8D6] bg-white px-3.5 py-2 text-base sm:text-sm text-[#292323] placeholder:text-[#8C7777]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C77D83] focus-visible:border-[#C77D83] disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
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
