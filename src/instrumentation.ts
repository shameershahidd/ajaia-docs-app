import { sessionSecret } from "@/lib/session";

/** Runs once when a server instance starts: stop at once on bad configuration. */
export function register() {
  if (process.env.NODE_ENV === "production") sessionSecret();
}
