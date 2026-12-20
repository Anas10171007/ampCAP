"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DashboardScreen } from "../dashboard/dashboard-screen";
import { LandingStage } from "./landing-stage";

type LandingMotion = "full" | "simple" | "reduced";
type LandingPhase = "landing" | "exiting" | "revealed";

const FULL_EXIT_MS = 720;
const SIMPLE_EXIT_MS = 200;

function subscribeLandingMotion(onChange: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getLandingMotion(): LandingMotion {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return "reduced";
  }

  const navigatorWithMemory = navigator as Navigator & {
    deviceMemory?: number;
  };
  const cores = navigatorWithMemory.hardwareConcurrency ?? 8;
  const memory = navigatorWithMemory.deviceMemory ?? 8;
  return cores > 4 && memory > 2 ? "full" : "simple";
}

function getServerLandingMotion(): LandingMotion {
  return "full";
}

export function LandingGate() {
  const [phase, setPhase] = useState<LandingPhase>("landing");
  const motion = useSyncExternalStore(
    subscribeLandingMotion,
    getLandingMotion,
    getServerLandingMotion,
  );
  const dashboardRef = useRef<HTMLDivElement>(null);
  const overlayVisible = phase !== "revealed";

  const handleGetStarted = useCallback(() => {
    if (phase !== "landing") return;
    if (motion === "reduced") {
      setPhase("revealed");
      return;
    }
    setPhase("exiting");
  }, [motion, phase]);

  useEffect(() => {
    if (phase !== "exiting") return;
    const timer = window.setTimeout(
      () => setPhase("revealed"),
      motion === "simple" ? SIMPLE_EXIT_MS : FULL_EXIT_MS,
    );
    return () => window.clearTimeout(timer);
  }, [motion, phase]);

  useEffect(() => {
    if (!overlayVisible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [overlayVisible]);

  useEffect(() => {
    if (phase === "revealed") {
      dashboardRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  return (
    <div className="relative min-h-full">
      <div
        ref={dashboardRef}
        tabIndex={-1}
        inert={overlayVisible}
        aria-hidden={overlayVisible}
        className="min-h-full focus:outline-none"
      >
        <DashboardScreen />
      </div>

      {overlayVisible ? (
        <div
          className="landing-overlay"
          data-motion={motion}
          data-exit={phase === "exiting" ? "true" : "false"}
          aria-hidden={phase === "exiting" ? true : undefined}
        >
          <div className="landing-door landing-door-left">
            <div className="landing-stage-shell">
              <LandingStage
                liveCircuit={motion === "full"}
                disabled={phase !== "landing"}
                onGetStarted={handleGetStarted}
              />
            </div>
          </div>

          <div className="landing-door landing-door-right" aria-hidden="true">
            <div className="landing-stage-shell">
              <LandingStage
                liveCircuit={motion === "full"}
                disabled={phase !== "landing"}
                decorative
                onGetStarted={handleGetStarted}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
