"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@repo/auth/client";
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
      <div style={{ position: "absolute", top: 20, right: 20 }}>
        <ThemeToggle showLabel />
      </div>
      <div className="glass-panel" style={styles.card}>
        <div style={styles.brandRow}>
          <div style={styles.logoIcon}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"
                fill="var(--accent-yt)"
              />
              <polygon points="10 15 15 12 10 9" fill="#ffffff" />
            </svg>
          </div>
          <div>
            <h1 style={styles.title} className="gradient-text">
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
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    background: "var(--bg-deep)",
  },
  card: {
    width: "100%",
    maxWidth: "440px",
    padding: "32px",
    borderRadius: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "22px",
  },
  brandRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: "14px",
  },
  logoIcon: {
    width: "40px",
    height: "40px",
    flexShrink: 0,
    borderRadius: "10px",
    background: "rgba(255, 42, 42, 0.12)",
    border: "1px solid rgba(255, 42, 42, 0.25)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: "1.25rem",
    fontWeight: 800,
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
