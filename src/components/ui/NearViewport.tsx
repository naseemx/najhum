"use client";

import { type ReactNode, Suspense, useEffect, useRef, useState } from "react";

export default function NearViewport({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const anchor = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!anchor.current) return;
    if (!("IntersectionObserver" in window)) {
      const frame = requestAnimationFrame(() => setReady(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: "600px 0px" });
    observer.observe(anchor.current);
    return () => observer.disconnect();
  }, []);

  return <div ref={anchor}>{ready ? <Suspense fallback={fallback}>{children}</Suspense> : fallback}</div>;
}
