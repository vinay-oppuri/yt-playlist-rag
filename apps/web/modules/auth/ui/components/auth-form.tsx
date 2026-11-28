"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import { authClient } from "@repo/auth/client";
import { Button, Input } from "@repo/ui";
import { AuthStudioShowcase } from "@/modules/stageshow/AuthStudioShowcase";
import { ThemeToggle } from "@/modules/workspace/ui/components/theme-toggle";

interface AuthFormProps {
  mode: "login" | "signup";
}

export const AuthForm: React.FC<AuthFormProps> = ({ mode }) => {
  const router = useRouter();
  const isSignup = mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const enableGoogle = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true";
  const enableGithub = process.env.NEXT_PUBLIC_ENABLE_GITHUB_AUTH === "true";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (isSignup) {
        const res = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Could not create account.");
          return;
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message || "Invalid email or password.");
          return;
        }
      }

      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuth = async (provider: "google" | "github") => {
    setError(null);
    try {
      await authClient.signIn.social({
        provider,
        callbackURL: "/",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : `Could not sign in with ${provider}.`);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <div className="absolute top-5 right-5 z-10">
        <ThemeToggle showLabel />
      </div>

      <div className="mx-auto grid w-full max-w-[1180px] flex-1 grid-cols-[minmax(0,440px)] items-center justify-center gap-6 px-5 pt-18 pb-8 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:gap-12 lg:px-6 lg:py-8">
        <div className="flex w-full flex-col gap-5 rounded-2xl border border-border bg-card p-7.5 shadow-xs">
          <div className="flex items-start gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-primary"
              aria-hidden="true"
            >
              <Play size={14} fill="#ffffff" strokeWidth={2} className="translate-x-[1px]" />
            </div>
            <div>
              <h1 className="mb-1 text-[1.22rem] font-bold tracking-tight text-foreground">
                {isSignup ? "Create your YT-RAG account" : "Sign in to YT-RAG Studio"}
              </h1>
              <p className="text-[0.82rem] leading-snug text-muted-foreground">
                Save playlists, timestamped Q&amp;A threads, and citations across sessions.
              </p>
            </div>
          </div>

          {(enableGoogle || enableGithub) && (
            <div className="flex flex-col gap-2.5">
              {enableGoogle && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-center"
                  onClick={() => handleOAuth("google")}
                >
                  Continue with Google
                </Button>
              )}
              {enableGithub && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-center"
                  onClick={() => handleOAuth("github")}
                >
                  Continue with GitHub
                </Button>
              )}
              <div className="mt-1.5 flex items-center gap-2.5">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[0.74rem] text-dim">or continue with email</span>
                <span className="h-px flex-1 bg-border" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {isSignup && (
              <label className="flex flex-col gap-1.5">
                <span className="text-[0.78rem] font-semibold text-muted-foreground">
                  Full name
                </span>
                <Input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ada Lovelace"
                />
              </label>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-[0.78rem] font-semibold text-muted-foreground">
                Email address
              </span>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[0.78rem] font-semibold text-muted-foreground">
                Password
              </span>
              <Input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </label>

            {error && (
              <div className="rounded-lg border border-danger-border bg-danger-bg px-3 py-2.5 text-[0.82rem] text-danger">
                {error}
              </div>
            )}

            <Button type="submit" disabled={isLoading} className="mt-1 w-full justify-center py-2.5">
              {isLoading
                ? isSignup
                  ? "Creating account..."
                  : "Signing in..."
                : isSignup
                  ? "Create Account"
                  : "Sign In"}
            </Button>
          </form>

          <p className="text-center text-[0.82rem] text-muted-foreground">
            {isSignup ? "Already have an account? " : "New to YT-RAG? "}
            <Link href={isSignup ? "/login" : "/signup"} className="font-semibold text-accent-text">
              {isSignup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </div>

        <div className="hidden w-full min-w-0 lg:block">
          <AuthStudioShowcase />
        </div>
      </div>
    </div>
  );
};
