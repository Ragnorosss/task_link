import Link from "next/link";
import { ArrowRight, ArrowDown } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { TypingText } from "@/components/motion/typing-text";
import { cn } from "@/lib/utils";

import { ProductPreview } from "./product-preview";

export function HeroSection() {
  return (
    <section className="mx-auto max-w-7xl px-5 pt-20 pb-16 lg:px-10 lg:pt-28">
      <Stagger stagger={0.15} delay={1} className="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <StaggerItem className="mb-7 flex items-center gap-3">
            <span className="size-2 rounded-full bg-primary" />

            <span className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
              A workspace for better work
            </span>
          </StaggerItem>

          <StaggerItem>
            <h1 className="font-heading text-5xl leading-[1.06] font-extrabold tracking-[-0.06em] sm:text-7xl lg:text-[88px]">
              Great work starts
              <br className="hidden sm:block" /> with{" "}
              <TypingText text="clarity." className="text-primary" delay={1.6} speed={0.09} />
            </h1>
          </StaggerItem>
        </div>

        <div className="max-w-md lg:pb-2">
          <StaggerItem>
            <p className="text-base leading-relaxed text-muted-foreground md:text-lg">
              Bring your projects, tasks and team together. Spend less time organizing work and more
              time getting things done.
            </p>
          </StaggerItem>

          <StaggerItem className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className={cn(
                buttonVariants({ size: "lg" }),
                "group h-12 gap-4 rounded-lg px-7 text-sm font-medium",
                "transition-all duration-200",
                "hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/15",
                "active:scale-[0.97]",
                "motion-reduce:transform-none motion-reduce:transition-none",
              )}
            >
              Get started
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none motion-reduce:transition-none" />
            </Link>

            <Link
              href="#features"
              className={cn(
                buttonVariants({
                  variant: "outline",
                  size: "lg",
                }),
                "group h-12 gap-3 rounded-lg px-7 text-sm font-medium",
                "transition-all duration-200",
                "hover:-translate-y-0.5 hover:border-primary/40",
                "active:scale-[0.97]",
                "motion-reduce:transform-none motion-reduce:transition-none",
              )}
            >
              Explore features
              <ArrowDown className="size-4 transition-transform duration-200 group-hover:translate-y-1 motion-reduce:transform-none motion-reduce:transition-none" />
            </Link>
          </StaggerItem>
        </div>
      </Stagger>

      <Reveal className="mt-14 lg:mt-20" delay={1.5} duration={0.8} distance={32} onScroll={false}>
        <ProductPreview />
      </Reveal>
    </section>
  );
}
