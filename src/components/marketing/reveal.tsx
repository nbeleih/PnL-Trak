"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/** True when the environment can and should animate the reveal. */
function shouldAnimate() {
  if (typeof window === "undefined") return false;
  if (typeof IntersectionObserver === "undefined") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Fades + rises a section into view the first time it scrolls near the
 * viewport.
 *
 * Content is only ever hidden if it is genuinely below the fold when the page
 * mounts, and it is always revealed either by the observer or by a safety
 * timeout, so nothing can get stuck invisible (anchor jumps, fast scrolls, or
 * a full-page capture with no scroll). Server render and reduced-motion render
 * fully visible with no transition.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  /** Stagger in ms. */
  delay?: number;
  as?: "div" | "section";
}) {
  const ref = useRef<HTMLDivElement>(null);
  // "idle" = SSR / no-JS / already in view (fully visible, no transition).
  // "hidden" = armed below the fold, waiting. "shown" = revealed with motion.
  const [phase, setPhase] = useState<"idle" | "hidden" | "shown">("idle");

  useEffect(() => {
    if (!shouldAnimate()) return;
    const node = ref.current;
    if (!node) return;

    // Only animate elements that start below the viewport. Anything already
    // visible (or above) is shown immediately, so it can never be stuck hidden.
    const belowFold = node.getBoundingClientRect().top > window.innerHeight * 0.9;
    if (!belowFold) return;

    setPhase("hidden");
    const reveal = () => setPhase("shown");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal();
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.1 }
    );
    observer.observe(node);

    // Safety net: never leave content hidden for longer than this.
    const timer = window.setTimeout(reveal, 2500);

    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  const animating = phase !== "idle";

  return (
    <Tag
      ref={ref}
      style={animating ? { transitionDelay: `${delay}ms` } : undefined}
      className={cn(
        animating &&
          "transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform",
        phase === "hidden"
          ? "translate-y-6 opacity-0"
          : "translate-y-0 opacity-100",
        className
      )}
    >
      {children}
    </Tag>
  );
}
