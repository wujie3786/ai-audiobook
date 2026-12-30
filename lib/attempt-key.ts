"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// The Worker is the only writer of the counters and the storage the reader
// keeps (backend/events.mjs, migrations/0001_init.sql). This module only
// remembers one key per page load so every attempt of one run reports under
// the same key, which is what the grouped export expects. It never posts an
// event and never claims a version: the kit (SiteEvents) and the reader post
// to /api/_site/events through the site's own Worker.

const ATTEMPT_KEY = "ai-audiobook-attempt";

// Read the key this page load shares across attempts. Nothing is written
// here: the reader's own playback events set it through rememberAttemptKey.
export function useAttemptKey(): string {
  const keyRef = useRef("");
  if (!keyRef.current) {
    if (typeof window !== "undefined") {
      try {
        keyRef.current = window.sessionStorage.getItem(ATTEMPT_KEY) || "";
      } catch {
        keyRef.current = "";
      }
    }
  }
  return keyRef.current;
}

// Keep a key so the next report of this run groups with the others.
export function rememberAttemptKey(key: string): void {
  if (!key || typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ATTEMPT_KEY, key);
  } catch {
    // Storage is unavailable; grouping simply restarts with the page.
  }
}
