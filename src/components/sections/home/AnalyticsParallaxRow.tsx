"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  motion,
  useScroll,
  useInView,
  useSpring,
  useTransform,
  useMotionValue,
  useVelocity,
  useAnimationFrame
} from "framer-motion";

// Helper to wrap numbers infinitely
const wrap = (min: number, max: number, v: number) => {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
};

interface ParallaxProps {
  children: ReactNode;
  baseVelocity: number;
}

export default function AnalyticsParallaxRow({ children, baseVelocity }: ParallaxProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const visible = useInView(viewport);
  const [copies, setCopies] = useState(2);
  const baseX = useMotionValue(0);

  useEffect(() => {
    const frame = viewport.current;
    const track = strip.current;
    if (!frame || !track) return;
    const resize = new ResizeObserver(() => {
      if (track.offsetWidth) setCopies(Math.max(2, Math.ceil(frame.clientWidth / track.offsetWidth) + 1));
    });
    resize.observe(frame);
    resize.observe(track);
    return () => resize.disconnect();
  }, []);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  
  // Smooth the scroll velocity
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 400
  });
  
  // Map scroll velocity to a speed multiplier (e.g., scroll at 1000px/s -> 1.5x speed)
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 1.5], {
    clamp: false
  });

  const directionFactor = useRef<number>(1);

  useAnimationFrame((_time, delta) => {
    if (!visible) return;
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000);

    // Change direction based on scroll direction
    if (velocityFactor.get() < 0) {
      directionFactor.current = -1;
    } else if (velocityFactor.get() > 0) {
      directionFactor.current = 1;
    }

    // Apply the scroll-induced speed boost
    // We add the base movement plus the scroll-boosted movement
    moveBy += directionFactor.current * Math.abs(baseVelocity * (delta / 1000)) * velocityFactor.get();
    
    baseX.set(baseX.get() + moveBy);
  });

  // One strip occupied 25% of the original track.
  const x = useTransform(baseX, (offset) => `${wrap(-25, 0, offset) * 4 / copies}%`);

  return (
    <div ref={viewport} className="overflow-hidden flex m-0 relative w-full">
      <motion.div className="flex whitespace-nowrap flex-nowrap w-max items-center" style={{ x }}>
        {Array.from({ length: copies }, (_, index) => (
          <div key={index} ref={index === 0 ? strip : undefined} aria-hidden={index > 0 || undefined} className="flex shrink-0 gap-3 sm:gap-6 pr-3 sm:pr-6">
            {children}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
