import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { Logo } from "@/components/brand/logo";

export function PublicFooter() {
  return (
    <footer>
      <Reveal distance={12} duration={0.45} className="mx-auto max-w-7xl px-5 py-12 lg:px-10">
        <div className="flex flex-col justify-between gap-8 sm:flex-row">
          <div>
            <Logo />

            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              A connected workspace for better projects, clearer tasks and focused teams.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-6 text-sm text-muted-foreground"
          >
            <Link href="#features" className="transition-colors duration-200 hover:text-primary">
              Features
            </Link>

            <Link
              href="#how-it-works"
              className="transition-colors duration-200 hover:text-primary"
            >
              How it works
            </Link>

            <Link href="/signin" className="transition-colors duration-200 hover:text-primary">
              Sign in
            </Link>

            <Link href="/signup" className="transition-colors duration-200 hover:text-primary">
              Sign up
            </Link>
          </nav>
        </div>

        <div className="mt-12 flex flex-wrap justify-between gap-4 border-t pt-6 text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} TaskLink.</span>

          <span>Built for better work.</span>
        </div>
      </Reveal>
    </footer>
  );
}
