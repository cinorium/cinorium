import { cn } from "@/lib/utils";

interface SpriteIconProps {
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

export function CheckCircle2({ className }: SpriteIconProps) {
  return (
    <svg className={cn("svg-icon", className)} aria-hidden="true">
      <use href="#i-check" />
    </svg>
  );
}

export function ArrowRight({ className }: SpriteIconProps) {
  return (
    <svg className={cn("svg-icon", className)} aria-hidden="true">
      <use href="#i-arrow" />
    </svg>
  );
}

export function MoveRight({ className }: SpriteIconProps) {
  return (
    <svg className={cn("svg-icon", className)} aria-hidden="true">
      <use href="#i-move-r" />
    </svg>
  );
}

export function MoveDown({ className }: SpriteIconProps) {
  return (
    <svg className={cn("svg-icon", className)} aria-hidden="true">
      <use href="#i-move-d" />
    </svg>
  );
}

