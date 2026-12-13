import { cn } from "@/lib/utils";

/** QueryMind mark: a select-bracket over a table row. Inherits currentColor. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn("h-4 w-4", className)}>
      <path d="M8 4H5v16h3" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
      <path d="M16 4h3v16h-3" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
      <rect x="9" y="8" width="6" height="2" fill="currentColor" />
      <rect x="9" y="14" width="4" height="2" fill="currentColor" />
    </svg>
  );
}

const BADGE_SIZES = {
  sm: "h-7 w-7 rounded-md [&_svg]:h-3.5 [&_svg]:w-3.5",
  md: "h-8 w-8 rounded-md [&_svg]:h-4 [&_svg]:w-4",
  lg: "h-12 w-12 rounded-lg [&_svg]:h-6 [&_svg]:w-6",
};

export function LogoBadge({ size = "md", className }: { size?: keyof typeof BADGE_SIZES; className?: string }) {
  return (
    <div className={cn("flex shrink-0 items-center justify-center bg-foreground text-background", BADGE_SIZES[size], className)}>
      <LogoMark />
    </div>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-mono text-sm font-semibold tracking-tight text-foreground", className)}>
      querymind
    </span>
  );
}
