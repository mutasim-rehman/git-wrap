"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Nike-style hand-drawn editorial circle around a multiplier. */
export function HandCircle({
  children,
  className = "",
  stroke = "#d6ff3f",
}: {
  children: React.ReactNode;
  className?: string;
  stroke?: string;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      <svg
        className="pointer-events-none absolute -inset-3 h-[calc(100%+1.5rem)] w-[calc(100%+1.5rem)] overflow-visible"
        viewBox="0 0 120 80"
        preserveAspectRatio="none"
        aria-hidden
      >
        <motion.path
          d="M18,42 C22,12 48,6 72,10 C98,15 112,32 108,50 C103,72 72,78 48,74 C24,70 10,58 14,40 C16,32 28,22 44,18"
          fill="none"
          stroke={stroke}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduceMotion ? false : { pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.1, ease: "easeOut" }}
        />
      </svg>
      {children}
    </span>
  );
}

/** Expressive annotation arrow pointing at a visual focus. */
export function HandArrow({
  label,
  className = "",
  stroke = "#d6ff3f",
  direction = "right",
}: {
  label?: string;
  className?: string;
  stroke?: string;
  direction?: "right" | "left" | "up" | "down";
}) {
  const reduceMotion = useReducedMotion();
  const flip = direction === "left" ? "scale-x-[-1]" : "";
  const rotate =
    direction === "up" ? "-rotate-90" : direction === "down" ? "rotate-90" : "";

  return (
    <div className={`pointer-events-none flex items-center gap-2 ${className}`}>
      {label ? (
        <span
          className="font-serif text-sm italic leading-tight opacity-90 sm:text-base"
          style={{ color: stroke }}
        >
          {label}
        </span>
      ) : null}
      <svg
        width="88"
        height="40"
        viewBox="0 0 88 40"
        className={`overflow-visible ${flip} ${rotate}`}
        aria-hidden
      >
        <motion.path
          d="M4,28 C28,8 52,6 74,18"
          fill="none"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinecap="round"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, delay: 0.2 }}
        />
        <motion.path
          d="M64,10 L78,20 L62,26"
          fill="none"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        />
      </svg>
    </div>
  );
}

/** Extruded / stacked echo display type (Spotify Wrapped kinetic energy). */
export function ExtrudedType({
  text,
  className = "",
  echo = "#2457ff",
  front = "#d6ff3f",
}: {
  text: string;
  className?: string;
  echo?: string;
  front?: string;
}) {
  const reduceMotion = useReducedMotion();
  const depths = reduceMotion ? [0] : [3, 2, 1, 0];

  return (
    <span
      className={`relative inline-block font-display font-extrabold tracking-[-0.06em] ${className}`}
    >
      {depths.map((depth) => (
        <span
          key={depth}
          aria-hidden={depth !== 0 ? true : undefined}
          className={depth === 0 ? "relative" : "absolute left-0 top-0"}
          style={{
            color: depth === 0 ? front : echo,
            opacity: depth === 0 ? 1 : Math.max(0.15, 0.4 - depth * 0.08),
            transform: depth === 0 ? undefined : `translate(${depth * 3}px, ${depth * 3}px)`,
          }}
        >
          {text}
        </span>
      ))}
    </span>
  );
}
