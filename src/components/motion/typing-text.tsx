"use client";

import { motion, useReducedMotion } from "motion/react";

interface TypingTextProps {
  text: string;
  className?: string;
  delay?: number;
  speed?: number;
}

export function TypingText({ text, className, delay = 0, speed = 0.08 }: TypingTextProps) {
  const reduceMotion = useReducedMotion();

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>

      <span aria-hidden="true">
        {Array.from(text).map((character, index) => (
          <motion.span
            key={index}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: reduceMotion ? 0 : 0.04,
              delay: reduceMotion ? 0 : delay + index * speed,
            }}
          >
            {character}
          </motion.span>
        ))}
      </span>
    </span>
  );
}
