import { Layers, LayoutGrid, UsersRound, Zap } from "lucide-react";

import { Reveal } from "@/components/motion/reveal";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

const features = [
  {
    number: "01",
    icon: Layers,
    title: "Connected workspaces",
    description:
      "Keep your projects organized in dedicated workspaces, with a clear separation between teams and responsibilities.",
  },
  {
    number: "02",
    icon: LayoutGrid,
    title: "Visual task management",
    description:
      "Plan work, track priorities and follow progress through an intuitive project board.",
  },
  {
    number: "03",
    icon: UsersRound,
    title: "Team collaboration",
    description:
      "Give your team a shared space to organize responsibilities and work towards common goals.",
  },
  {
    number: "04",
    icon: Zap,
    title: "Realtime updates",
    description: "Built on Firebase to keep connected workspaces synchronized as changes happen.",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="scroll-mt-10 border-y bg-card">
      <div className="mx-auto max-w-7xl px-5 py-20 lg:px-10 lg:py-28">
        <Reveal>
          <p className="font-mono text-xs tracking-widest text-primary uppercase">
            Built around your work
          </p>

          <h2 className="mt-5 max-w-2xl text-4xl font-bold tracking-[-0.045em] sm:text-5xl">
            Everything in its right place.
          </h2>

          <p className="mt-5 max-w-xl leading-relaxed text-muted-foreground">
            TaskLink brings together the essentials of project management without unnecessary
            complexity.
          </p>
        </Reveal>

        <Stagger stagger={0.12} className="mt-12 grid border-t md:grid-cols-2 lg:grid-cols-4">
          {features.map(({ number, icon: Icon, title, description }) => (
            <StaggerItem key={number} className="border-b lg:border-r lg:last:border-r-0">
              <article className="group h-full py-8 transition-colors duration-300 hover:bg-muted/40 md:px-6">
                <div className="flex items-center justify-between">
                  <Icon
                    className="size-7 text-primary motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:-translate-y-1"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />

                  <span className="font-mono text-xs text-muted-foreground">{number}</span>
                </div>

                <h3 className="mt-8 text-xl font-bold tracking-tight">{title}</h3>

                <p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p>
              </article>
            </StaggerItem>
          ))}
        </Stagger>

        <Reveal delay={0.1} distance={10}>
          <p className="mt-6 text-xs text-muted-foreground">
            TaskLink is currently in active development. Some features shown are planned for
            upcoming releases.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
