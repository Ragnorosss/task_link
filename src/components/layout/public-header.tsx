import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  {
    label: "Features",
    href: "#features",
  },
  {
    label: "How it works",
    href: "#how-it-works",
  },
];

export function PublicHeader() {
  return (
    <header className="border-b border-border">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-5 lg:px-10">
        <Logo />

        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
          {navigation.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className="relative py-2 text-sm text-muted-foreground transition-colors duration-200 after:absolute after:right-0 after:bottom-0 after:left-0 after:h-px after:origin-left after:scale-x-0 after:bg-primary hover:text-foreground hover:after:scale-x-100 motion-safe:after:transition-transform motion-safe:after:duration-300"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <Link
            href="/signin"
            className="text-sm font-medium transition-colors duration-200 hover:text-primary"
          >
            Sign in
          </Link>

          <Link
            href="/signup"
            className={cn(
              buttonVariants({ size: "lg" }),
              "group h-11 gap-2 rounded-lg px-4 sm:px-5",
              "hover:shadow-lg hover:shadow-primary/15",
              "motion-safe:transition-all motion-safe:duration-200",
              "motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-95",
            )}
          >
            Get started
            <ArrowUpRight className="hidden size-4 sm:block motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
