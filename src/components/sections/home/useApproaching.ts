import { useEffect, useRef, useState } from "react";

// Keep server-rendered content in place and start decorative work just before it enters view.
export function useApproaching() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setNear(true);
      }
    }, { rootMargin: "800px 0px" });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return { ref, near };
}
