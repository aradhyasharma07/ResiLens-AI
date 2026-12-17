"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import Silk from "./Silk";

const MOTION_PAUSED_KEY = "resilens-motion-paused";

export default function AuthBackground() {
  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [lowPower, setLowPower] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    setMounted(true);

    setUserPaused(localStorage.getItem(MOTION_PAUSED_KEY) === "1");

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    motionQuery.addEventListener("change", onMotionChange);

    const touchQuery = window.matchMedia("(pointer: coarse)");
    setIsTouchDevice(touchQuery.matches || "ontouchstart" in window);
    const onTouchChange = (e: MediaQueryListEvent) => setIsTouchDevice(e.matches);
    touchQuery.addEventListener("change", onTouchChange);

    if ((navigator.hardwareConcurrency || 4) <= 2) {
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
        className="hero-background auth-silk-fallback"
        aria-hidden="true"
      >
        {canRenderWebGL && (
          <Silk
            color="#2D8C65"
            sheenColor="#B6F5D9"
            speed={2.5}
            scale={1.15}
            rotation={0.15}
            sheen={0.65}
            depth={0.4}
            glow={0.3}
            noiseIntensity={0.65}
            mouseInteraction={!isTouchDevice && !effectivePaused}
            clickRipple={false}
            intro={true}
            ripple={0.7}
            wave={0.85}
            variation={0}
            interactionStrength={0.45}
            fade={0}
            lightMode={false}
            paused={effectivePaused}
            dpr={1}
            onFallback={() => setWebglFailed(true)}
          />
        )}
        {/* Controlled contrast scrim behind branding text */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0A241C]/65 via-[#0F3327]/35 to-[#091E17]/75" />
      </div>

      {canRenderWebGL && !reducedMotion && (
        <button
          type="button"
          onClick={togglePaused}
          aria-pressed={userPaused}
          aria-label={userPaused ? "Resume silk animation" : "Pause silk animation"}
          title={userPaused ? "Resume silk animation" : "Pause silk animation"}
          className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-3 py-1.5 text-[11px] font-medium text-white/85 backdrop-blur-md hover:bg-black/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6EE7B7]"
        >
          {userPaused ? (
            <>
              <Play className="h-3 w-3" />
              <span>Play</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3" />
              <span>Pause</span>
            </>
          )}
        </button>
      )}
    </>
  );
}
