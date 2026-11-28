"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play } from "lucide-react";
import { authClient } from "@repo/auth/client";
import { AuthStudioShowcase } from "@/modules/stageshow/AuthStudioShowcase";
import { ThemeToggle } from "@/modules/workspace/ui/components/ThemeToggle";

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
    <div className="auth-shell" style={{ position: "relative" }}>
      <div style={{ position: "absolute", top: 20, right: 20, zIndex: 10 }}>
        <ThemeToggle showLabel />
      </div>

      <div className="glass-panel" style={styles.card}>
        <div style={styles.brandRow}>
          <div style={styles.logoIcon} aria-hidden="true">
            <Play size={14} fill="#ffffff" strokeWidth={2} style={{ transform: "translateX(1px)" }} />
          </div>
          <div>
            <h1 style={styles.title}>
              {isSignup ? "Create your YT-RAG account" : "Sign in to YT-RAG Studio"}
            </h1>
            <p style={styles.subtitle}>
              Save playlists, timestamped Q&amp;A threads, and citations across sessions.
            </p>
          </div>
        </div>

        {(enableGoogle || enableGithub) && (
          <div style={styles.oauthStack}>
            {enableGoogle && (
              <button
                type="button"
                className="btn-secondary"
                style={styles.oauthBtn}
                onClick={() => handleOAuth("google")}
              >
                Continue with Google
              </button>
            )}
            {enableGithub && (
              <button
                type="button"
                className="btn-secondary"
                style={styles.oauthBtn}
                onClick={() => handleOAuth("github")}
              >
                Continue with GitHub
              </button>
            )}
            <div style={styles.divider}>
              <span style={styles.dividerLine} />
              <span style={styles.dividerText}>or continue with email</span>
              <span style={styles.dividerLine} />
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={styles.form}>
          {isSignup && (
            <label style={styles.field}>
              <span style={styles.label}>Full name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ada Lovelace"
                className="input-field"
              />
            </label>
          )}

          <label style={styles.field}>
            <span style={styles.label}>Email address</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </label>

          <label style={styles.field}>
            <span style={styles.label}>Password</span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="input-field"
            />
          </label>

          {error && <div style={styles.errorBox}>{error}</div>}

          <button
            type="submit"
            className="btn-primary"
            disabled={isLoading}
            style={styles.submitBtn}
          >
            {isLoading
              ? isSignup
                ? "Creating account..."
                : "Signing in..."
              : isSignup
                ? "Create Account"
                : "Sign In"}
          </button>
        </form>

        <p style={styles.footerText}>
          {isSignup ? "Already have an account? " : "New to YT-RAG? "}
          <Link href={isSignup ? "/login" : "/signup"} style={styles.footerLink}>
            {isSignup ? "Sign in" : "Create an account"}
          </Link>
        </p>
      </div>
    </div>
  );
};

const styles: { [key: string]: React.CSSProperties } = {
  card: {
    width: "100%",
    padding: "30px",
    borderRadius: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  brandRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
  },
  logoIcon: {
    width: "36px",
    height: "36px",
    flexShrink: 0,
    borderRadius: "9px",
    background: "var(--primary)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: "1.22rem",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    color: "var(--text-main)",
    marginBottom: "4px",
  },
  subtitle: {
    fontSize: "0.82rem",
    color: "var(--text-muted)",
    lineHeight: 1.45,
  },
  oauthStack: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  oauthBtn: {
    width: "100%",
    justifyContent: "center",
    padding: "10px 14px",
  },
  divider: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginTop: "6px",
  },
  dividerLine: {
    flex: 1,
    height: "1px",
    background: "var(--border-subtle)",
  },
  dividerText: {
    fontSize: "0.74rem",
    color: "var(--text-dim)",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "14px",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  label: {
    fontSize: "0.78rem",
    fontWeight: 600,
    color: "var(--text-muted)",
  },
  errorBox: {
    padding: "10px 12px",
    borderRadius: "8px",
    background: "var(--danger-bg)",
    border: "1px solid var(--danger-border)",
    color: "var(--danger-text)",
    fontSize: "0.82rem",
  },
  submitBtn: {
    width: "100%",
    justifyContent: "center",
    padding: "11px 16px",
    marginTop: "4px",
  },
  footerText: {
    fontSize: "0.82rem",
    color: "var(--text-muted)",
    textAlign: "center",
  },
  footerLink: {
    color: "var(--accent-text)",
    fontWeight: 600,
  },
};
