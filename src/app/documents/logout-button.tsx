"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  /** Resolving false cancels the logout. */
  beforeLogout?: () => Promise<boolean>;
};

export function LogoutButton({ beforeLogout }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function logout() {
    setPending(true);
    setFailed(false);
    if (beforeLogout && !(await beforeLogout())) {
      setPending(false);
      return;
    }
    const response = await fetch("/api/auth/logout", { method: "POST", signal: AbortSignal.timeout(20_000) }).catch(() => null);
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
        className="btn"
      >
        {pending ? "Logging out..." : "Log out"}
      </button>
      {failed && (
        <p role="alert" className="text-sm text-danger">
          Could not log out. Please try again.
        </p>
      )}
    </>
  );
}
