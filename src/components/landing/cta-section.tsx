import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CtaSection() {
  return (
    <section className="bg-primary text-primary-foreground">
      <Stagger
        stagger={0.18}
        className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 px-5 py-16 lg:flex-row lg:items-end lg:px-10 lg:py-24"
      >
        <StaggerItem>
          <p className="font-mono text-xs tracking-widest uppercase opacity-80">
            Make room for better work
          </p>

          <h2 className="mt-5 text-4xl font-extrabold tracking-[-0.05em] sm:text-6xl">
            Your next project
            <br />
            starts here.
          </h2>
        </StaggerItem>

        <StaggerItem>
          <Link
            href="/signup"
            className={cn(
              buttonVariants({
                variant: "secondary",
                size: "lg",
              }),
              "group h-14 gap-6 rounded-lg bg-white px-8 text-base font-semibold text-primary",
              "hover:bg-white/90 hover:shadow-xl",
              "motion-safe:transition-all motion-safe:duration-200",
              "motion-safe:hover:-translate-y-1 motion-safe:active:scale-95",
            )}
          >
            Create your account
            <ArrowUpRight className="size-5 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
          </Link>
        </StaggerItem>
      </Stagger>
    </section>
  );
}
