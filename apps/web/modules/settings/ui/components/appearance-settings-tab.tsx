"use client";

import { Moon, Sun } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@repo/ui";
import { useAppTheme } from "@/modules/workspace/ui/components/theme-toggle";

export function AppearanceSettingsTab() {
  const { theme, setTheme } = useAppTheme();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Theme &amp; Contrast</CardTitle>
        <CardDescription>
          Light mode matches the YT-RAG documentation palette. Switch anytime from the top bar or sidebar.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
          <button
            type="button"
            onClick={() => setTheme("light")}
            className={`rounded-xl bg-white p-4 text-left text-[#0f0f0f] transition ${
              theme === "light"
                ? "border-2 border-primary shadow-[0_0_0_3px_var(--primary-glow)]"
                : "border border-border"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[0.9rem] font-bold">
                <Sun size={16} color="#7c3aed" /> Light Paper
              </span>
              {theme === "light" && <Badge variant="default">Active</Badge>}
            </div>
            <p className="mt-2 text-[0.78rem] leading-snug text-[#4b5563]">
              Crisp white surface, hairline borders, and lavender highlights matching the docs site.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setTheme("dark")}
            className={`rounded-xl bg-[#111115] p-4 text-left text-[#f4f4f5] transition ${
              theme === "dark"
                ? "border-2 border-primary shadow-[0_0_0_3px_var(--primary-glow)]"
                : "border border-border"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[0.9rem] font-bold">
                <Moon size={16} color="#a78bfa" /> Obsidian Dark
              </span>
              {theme === "dark" && <Badge variant="default">Active</Badge>}
            </div>
            <p className="mt-2 text-[0.78rem] leading-snug text-[#a1a1aa]">
              Low-glare charcoal surface designed for late-night lecture review and study sessions.
            </p>
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
