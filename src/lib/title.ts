import { z } from "zod";

/** Shared by the API and the editor, so keep it free of server imports. */
export const titleSchema = z
  .string()
  .trim()
  .min(1, "Title cannot be empty.")
  .max(200, "Title cannot be longer than 200 characters.")
  // Postgres text cannot hold NUL.
  .refine((title) => !title.includes("\0"), "Title contains an invalid character.");
