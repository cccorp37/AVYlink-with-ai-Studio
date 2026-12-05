import { useState } from "react";

export const AVYLINK_LOGO_SRC = "/assets/aistudio/file_1769209205263_2_534df93b.jpg";

interface AvyLinkLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showText?: boolean;
  subtitle?: string;
  dark?: boolean;
  className?: string;
}

const sizeClasses: Record<NonNullable<AvyLinkLogoProps["size"]>, string> = {
  xs: "w-5 h-5 rounded-md",
  sm: "w-8 h-8 rounded-lg",
  md: "w-9 h-9 rounded-xl",
  lg: "w-14 h-14 rounded-2xl",
  xl: "w-20 h-20 rounded-3xl",
};

export function AvyLinkLogo({
  size = "md",
  showText = false,
  subtitle,
  dark = false,
  className = "",
}: AvyLinkLogoProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <div
        className={`${sizeClasses[size]} overflow-hidden bg-white border border-light-outline-variant/60 dark:border-dark-outline-variant shadow-xs flex items-center justify-center shrink-0`}
      >
        {!imgError ? (
          <img
            src={AVYLINK_LOGO_SRC}
            alt="AvyLink"
            className="w-full h-full object-cover"
            draggable={false}
            onError={() => setImgError(true)}
          />
        ) : (
          <span className="font-display font-bold text-obsidian text-sm">A</span>
        )}
      </div>

      {showText && (
        <div className="min-w-0 leading-none">
          <span
            className={`font-semibold tracking-tight block ${
              size === "lg" || size === "xl" ? "text-xl" : "text-[15px]"
            } ${
              dark
                ? "text-on-obsidian"
                : "text-light-on-surface dark:text-dark-on-surface"
            }`}
          >
            AvyLink
          </span>
          {subtitle && (
            <span
              className={`font-mono text-[10px] uppercase tracking-wider mt-0.5 block ${
                dark
                  ? "text-obsidian-muted"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant"
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
