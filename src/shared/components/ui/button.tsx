import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/shared/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-[color,background-color,border-color,box-shadow,filter] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-current",
  {
    variants: {
      variant: {
        default: "brand-cta-gradient !text-white hover:!text-white [&_svg]:!text-white",
        gradient: "brand-cta-gradient !text-white hover:!text-white [&_svg]:!text-white",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-border bg-background text-foreground shadow-sm hover:bg-muted hover:text-foreground",
        secondary:
          "border border-border bg-secondary text-secondary-foreground shadow-sm hover:bg-accent",
        ghost: "text-foreground hover:bg-muted hover:text-foreground",
        link: "h-auto min-h-0 p-0 text-foreground shadow-none hover:text-muted-foreground hover:no-underline",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-9 px-4 text-xs",
        lg: "h-11 px-8",
        icon: "size-10",
      },
    },
    compoundVariants: [
      {
        variant: "outline",
        class:
          "disabled:!opacity-100 disabled:cursor-not-allowed disabled:bg-background disabled:text-muted-foreground/70",
      },
      {
        variant: "gradient",
        class: "disabled:!opacity-100",
      },
      {
        variant: "link",
        class: "h-auto min-h-0 px-0 py-0",
      },
      {
        variant: "link",
        size: "sm",
        class: "text-xs",
      },
    ],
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
      <Comp className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props} />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

