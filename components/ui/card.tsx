import * as React from "react"
import { cn } from "cn"

interface CardProps extends React.ComponentProps<"div"> {
  variant?: "tactile" | "subtle" | "dark" | "plain";
}

function Card({
  className,
  variant = "tactile",
  ...props
}: CardProps) {
  const variantClasses = {
    tactile:
      "rounded-2xl border-2 border-black bg-white shadow-sm transition-all duration-300",
    subtle:
      "rounded-2xl border border-gray-200 bg-white/90 shadow-xs backdrop-blur-sm",
    dark:
      "rounded-2xl border border-gray-800 bg-[#0b131e] text-white shadow-xl",
    plain:
      "rounded-2xl border border-gray-100 bg-card text-card-foreground ring-1 ring-foreground/10",
  }[variant];

  return (
    <div
      className={cn(
        "flex flex-col justify-between h-full gap-6 overflow-hidden py-6 text-sm text-card-foreground",
        variantClasses,
        className
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "grid auto-rows-min items-start gap-2 rounded-t-xl px-6 [.border-b]:pb-6",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("font-heading text-base font-semibold text-gray-900 leading-snug", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("text-sm text-gray-600 font-light leading-relaxed", className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("px-6 flex-1 flex flex-col", className)}
      {...props}
    />
  )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex items-center rounded-b-xl px-6 mt-auto pt-3 [.border-t]:pt-6",
        className
      )}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardDescription,
  CardContent,
}
