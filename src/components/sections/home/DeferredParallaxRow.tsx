"use client";

import { lazy, Suspense, type ReactNode } from "react";
import { useApproaching } from "./useApproaching";

const AnimatedRow = lazy(() => import("./AnalyticsParallaxRow"));

export default function DeferredParallaxRow({ children, baseVelocity }: { children: ReactNode; baseVelocity: number }) {
  const { ref, near } = useApproaching();
  const strip = <div className="flex w-max gap-3 sm:gap-6">{children}</div>;
  return (
    <div ref={ref} className="w-full overflow-hidden">
      {near ? (
        <Suspense fallback={strip}>
          <AnimatedRow baseVelocity={baseVelocity}>{children}</AnimatedRow>
        </Suspense>
      ) : strip}
    </div>
  );
}
