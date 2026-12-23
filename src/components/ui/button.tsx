import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C77D83] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#DFA6A5] text-white hover:bg-[#C77D83] shadow-[0_6px_18px_-6px_rgba(199,125,131,0.45)] hover:shadow-[0_10px_24px_-8px_rgba(199,125,131,0.55)]",
        destructive: "bg-red-700 text-white hover:bg-red-800",
        outline:
          "border border-[#F0D8D6] bg-white hover:bg-[#F8E8E6]/65 text-[#292323] hover:border-[#DFA6A5]",
        secondary: "bg-[#F8E8E6] text-[#292323] hover:bg-[#F0D8D6]",
        ghost: "hover:bg-[#F8E8E6]/70 text-[#292323]",
        link: "text-[#C77D83] underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-[44px] h-11 sm:h-10 sm:min-h-[40px] px-5 py-2",
        sm: "min-h-[44px] sm:min-h-[36px] h-11 sm:h-9 rounded-lg px-3.5 text-xs",
        lg: "min-h-[48px] h-12 rounded-2xl px-7 text-sm sm:text-base",
        icon: "h-11 w-11 sm:h-9 sm:w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
