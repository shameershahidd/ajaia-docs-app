"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function logout() {
    setPending(true);
    setFailed(false);
    const response = await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    if (response?.ok) {
      router.replace("/login");
      router.refresh();
      return;
    }
    setPending(false);
    setFailed(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void logout()}
        disabled={pending}
        className="rounded-md border border-foreground/20 px-3 py-2 disabled:opacity-50"
      >
        {pending ? "Logging out..." : "Log out"}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-600">
          Could not log out. Please try again.
        </p>
      )}
    </>
  );
}
