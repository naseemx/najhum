"use client";

import { useEffect, useState, type ReactNode } from "react";

export default function HomeSections({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Prioritize Inter and Outfit. Restore the lower sections' typeface immediately
    // on scroll or anchor navigation, otherwise just after the initial fonts settle.
    let active = true;
    const reveal = () => { if (active) setReady(true); };
    if (window.scrollY || location.hash) reveal();
    window.addEventListener("scroll", reveal, { once: true, passive: true });
    const timer = window.setTimeout(reveal, 2500);
    const frame = requestAnimationFrame(() => { void document.fonts.ready.then(reveal); });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener("scroll", reveal);
    };
  }, []);

  return <div className={ready ? "contents" : "contents home-fonts-pending"}>{children}</div>;
}
