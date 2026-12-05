"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const DEMO_PASSWORD = "demo1234";
const DEMO_ACCOUNTS = [
  { name: "Alice", email: "alice@ajaia.dev" },
  { name: "Bob", email: "bob@ajaia.dev" },
  { name: "Carol", email: "carol@ajaia.dev" },
];

const inputClass = "rounded-md border border-foreground/20 bg-transparent px-3 py-2";
const buttonClass = "rounded-md border border-foreground/20 px-3 py-2 disabled:opacity-50";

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
        <label className="flex flex-col gap-1 text-sm">
          Email
          <input name="email" type="email" autoComplete="email" required disabled={pending} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Password
          <input name="password" type="password" autoComplete="current-password" required disabled={pending} className={inputClass} />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button type="submit" disabled={pending} className="rounded-md bg-foreground px-3 py-2 text-background disabled:opacity-50">
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <section className="flex flex-col gap-3 rounded-md border border-foreground/20 p-4">
        <h2 className="font-medium">Demo accounts</h2>
        <p className="text-sm">
          Password for all accounts: <code className="font-mono">{DEMO_PASSWORD}</code>
        </p>
        {DEMO_ACCOUNTS.map((account) => (
          <button
            key={account.email}
            type="button"
            disabled={pending}
            onClick={() => void signIn(account.email, DEMO_PASSWORD)}
            className={buttonClass}
          >
            {pendingEmail === account.email ? "Signing in..." : `Sign in as ${account.name}`}
          </button>
        ))}
      </section>
    </>
  );
}
