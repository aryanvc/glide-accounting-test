"use client";

import { useEffect, useRef, useCallback } from "react";

export type ViolationType = "tab_switch" | "copy" | "paste" | "fullscreen_exit";

export interface IntegrityMonitorProps {
  onViolationsChange: (violations: ViolationType[]) => void;
  /** When true, only run monitoring; do not render the warning message (e.g. when message is shown elsewhere). */
  hideMessage?: boolean;
}

export function IntegrityMonitor({ onViolationsChange, hideMessage }: IntegrityMonitorProps) {
  const violationsRef = useRef<Set<ViolationType>>(new Set());
  const reportRef = useRef(onViolationsChange);

  reportRef.current = onViolationsChange;

  const report = useCallback(() => {
    reportRef.current(Array.from(violationsRef.current));
  }, []);

  const addViolation = useCallback(
    (type: ViolationType) => {
      if (violationsRef.current.has(type)) return;
      violationsRef.current.add(type);
      report();
    },
    [report]
  );

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        addViolation("tab_switch");
      }
    };

    const handleCopy = () => addViolation("copy");
    const handlePaste = () => addViolation("paste");

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        addViolation("fullscreen_exit");
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("copy", handleCopy);
    document.addEventListener("paste", handlePaste);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("paste", handlePaste);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [addViolation]);

  if (hideMessage) return null;

  return (
    <div
      role="alert"
      className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-base/6 text-amber-900 sm:text-sm/6 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
    >
      This assessment monitors copy/paste attempts, tab switching, and other suspicious behaviors. Please complete all responses independently.
    </div>
  );
}
