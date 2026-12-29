"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/lib/constants";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with";
              width?: number;
              shape?: "rectangular" | "pill" | "circle" | "square";
            }
          ) => void;
        };
      };
    };
  }
}

const RAW_GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const GOOGLE_CLIENT_ID =
  RAW_GOOGLE_CLIENT_ID &&
  !RAW_GOOGLE_CLIENT_ID.startsWith("your_") &&
  !RAW_GOOGLE_CLIENT_ID.includes("placeholder")
    ? RAW_GOOGLE_CLIENT_ID
    : "";

const subscribeNoop = () => () => {};

interface AuthSplitViewProps {
  initialMode: "login" | "register";
}

function getPasswordStrength(pw: string): {
  score: number;
  label: string;
  color: string;
} {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score, label: "Weak (min 8 chars)", color: "bg-rose-500" };
  if (score === 2) return { score, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score, label: "Strong", color: "bg-blue-500" };
  return { score, label: "Secure (Bcrypt 12x)", color: "bg-emerald-500" };
}

export function AuthSplitView({ initialMode }: AuthSplitViewProps) {
  const router = useRouter();
  const { login, loginWithGoogle, register, isLoading } = useAuth();

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const isClient = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleGoogleCredential = useCallback(
    async (response: { credential?: string }) => {
      if (!response.credential) {
        setErrorMsg("Google Sign-In did not return a valid credential.");
        return;
      }
      setErrorMsg(null);
      try {
        await loginWithGoogle(response.credential);
        router.push(ROUTES.HOME);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Google authentication failed. Please try again."
        );
      }
    },
    [loginWithGoogle, router]
  );

  useEffect(() => {
    if (!isClient || !GOOGLE_CLIENT_ID || !googleButtonRef.current) return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleButtonRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (res) => {
          void handleGoogleCredential(res);
        },
      });
      googleButtonRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "filled_black",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 400,
      });
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existingScript) {
      existingScript.addEventListener("load", initGoogle);
      return () => existingScript.removeEventListener("load", initGoogle);
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = initGoogle;
    document.head.appendChild(script);

    return () => {
      script.onload = null;
    };
  }, [handleGoogleCredential, isClient]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    try {
      if (mode === "login") {
        await login({ email, password });
      } else {
        await register({ email, password, full_name: fullName });
      }
      router.push(ROUTES.HOME);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Authentication failed. Please try again."
      );
    }
  };

  return (
    <div className="bg-obsidian-grid flex min-h-screen flex-col lg:flex-row">
      {/* Left Column: Brand + Masterclass Preview Card + Metrics */}
      <section className="flex flex-1 flex-col justify-between border-b border-white/[0.08] p-8 lg:border-b-0 lg:border-r lg:p-12">
        <div className="flex items-center justify-between">
          <Link href={ROUTES.HOME} className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 text-white shadow-lg shadow-indigo-500/30">
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-tight text-white">
                  RKSkillTube
                </span>
                <span className="rounded border border-indigo-400/30 bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-300">
                  PRO
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Where Engineers Master Real Systems
              </p>
            </div>
          </Link>

          <Link
            href={ROUTES.HOME}
            className="rounded-xl border border-white/[0.08] bg-[#181C24] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-indigo-500/40 hover:text-white"
          >
            Browse Catalog
          </Link>
        </div>

        {/* Center Preview Card */}
        <div className="my-10 rounded-3xl border border-white/[0.08] bg-[#111827]/80 p-6 shadow-2xl backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                ACTIVE TRACK
              </span>
              <span className="font-mono text-slate-400">sys-eng · v2.4</span>
            </div>
            <span className="font-mono text-[11px] text-emerald-300">
              Cryptographically Verified
            </span>
          </div>

          {/* Mini System Diagram */}
          <div className="mt-4 rounded-2xl border border-white/[0.06] bg-[#0B0F17] p-5">
            <div className="flex items-center justify-between font-mono text-[10px] text-slate-400">
              <div className="flex gap-2">
                <span className="rounded bg-white/10 px-2 py-0.5 text-white">4K UHD</span>
                <span className="rounded bg-indigo-600/80 px-2 py-0.5 text-white">60 FPS</span>
              </div>
              <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                24/24 Labs
              </span>
            </div>

            <div className="my-7 flex items-center justify-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-indigo-400/50 bg-indigo-500/10 font-mono text-[10px] text-indigo-200">
                RAFT-01
              </div>
              <div className="h-px w-8 bg-gradient-to-r from-indigo-400 to-emerald-400" />
              <div className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/60 bg-emerald-500/15 font-mono text-[10px] font-semibold text-emerald-200">
                LEADER
              </div>
              <div className="h-px w-8 bg-gradient-to-r from-emerald-400 to-indigo-400" />
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-indigo-400/50 bg-indigo-500/10 font-mono text-[10px] text-indigo-200">
                RAFT-02
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono">14:32 / 38:45</span>
              <span>Lesson 8: Leader Election</span>
            </div>
          </div>

          <div className="mt-5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-400">
              Masterclass Track · By Alex Chen, Staff Eng
            </p>
            <h2 className="mt-1 text-xl font-bold text-white">
              Distributed Systems &amp; Event-Driven Architecture in Go
            </h2>
          </div>

          <div className="mt-4 rounded-2xl border border-violet-500/20 bg-[#181C24] p-3.5 text-xs">
            <div className="flex items-center justify-between text-violet-300">
              <span className="font-semibold">Gemini Study Companion</span>
              <span className="font-mono text-[10px] text-slate-400">Timestamp 14:32</span>
            </div>
            <p className="mt-1 text-slate-300">
              &ldquo;In Raft consensus, avoiding split-brain requires a strict quorum of (N/2)+1 nodes before commits.&rdquo;
            </p>
          </div>
        </div>

        {/* Bottom Stats */}
        <div className="grid grid-cols-3 gap-4 border-t border-white/[0.06] pt-6">
          <div>
            <p className="text-xl font-bold text-white">100K+</p>
            <p className="text-xs text-slate-400">Engineers Learning</p>
          </div>
          <div>
            <p className="text-xl font-bold text-white">1,200+</p>
            <p className="text-xs text-slate-400">Curricula &amp; Videos</p>
          </div>
          <div>
            <p className="text-xl font-bold text-emerald-400">100%</p>
            <p className="text-xs text-slate-400">Tamper-Proof Ledger</p>
          </div>
        </div>
      </section>

      {/* Right Column: Auth Form */}
      <section className="flex flex-1 items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          {/* Segmented Log In / Sign Up Switch */}
          <div className="grid grid-cols-2 rounded-2xl border border-white/[0.08] bg-[#111827] p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === "login"
                  ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg(null);
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition ${
                mode === "register"
                  ? "bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Sign Up
            </button>
          </div>

          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              {mode === "login" ? "Welcome Back, Engineer" : "Create Your Account"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              {mode === "login"
                ? "Continue your structured learning roadmap or creator studio session."
                : "Join RKSkillTube to track courses, earn certificates, and build systems."}
            </p>
          </div>

          {/* Google OAuth Button */}
          <div className="relative h-11 w-full overflow-hidden rounded-xl">
            <button
              type="button"
              onClick={() => {
                if (!GOOGLE_CLIENT_ID) {
                  setErrorMsg(
                    "Google Sign-In is not configured yet. Replace the placeholder NEXT_PUBLIC_GOOGLE_CLIENT_ID in frontend/.env.local with a real Google OAuth Client ID."
                  );
                }
              }}
              className="group flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/10 bg-[#181C24] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:border-white/25 hover:bg-[#1E232E]"
            >
              <svg
                className="h-4 w-4 transition-transform group-hover:scale-110"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5.1 3.7-8.9z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3 0-.8.1-1.6.4-2.3L1.9 7.3C.7 9.7 0 12 0 12s.7 2.3 1.9 4.7l3.7-1.9z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2-6.4-4.8L1.9 16.4C3.7 20.4 7.5 23 12 23z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            {isClient && GOOGLE_CLIENT_ID && (
              <div
                ref={googleButtonRef}
                aria-label="Continue with Google"
                className="absolute inset-0 z-10 flex scale-125 items-center justify-center opacity-0"
              />
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
              Or continue with email
            </span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivers"
                  className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#181C24] px-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label className="font-medium text-slate-300">
                  Work or GitHub Email
                </label>
                <span className="font-mono text-[11px] text-slate-500">
                  dev@domain.com
                </span>
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex.rivers@example.com"
                className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#181C24] px-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label className="font-medium text-slate-300">Password</label>
                <span className="text-[11px] text-indigo-400">
                  {mode === "login" ? "Min 8 characters" : "Bcrypt 12 rounds"}
                </span>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={mode === "register" ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="h-11 w-full rounded-xl border border-white/[0.08] bg-[#181C24] pl-3.5 pr-12 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {/* Password Strength Meter */}
              {password.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-slate-400">Password Entropy:</span>
                    <span className="text-emerald-400">{strength.label}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1 rounded-full transition ${
                          strength.score >= step ? strength.color : "bg-white/10"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-400">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 bg-[#181C24] accent-indigo-600"
                />
                Remember this workstation
              </label>
              <span className="font-mono text-[11px] text-emerald-400">
                JWT + Rotate
              </span>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-60"
            >
              {isLoading
                ? "Authenticating..."
                : mode === "login"
                ? "Launch Workspace →"
                : "Create Engineer Account →"}
            </button>
          </form>

          {/* Security Footer */}
          <div className="grid grid-cols-3 rounded-xl border border-white/[0.06] bg-[#0B0F17] py-2.5 text-center font-mono text-[10px] text-slate-400">
            <span>SHA-256 Refresh</span>
            <span className="border-x border-white/[0.06]">JWT 15m TTL</span>
            <span>RBAC Enforced</span>
          </div>
        </div>
      </section>
    </div>
  );
}
