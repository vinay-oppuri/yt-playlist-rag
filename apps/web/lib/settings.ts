"use client";

import { useCallback, useSyncExternalStore } from "react";

export interface StudySettings {
  defaultTopK: number;
  defaultMinScore: number;
  defaultEnableJit: boolean;
}

export const DEFAULT_STUDY_SETTINGS: StudySettings = {
  defaultTopK: 5,
  defaultMinScore: 0.5,
  defaultEnableJit: true,
};

const STORAGE_KEY = "yt-rag-study-settings";
const SETTINGS_EVENT = "yt-rag-study-settings-change";

let cachedRaw: string | null = null;
let cachedParsed: StudySettings = DEFAULT_STUDY_SETTINGS;

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function readStudySettings(): StudySettings {
  if (typeof window === "undefined") {
    return DEFAULT_STUDY_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedParsed = DEFAULT_STUDY_SETTINGS;
      return DEFAULT_STUDY_SETTINGS;
    }
    if (raw === cachedRaw) {
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<StudySettings>;
    const normalized: StudySettings = {
      defaultTopK: clampNumber(
        parsed.defaultTopK,
        1,
        12,
        DEFAULT_STUDY_SETTINGS.defaultTopK,
      ),
      defaultMinScore: clampNumber(
        parsed.defaultMinScore,
        0.1,
        0.95,
        DEFAULT_STUDY_SETTINGS.defaultMinScore,
      ),
      defaultEnableJit:
        typeof parsed.defaultEnableJit === "boolean"
          ? parsed.defaultEnableJit
          : DEFAULT_STUDY_SETTINGS.defaultEnableJit,
    };
    cachedRaw = raw;
    cachedParsed = normalized;
    return normalized;
  } catch {
    return DEFAULT_STUDY_SETTINGS;
  }
}

function getServerSettingsSnapshot(): StudySettings {
  return DEFAULT_STUDY_SETTINGS;
}

function subscribeSettings(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(SETTINGS_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(SETTINGS_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function saveStudySettings(next: StudySettings): void {
  if (typeof window === "undefined") return;
  try {
    const raw = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, raw);
    cachedRaw = raw;
    cachedParsed = next;
  } catch {
    // Ignore storage quota / private mode failures
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT));
}

export function useStudySettings(): [StudySettings, (next: StudySettings) => void] {
  const settings = useSyncExternalStore(
    subscribeSettings,
    readStudySettings,
    getServerSettingsSnapshot,
  );
  const update = useCallback((next: StudySettings) => {
    saveStudySettings(next);
  }, []);
  return [settings, update];
}
