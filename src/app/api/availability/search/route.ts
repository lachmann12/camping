import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/server/apiError";
import { fetchSearch } from "@/lib/server/reserveAmerica";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const parkId = Number(searchParams.get("parkId") ?? 392);
    const arrival = String(searchParams.get("arrival") ?? new Date().toISOString().slice(0, 10));
    const nights = Number(searchParams.get("nights") ?? 2);
    const startIdx = Number(searchParams.get("startIdx") ?? 0);

    const data = await fetchSearch(parkId, arrival, nights, startIdx);
    return NextResponse.json({ parkId, startIdx, ...data });
  } catch (err) {
    return apiError(err);
  }
}