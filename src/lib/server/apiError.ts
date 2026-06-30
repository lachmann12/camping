import { NextResponse } from "next/server";

export function apiError(err: unknown) {
  console.error(err);
  return NextResponse.json(
    { error: err instanceof Error ? err.message : "Unknown error" },
    { status: 500 },
  );
}