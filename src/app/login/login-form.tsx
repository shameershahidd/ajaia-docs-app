"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const DEMO_PASSWORD = "demo1234";
const DEMO_ACCOUNTS = [
  { name: "Alice Chen", email: "alice@ajaia.dev" },
  { name: "Bob Rivera", email: "bob@ajaia.dev" },
  { name: "Carol Okafor", email: "carol@ajaia.dev" },
];

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const pending = pendingEmail !== null;

  async function signIn(email: string, password: string) {
    setError(null);
    setPendingEmail(email);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        signal: AbortSignal.timeout(20_000),
      });
      if (response.ok) {
        // Stay in the pending state until the navigation replaces this page.
        router.replace("/documents");
        router.refresh();
        return;
      }
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "Sign in failed. Please try again.");
    } catch {
      setError("Could not reach the server. Please try again.");
    }
    setPendingEmail(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void signIn(String(form.get("email")), String(form.get("password")));
  }

  return (
    <>
      <form onSubmit={handleSubmit} method="post" className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Email
          <input name="email" type="email" autoComplete="email" required disabled={pending} className="input" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Password
          <input name="password" type="password" autoComplete="current-password" required disabled={pending} className="input" />
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending} className="btn btn-primary py-2">
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <section className="flex flex-col gap-2 border-t border-line pt-5">
        <h2 className="text-sm font-semibold">Demo accounts</h2>
        <p className="text-sm text-muted">
          Password for all accounts: <code className="font-mono">{DEMO_PASSWORD}</code>
        </p>
        <ul className="divide-y divide-line">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{account.name}</p>
                <p className="truncate text-sm text-muted">{account.email}</p>
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => void signIn(account.email, DEMO_PASSWORD)}
                aria-label={`Sign in as ${account.name}`}
                className="btn shrink-0"
              >
                {pendingEmail === account.email ? "Signing in..." : "Sign in"}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
