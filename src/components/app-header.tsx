import Link from "next/link";
import { LogoutButton } from "@/app/documents/logout-button";

export function AppHeader({ userName }: { userName: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
      <Link href="/documents" className="text-lg font-semibold">
        Ajaia Docs
      </Link>
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted">{userName}</span>
        <LogoutButton />
      </div>
    </header>
  );
}
