"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useTheme } from "../ThemeProvider";
import Aurora from "./Aurora";
import Grainient from "./Grainient";

const MOTION_PAUSED_KEY = "resilens-motion-paused";

export default function LandingBackground() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [lowPower, setLowPower] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    setMounted(true);

    const savedPaused = localStorage.getItem(MOTION_PAUSED_KEY) === "1";
    setUserPaused(savedPaused);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    motionQuery.addEventListener("change", onMotionChange);

    const touchQuery = window.matchMedia("(pointer: coarse)");
    setIsTouchDevice(touchQuery.matches || "ontouchstart" in window);
    const onTouchChange = (e: MediaQueryListEvent) => setIsTouchDevice(e.matches);
    touchQuery.addEventListener("change", onTouchChange);

    const cores = navigator.hardwareConcurrency || 4;
    if (cores <= 2) {
      setLowPower(true);
    }

    return () => {
      motionQuery.removeEventListener("change", onMotionChange);
      touchQuery.removeEventListener("change", onTouchChange);
    };
  }, []);

  const togglePaused = () => {
    setUserPaused((prev) => {
      const next = !prev;
      localStorage.setItem(MOTION_PAUSED_KEY, next ? "1" : "0");
      return next;
    });
  };

  const effectivePaused = userPaused || reducedMotion;
  const canRenderWebGL = mounted && !webglFailed && !lowPower;

  return (
    <>
      <div
        className={`hero-background ${
          resolvedTheme === "dark"
            ? "hero-fallback-dark"
            : "hero-fallback-light"
        }`}
        aria-hidden="true"
      >
        {canRenderWebGL && resolvedTheme === "light" && (
          <Grainient
            key="grainient-light"
            colors={["#FDFCF8", "#E7F5EB", "#C2E7D1", "#83C8A3", "#3E9E75"]}
            angle={55}
            flow={0.9}
            silk={0.25}
            grainAmount={0.045}
            type="linear"
            bands={1}
            softness={1}
            scale={1.2}
            speed={0.65}
            grainSize={1.2}
            grainAnimated={false}
            contrast={1.05}
            saturation={1.1}
            variation={0}
            interactive={!isTouchDevice && !effectivePaused}
            stir={0.45}
            clickSwirl={false}
            intro={true}
            lightMode={false}
            paused={effectivePaused}
            dpr={1}
            onFallback={() => setWebglFailed(true)}
          />
        )}

        {canRenderWebGL && resolvedTheme === "dark" && (
          <Aurora
            key="aurora-dark"
            colorStops={["#16805A", "#50E3A4", "#1C9B83"]}
            amplitude={1.15}
            blend={0.7}
            height={0.55}
            speed={0.65}
            glow={0.75}
            scale={1.15}
            brightness={1.15}
            layers={2}
            direction="top"
            opacity={0.9}
            mouseInteraction={!isTouchDevice && !effectivePaused}
            intro={true}
            lightMode={false}
            paused={effectivePaused}
            dpr={1}
            onFallback={() => setWebglFailed(true)}
          />
        )}

        {/* Localized readability scrim on left headline region + smooth bottom blend */}
        <div
          className={
            resolvedTheme === "dark"
              ? "pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_24%_45%,rgba(10,36,28,0.58),transparent_62%)]"
              : "pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_24%_45%,rgba(253,252,248,0.68),transparent_60%)]"
          }
        />
        <div
          className={
            resolvedTheme === "dark"
              ? "pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#0C0F0D]"
              : "pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#F8F7F4]"
          }
        />
      </div>

      {canRenderWebGL && !reducedMotion && (
        <button
          type="button"
          onClick={togglePaused}
          aria-pressed={userPaused}
          aria-label={userPaused ? "Resume background animation" : "Pause background animation"}
          title={userPaused ? "Resume background animation" : "Pause background animation"}
          className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] backdrop-blur-md hover:text-[var(--text-primary)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C6B4A]"
        >
          {userPaused ? (
            <>
              <Play className="h-3 w-3" />
              <span>Play motion</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3" />
              <span>Pause motion</span>
            </>
          )}
        </button>
      )}
    </>
  );
}
