"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    let active = true;
    let reloading = false;
    let registration: ServiceWorkerRegistration | null = null;
    let previousController = navigator.serviceWorker.controller;

    const handleControllerChange = () => {
      const currentController = navigator.serviceWorker.controller;
      const isReplacement =
        previousController !== null &&
        currentController !== null &&
        currentController !== previousController;
      previousController = currentController;

      if (!isReplacement || reloading) return;
      reloading = true;
      window.location.reload();
    };

    const checkForUpdate = () => {
      if (
        !active ||
        !registration ||
        document.visibilityState !== "visible"
      ) {
        return;
      }
      void registration.update().catch(() => undefined);
    };

    navigator.serviceWorker.addEventListener(
      "controllerchange",
      handleControllerChange,
    );

    const register = async () => {
      try {
        const registered = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });
        if (active) registration = registered;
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

    document.addEventListener("visibilitychange", checkForUpdate);
    window.addEventListener("focus", checkForUpdate);

    return () => {
      active = false;
      window.removeEventListener("load", register);
      document.removeEventListener("visibilitychange", checkForUpdate);
      window.removeEventListener("focus", checkForUpdate);
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        handleControllerChange,
      );
    };
  }, []);

  return null;
}
