"use client";

import { FileText, Layers, LogOut, Mail, Settings, ShieldCheck, Video } from "lucide-react";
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
import { getInitials } from "@/lib/format";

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
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Account Profile</DialogTitle>
          <DialogDescription>
            Your authenticated YT-RAG identity and personal indexed workspace summary.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-3 flex items-center gap-3.5 rounded-xl border border-border bg-subtle p-3.5">
          <Avatar className="h-12 w-12 text-base">
            <AvatarFallback>{getInitials(userName, userEmail)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="text-base font-bold text-foreground">
              {userName || userEmail.split("@")[0]}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 truncate text-[0.82rem] text-muted-foreground">
              <Mail size={13} />
              <span className="truncate">{userEmail}</span>
            </div>
          </div>
          <Badge variant="success">
            <ShieldCheck size={12} /> Active
          </Badge>
        </div>

        <Separator className="my-4" />

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-[10px] border border-border bg-card p-3">
            <div className="flex items-center gap-1.5 text-[0.74rem] text-dim">
              <Video size={13} /> Videos
            </div>
            <div className="mt-1 text-xl font-bold text-foreground">{videoCount}</div>
          </div>
          <div className="rounded-[10px] border border-border bg-card p-3">
            <div className="flex items-center gap-1.5 text-[0.74rem] text-dim">
              <Layers size={13} /> Playlists
            </div>
            <div className="mt-1 text-xl font-bold text-foreground">{playlistCount}</div>
          </div>
          <div className="rounded-[10px] border border-border bg-card p-3">
            <div className="flex items-center gap-1.5 text-[0.74rem] text-dim">
              <FileText size={13} /> Chunks
            </div>
            <div className="mt-1 text-xl font-bold text-foreground">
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
