"use client";
import { useEffect } from "react";
import { persist, draftKey } from "../lib/progress";

export default function HomeReset() {
  useEffect(() => {
    function clear() {
      try {
        sessionStorage.removeItem(draftKey);
      } catch {}
      void persist().catch(() =>
        console.warn("Could not clear the stored lesson."),
      );
    }
    clear();
    window.addEventListener("pageshow", clear);
    return () => window.removeEventListener("pageshow", clear);
  }, []);
  return null;
}
