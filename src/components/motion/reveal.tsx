"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  distance?: number;
  direction?: "up" | "down" | "left" | "right";
  onScroll?: boolean;
}

export function Reveal({
  children,
  className,
  delay = 0,
  duration = 0.65,
  distance = 24,
  direction = "up",
  onScroll = true,
}: RevealProps) {
  const reduceMotion = useReducedMotion();

  const offset = {
    up: { y: distance },
    down: { y: -distance },
    left: { x: distance },
    right: { x: -distance },
  }[direction];

  const hidden = {
    opacity: 0,
    ...offset,
  };

  const visible = {
    opacity: 1,
    x: 0,
    y: 0,
  };

  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : hidden}
      animate={reduceMotion || !onScroll ? visible : undefined}
      whileInView={onScroll ? visible : undefined}
      viewport={{
        once: true,
        amount: 0.15,
      }}
      transition={{
        duration: reduceMotion ? 0 : duration,
        delay: reduceMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
