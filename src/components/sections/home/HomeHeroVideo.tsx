"use client";

import { useEffect, useRef, useState } from "react";
import { HERO_VIDEOS } from "@/config/videos";

export default function HomeHeroVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && videoRef.current) {
      videoRef.current.play().catch((e) => console.log("Video playback failed:", e));
    }
  }, [isMounted]);

  if (!isMounted) return null;

  return (
    <video
      ref={videoRef}
      autoPlay
      loop
      muted
      playsInline
      suppressHydrationWarning
      className="absolute inset-0 w-full h-full object-cover z-0 opacity-80"
    >
      <source src={HERO_VIDEOS.home} type="video/mp4" />
    </video>
  );
}
