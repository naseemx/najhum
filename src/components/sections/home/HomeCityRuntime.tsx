"use client";

import { useEffect, useRef } from "react";

type LegacyThree = object;
let threePromise: Promise<LegacyThree> | undefined;

function loadThree() {
  const existing = (window as Window & { THREE?: LegacyThree }).THREE;
  if (existing) return Promise.resolve(existing);
  if (!threePromise) {
    threePromise = new Promise<LegacyThree>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/home-hero/three-r128.js";
      script.async = true;
      script.onload = () => {
        const three = (window as Window & { THREE?: LegacyThree }).THREE;
        if (three) resolve(three);
        else reject(new Error("Three.js failed to initialize"));
      };
      script.onerror = () => reject(new Error("Three.js failed to load"));
      document.head.appendChild(script);
    }).catch(error => {
      threePromise = undefined;
      throw error;
    });
  }
  return threePromise;
}

export default function HomeCityRuntime() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const hero = anchor.current?.closest<HTMLElement>(".najhum-home-hero");
    if (!hero) return;
    const force = new URLSearchParams(location.search).has("force3d");
    const bot = /bot|crawl|spider|lighthouse|inspectiontool|google-|headless/i.test(navigator.userAgent);
    if (bot && !force) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    // Keep the server-rendered hero usable while fetching the scene and legacy renderer.
    const start = async () => {
      try {
        const [three, { mountHomeCity }] = await Promise.all([loadThree(), import("./homeCityScene")]);
        if (!cancelled) dispose = mountHomeCity(hero, three);
      } catch (error) {
        if (!cancelled) console.warn("Homepage digital twin unavailable", error);
      }
    };
    // Let the server-rendered hero paint before starting the interactive scene.
    const paint = requestAnimationFrame(() => {
      if (!cancelled) void start();
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(paint);
      dispose?.();
    };
  }, []);

  return <span ref={anchor} hidden />;
}
