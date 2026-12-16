import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-xl border border-[#E7E0EE] bg-[#F3EFF8]/45 px-3.5 py-2.5 text-sm text-[#201A25] placeholder:text-[#6F6875]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F3FA5] focus-visible:bg-white disabled:cursor-not-allowed disabled:opacity-50 transition-colors",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";

export { Textarea };
