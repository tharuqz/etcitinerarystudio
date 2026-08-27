import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, KeyRound, Loader2, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({
    meta: [
      { title: "PIN Access — ETTC Itinerary Studio" },
      {
        name: "description",
        content:
          "Enter your secret PIN to open the ETTC Itinerary Studio and load your saved tour itineraries.",
      },
      { property: "og:title", content: "PIN Access — ETTC Itinerary Studio" },
      {
        property: "og:description",
        content: "Simple PIN access to the ETTC Itinerary Studio workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const PIN_MEMORY_KEY = "ettc-studio-pin";

/** A PIN is only an account identifier — it maps to one fixed cloud workspace. */
function credentialsFor(pin: string) {
  return {
    email: `pin-${pin}@ettc-studio.app`,
    password: `ettc-studio-pin-${pin}-workspace`,
  };
}

/** Surface the real Supabase message so setup problems are diagnosable. */
function describeAuthError(err: unknown): string | null {
  const message = err instanceof Error ? err.message : typeof err === "string" ? err : null;
  if (!message) return null;
  if (/signups? not allowed|signup is disabled/i.test(message)) {
    return "Sign-ups are disabled in your Supabase project. Enable Authentication > Sign In / Providers > Email > Allow new users to sign up.";
  }
  if (/email address .* is invalid|email_address_invalid/i.test(message)) {
    return "Supabase rejected the generated workspace email. Turn off strict email validation, or disable 'Confirm email' for the Email provider.";
  }
  return message;
}

function generatePin() {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(100000 + (bytes[0]! % 900000));
}

function AuthPage() {
  const navigate = useNavigate();
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [newPin, setNewPin] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const remembered = window.localStorage.getItem(PIN_MEMORY_KEY);
    if (remembered) setPin(remembered);
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/studio", replace: true });
    });
  }, [navigate]);

  const enter = async (value: string) => {
    setBusy(true);
    setError(null);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword(credentialsFor(value));
      if (signInError) throw signInError;
      window.localStorage.setItem(PIN_MEMORY_KEY, value);
      navigate({ to: "/studio", replace: true });
    } catch (err) {
      setError(
        describeAuthError(err) ??
          "That PIN doesn't match a workspace. Check the digits or create a new workspace.",
      );
    } finally {
      setBusy(false);
    }
  };

  const createWorkspace = async () => {
    setBusy(true);
    setError(null);
    try {
      const fresh = generatePin();
      const { error: signUpError } = await supabase.auth.signUp(credentialsFor(fresh));
      if (signUpError) throw signUpError;
      window.localStorage.setItem(PIN_MEMORY_KEY, fresh);
      setNewPin(fresh);
      setPin(fresh);
    } catch (err) {
      setError(describeAuthError(err) ?? "Could not create a workspace right now. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="etc-shell flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-[1.6rem] border border-white/12 bg-white/8 p-1.5 shadow-2xl backdrop-blur-xl">
          <div className="rounded-[1.3rem] bg-white p-7">
            <div className="flex flex-col items-center text-center">
              <img src="/logo.svg" alt="Explore Trails Ceylon Tours" className="h-16 w-auto" />
              <h1 className="mt-5 font-display text-xl font-extrabold tracking-[0.1em] text-navy uppercase">
                ETTC Itinerary Studio
              </h1>
              <p className="mt-2 font-body text-[13px] text-ink/65">
                Enter your secret PIN to open your saved workspace.
              </p>
            </div>

            {newPin ? (
              <div className="mt-7 space-y-4">
                <div className="rounded-2xl border border-accent/30 bg-accent/8 p-5 text-center">
                  <p className="text-[10px] font-extrabold tracking-[0.18em] text-accent-deep uppercase">
                    Your new workspace PIN
                  </p>
                  <p className="mt-2 font-display text-4xl font-extrabold tracking-[0.32em] text-navy">
                    {newPin}
                  </p>
                  <button
                    className="etc-btn-ghost mx-auto mt-4"
                    onClick={() => {
                      void navigator.clipboard.writeText(newPin);
                      setCopied(true);
                    }}
                  >
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied" : "Copy PIN"}
                  </button>
                </div>
                <p className="text-center text-[12px] text-ink/65">
                  Save it somewhere safe — it is the only key to this workspace.
                </p>
                <button
                  className="etc-btn-primary w-full"
                  disabled={busy}
                  onClick={() => void enter(newPin)}
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  Open the studio
                </button>
              </div>
            ) : (
              <>
                <form
                  className="mt-7 space-y-4"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void enter(pin);
                  }}
                >
                  <div>
                    <label className="etc-label text-center">Secret PIN</label>
                    <input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="000000"
                      maxLength={6}
                      required
                      className="etc-input text-center font-display text-2xl font-extrabold tracking-[0.4em] text-navy"
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    />
                  </div>

                  {error && (
                    <p className="rounded-lg bg-red-50 px-3 py-2 text-[12px] font-semibold text-red-700">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="etc-btn-primary w-full"
                    disabled={busy || pin.length < 6}
                  >
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
                    Enter the studio
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3">
                  <span className="h-px flex-1 bg-navy/10" />
                  <span className="text-[10px] font-bold tracking-[0.18em] text-ink/45 uppercase">or</span>
                  <span className="h-px flex-1 bg-navy/10" />
                </div>

                <button className="etc-btn-ghost w-full" disabled={busy} onClick={() => void createWorkspace()}>
                  <Sparkles className="h-4 w-4" /> Create a new workspace PIN
                </button>
              </>
            )}
          </div>
        </div>
        <p className="mt-5 text-center text-[11px] tracking-[0.14em] text-white/50 uppercase">
          Internal tool · Explore Trails Ceylon Tours
        </p>
      </div>
    </main>
  );
}
