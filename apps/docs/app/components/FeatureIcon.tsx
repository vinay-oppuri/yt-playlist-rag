"use client";

import React from "react";
import {
  Clock,
  FolderKanban,
  History,
  Languages,
  MessageSquareText,
  Search,
  ShieldCheck,
  TvMinimalPlay,
  Zap,
} from "lucide-react";
import type { LandingIconName } from "../data/docsContent";

const ICON_MAP: Record<LandingIconName, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  Clock,
  ShieldCheck,
  Search,
  Languages,
  Zap,
  MessageSquareText,
  Link2: Search,
  MessageCircleQuestion: MessageSquareText,
  MousePointerClick: Clock,
  BookmarkCheck: ShieldCheck,
  FolderKanban,
  TvMinimalPlay,
  History,
};

export const FeatureIcon: React.FC<{
  name: LandingIconName;
  size?: number;
  strokeWidth?: number;
}> = ({ name, size = 18, strokeWidth = 1.75 }) => {
  const Icon = ICON_MAP[name];
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
};
