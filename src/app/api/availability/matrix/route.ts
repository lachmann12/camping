import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/server/apiError";
import { fetchMatrix } from "@/lib/server/reserveAmerica";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const parkId = Number(searchParams.get("parkId") ?? 392);
    const startDate = String(searchParams.get("startDate") ?? new Date().toISOString().slice(0, 10));
    const startIdx = Number(searchParams.get("startIdx") ?? 0);

    const data = await fetchMatrix(parkId, startDate, startIdx);
    return NextResponse.json({ parkId, startDate, startIdx, ...data });
  } catch (err) {
    return apiError(err);
  }
}