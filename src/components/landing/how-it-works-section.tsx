import { Reveal } from "@/components/motion/reveal";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

const steps = [
  {
    number: "01",
    title: "Create your workspace",
    description: "Set up a dedicated space for your team or personal projects.",
  },
  {
    number: "02",
    title: "Organize your work",
    description: "Break projects into manageable tasks, priorities and milestones.",
  },
  {
    number: "03",
    title: "Move forward together",
    description: "Follow progress and keep everyone aligned as your work evolves.",
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="mx-auto grid max-w-7xl scroll-mt-10 gap-12 px-5 py-20 lg:grid-cols-2 lg:px-10 lg:py-28"
    >
      <Reveal distance={20}>
        <p className="font-mono text-xs tracking-widest text-primary uppercase">
          A simpler workflow
        </p>

        <h2 className="mt-5 max-w-lg text-4xl font-bold tracking-[-0.045em] sm:text-6xl">
          Less managing.
          <br />
          More doing.
        </h2>

        <p className="mt-6 max-w-sm leading-relaxed text-muted-foreground">
          A straightforward approach to organizing work, from the first idea to the final completed
          task.
        </p>
      </Reveal>

      <Stagger stagger={0.15} delay={0.1}>
        {steps.map((step) => (
          <StaggerItem key={step.number}>
            <article className="group flex gap-6 border-t py-7">
              <span className="font-mono text-sm text-primary">{step.number}</span>

              <div>
                <h3 className="text-xl font-bold transition-colors duration-200 group-hover:text-primary">
                  {step.title}
                </h3>

                <p className="mt-2 max-w-md text-sm leading-7 text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </article>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
