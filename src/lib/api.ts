import { NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { HttpError, ValidationError } from "@/lib/errors";

export function jsonError(status: number, error: string, details?: unknown) {
  return NextResponse.json({ error, details }, { status });
}

/** Wraps a route handler so thrown errors become JSON responses. */
export function route<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (error) {
      if (error instanceof HttpError) return jsonError(error.status, error.message, error.details);
      if (error instanceof ZodError) return jsonError(400, "Invalid request body", z.flattenError(error));
      console.error(error);
      return jsonError(500, "Something went wrong");
    }
  };
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON");
  }
}
