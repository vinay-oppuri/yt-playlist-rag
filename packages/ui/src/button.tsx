"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./lib/utils";

const buttonVariants = cva("ui-btn", {
  variants: {
    variant: {
      default: "ui-btn--default",
      secondary: "ui-btn--secondary",
      outline: "ui-btn--outline",
      ghost: "ui-btn--ghost",
      destructive: "ui-btn--destructive",
    },
    size: {
      default: "ui-btn--size-default",
      sm: "ui-btn--size-sm",
      lg: "ui-btn--size-lg",
      icon: "ui-btn--size-icon",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
