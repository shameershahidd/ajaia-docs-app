import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in | Ajaia Docs" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="card flex w-full max-w-sm flex-col gap-6 p-8">
        <header>
          <h1 className="text-2xl font-semibold">Ajaia Docs</h1>
          <p className="text-sm text-muted">Sign in to continue</p>
        </header>
        <LoginForm />
      </div>
    </main>
  );
}
