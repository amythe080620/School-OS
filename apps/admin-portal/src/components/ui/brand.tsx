import { cn } from "@/lib/utils";
import { IconGraduation } from "./icons";

/**
 * School OS brand mark - the THERAY "signature ray" gradient tile with a
 * mortarboard glyph. BrandLogo adds the wordmark for headers/sidebars.
 */
export function BrandMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn(
        "bg-brand-gradient shadow-glow relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl text-white",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span className="absolute inset-0 bg-linear-to-b from-white/25 to-transparent" />
      <IconGraduation size={Math.round(size * 0.56)} strokeWidth={2.1} className="relative" />
    </span>
  );
}

export function BrandLogo({
  collapsed = false,
  subtitle = "Admin Portal",
  className,
}: {
  collapsed?: boolean;
  subtitle?: string;
  className?: string;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-3", className)}>
      <BrandMark />
      {!collapsed && (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="text-ink truncate text-[17px] font-extrabold tracking-tight">
            School<span className="text-gradient">OS</span>
          </span>
          <span className="text-ink-3 truncate text-[11px] font-semibold tracking-[0.12em] uppercase">
            {subtitle}
          </span>
        </span>
      )}
    </span>
  );
}
