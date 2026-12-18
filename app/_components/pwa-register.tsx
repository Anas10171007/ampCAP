"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    let active = true;
    const register = async () => {
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      } catch (error) {
        if (active) {
          console.error(
            "Service worker registration failed.",
            error instanceof Error ? error.message : error,
          );
        }
      }
    };

    if (document.readyState === "complete") {
      void register();
    } else {
      window.addEventListener("load", register, { once: true });
    }

    return () => {
      active = false;
      window.removeEventListener("load", register);
    };
  }, []);

  return null;
}
