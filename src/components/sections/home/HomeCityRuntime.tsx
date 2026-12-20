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

function renderingTier() {
  const { deviceMemory, connection } = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const cores = navigator.hardwareConcurrency;
  if (connection?.saveData || (cores && cores <= 4) || (deviceMemory && deviceMemory <= 2)) {
    return "on-demand";
  }
  if (!cores || cores <= 6 || (deviceMemory && deviceMemory <= 4) || matchMedia("(max-width: 760px)").matches) {
    return "balanced";
  }
  return "full";
}

export default function HomeCityRuntime() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const hero = anchor.current?.closest<HTMLElement>(".najhum-home-hero");
    if (!hero) return;
    const force = new URLSearchParams(location.search).has("force3d");
    const bot = /bot|crawl|spider|lighthouse|inspectiontool|google-|headless/i.test(navigator.userAgent);
    if (bot && !force) return;
    const tier = renderingTier();
    const controller = new AbortController();
    const { signal } = controller;
    const hint = hero.querySelector<HTMLElement>(".hint");
    const originalHint = hint?.textContent ?? "";
    let pending: HTMLAnchorElement | undefined;
    let dispose: (() => void) | undefined;
    let started = false;
    let idle: number | undefined;

    function clearLoading() {
      hero?.removeAttribute("aria-busy");
      if (hint) hint.textContent = originalHint;
    }

    // Keep only the latest selection if a visitor clicks while loading.
    function select(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a.plat") : null;
      if (!link) return;
      event.preventDefault();
      pending = link;
      hero?.setAttribute("aria-busy", "true");
      if (hint) hint.textContent = "Loading interactive city…";
      void start();
    }

    async function start() {
      if (started || signal.aborted || !hero) return;
      started = true;
      try {
        const [three, { mountHomeCity }] = await Promise.all([loadThree(), import("./homeCityScene")]);
        if (signal.aborted) return;
        hero.removeEventListener("click", select);
        dispose = mountHomeCity(hero, three, tier);
        clearLoading();
        pending?.click();
      } catch (error) {
        if (signal.aborted) return;
        hero.removeEventListener("click", select);
        clearLoading();
        console.warn("Homepage digital twin unavailable", error);
        // Native links remain usable if WebGL or the download fails.
        if (pending) window.location.assign(pending.href);
      }
    }

    hero.addEventListener("click", select, { signal });
    const focusRequested = /^[0-3]$/.test(new URLSearchParams(location.search).get("focus") ?? "");
    if (force || focusRequested || tier === "full") {
      void start();
    } else if (tier === "balanced") {
      const preview = hero.querySelector<HTMLImageElement>(".city-stage img");
      const schedule = () => {
        if (started || signal.aborted) return;
        if (window.requestIdleCallback) idle = window.requestIdleCallback(start, { timeout: 1200 });
        else void start();
      };
      if (preview && !preview.complete) {
        preview.addEventListener("load", schedule, { signal });
        preview.addEventListener("error", schedule, { signal });
      } else schedule();
    }
    return () => {
      controller.abort();
      if (idle !== undefined) window.cancelIdleCallback(idle);
      clearLoading();
      dispose?.();
    };
  }, []);

  return <span ref={anchor} hidden />;
}
