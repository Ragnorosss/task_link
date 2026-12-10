import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { ScrollToTop } from "@/components/layout/scroll-to-top";

import { PageIntro } from "@/components/motion/page-intro";
import { Reveal } from "@/components/motion/reveal";

import { HeroSection } from "@/components/landing/hero-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { HowItWorksSection } from "@/components/landing/how-it-works-section";
import { CtaSection } from "@/components/landing/cta-section";

export default function HomePage() {
  return (
    <>
      <PageIntro />

      <Reveal onScroll={false} direction="down" distance={12} delay={0.9} duration={0.5}>
        <PublicHeader />
      </Reveal>

      <main className="flex-1">
        <HeroSection />
        <FeaturesSection />
        <HowItWorksSection />
        <CtaSection />
      </main>

      <PublicFooter />

      <ScrollToTop />
    </>
  );
}
