"use client";

import React from "react";
import { LogOut, Mail, Settings, ShieldCheck, Video, Layers, FileText } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Separator,
} from "@repo/ui";

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userName?: string | null;
  userEmail: string;
  videoCount: number;
  playlistCount: number;
  totalChunks: number;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

function getInitials(name?: string | null, email?: string): string {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2 && parts[0] && parts[1]) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function ProfileDialog({
  open,
  onOpenChange,
  userName,
  userEmail,
  videoCount,
  playlistCount,
  totalChunks,
  onOpenSettings,
  onSignOut,
}: ProfileDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent style={{ maxWidth: 460 }}>
        <DialogHeader>
          <DialogTitle>Account Profile</DialogTitle>
          <DialogDescription>
            Your authenticated YT-RAG identity and personal indexed workspace summary.
          </DialogDescription>
        </DialogHeader>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.9rem",
            padding: "0.9rem",
            borderRadius: 12,
            background: "var(--surface-subtle)",
            border: "1px solid var(--border-subtle)",
            marginTop: "0.75rem",
          }}
        >
          <Avatar style={{ width: 48, height: 48, fontSize: "1rem" }}>
            <AvatarFallback>{getInitials(userName, userEmail)}</AvatarFallback>
          </Avatar>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: "1rem", color: "var(--text-main)" }}>
              {userName || userEmail.split("@")[0]}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.35rem",
                fontSize: "0.82rem",
                color: "var(--text-muted)",
                marginTop: "0.15rem",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              <Mail size={13} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{userEmail}</span>
            </div>
          </div>
          <Badge variant="success">
            <ShieldCheck size={12} /> Active
          </Badge>
        </div>

        <Separator style={{ margin: "1rem 0" }} />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: "0.65rem",
          }}
        >
          <div
            style={{
              padding: "0.75rem",
              borderRadius: 10,
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-card)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "var(--text-dim)", fontSize: "0.74rem" }}>
              <Video size={13} /> Videos
            </div>
            <div style={{ fontSize: "1.2rem", fontWeight: 700, marginTop: "0.2rem", color: "var(--text-main)" }}>
              {videoCount}
            </div>
          </div>
          <div
            style={{
              padding: "0.75rem",
              borderRadius: 10,
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-card)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "var(--text-dim)", fontSize: "0.74rem" }}>
              <Layers size={13} /> Playlists
            </div>
            <div style={{ fontSize: "1.2rem", fontWeight: 700, marginTop: "0.2rem", color: "var(--text-main)" }}>
              {playlistCount}
            </div>
          </div>
          <div
            style={{
              padding: "0.75rem",
              borderRadius: 10,
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-card)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", color: "var(--text-dim)", fontSize: "0.74rem" }}>
              <FileText size={13} /> Chunks
            </div>
            <div style={{ fontSize: "1.2rem", fontWeight: 700, marginTop: "0.2rem", color: "var(--text-main)" }}>
              {totalChunks.toLocaleString()}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              onOpenSettings();
            }}
          >
            <Settings size={14} /> Open Settings
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onOpenChange(false);
              onSignOut();
            }}
          >
            <LogOut size={14} /> Sign out
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
