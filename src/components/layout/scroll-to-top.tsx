"use client";

import { useState } from "react";
import { ArrowUp } from "lucide-react";

import {
  AnimatePresence,
  motion,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";

export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setVisible(latest > 500);
  });

  function scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? "instant" : "smooth",
    });
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          aria-label="Scroll to top"
          title="Back to top"
          onClick={scrollToTop}
          className="fixed right-5 bottom-5 z-40 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 sm:right-8 sm:bottom-8 sm:size-14"
          initial={{
            opacity: 0,
            scale: 0.8,
            y: 16,
          }}
          animate={{
            opacity: 1,
            scale: 1,
            y: 0,
          }}
          exit={{
            opacity: 0,
            scale: 0.8,
            y: 16,
          }}
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.9 }}
          transition={{
            duration: reduceMotion ? 0 : 0.25,
          }}
        >
          <ArrowUp className="size-5" strokeWidth={2} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
