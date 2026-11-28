"use client";

import React, { useCallback, useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@repo/ui";

export type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "yt-rag-theme";
const THEME_EVENT = "yt-rag-theme-change";

const emptySubscribe = () => () => {};

function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function getThemeSnapshot(): ThemeMode {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot(): ThemeMode {
  return "light";
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener(THEME_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(THEME_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}

export function setAppTheme(next: ThemeMode): void {
  if (typeof document === "undefined") return;
  if (next === "dark") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function useAppTheme(): {
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
} {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerSnapshot);

  const toggleTheme = useCallback(() => {
    setAppTheme(theme === "dark" ? "light" : "dark");
  }, [theme]);

  return { theme, setTheme: setAppTheme, toggleTheme };
}

export function ThemeSync() {
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      const preferred = window.matchMedia?.("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
      setAppTheme(saved === "dark" || saved === "light" ? saved : preferred);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return null;
}

interface ThemeToggleProps {
  showLabel?: boolean;
  variant?: "ghost" | "outline";
  size?: "sm" | "icon";
}

export function ThemeToggle({
  showLabel = false,
  variant = "outline",
  size = "sm",
}: ThemeToggleProps) {
  const isClient = useIsClient();
  const { theme, toggleTheme } = useAppTheme();
  const isDark = isClient && theme === "dark";

  return (
    <Button
      variant={variant}
      size={showLabel ? size : "icon"}
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
    >
      {isDark ? <Sun size={15} /> : <Moon size={15} />}
      {showLabel && <span>{isDark ? "Light" : "Dark"}</span>}
    </Button>
  );
}
