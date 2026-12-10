import Link from "next/link";

import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  href?: string;
  iconOnly?: boolean;
}

export function Logo({ className, href = "/", iconOnly = false }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label="TaskLink"
      className={cn("inline-flex shrink-0 items-center gap-2.5", className)}
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="var(--primary)" />

        <path
          d="M8 16L13 21L24 10"
          stroke="white"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path d="M8 10H15" stroke="white" strokeWidth="2.8" strokeLinecap="round" />

        <path d="M19 22H24" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
      </svg>

      {!iconOnly && (
        <span className="font-heading text-xl font-extrabold tracking-tight text-foreground">
          TaskLink
        </span>
      )}
    </Link>
  );
}
