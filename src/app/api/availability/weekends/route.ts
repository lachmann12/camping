import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/server/apiError";
import { scanWeekends, type WeekendTripType } from "@/lib/server/weekends";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const parkId = Number(searchParams.get("parkId") ?? 392);
    const weeks = Math.min(Number(searchParams.get("weeks") ?? 8), 16);
    const from = searchParams.get("from") ? String(searchParams.get("from")) : undefined;
    const tripTypes = searchParams.get("trips")
      ? String(searchParams.get("trips"))
          .split(",")
          .filter(Boolean) as WeekendTripType[]
      : undefined;

    const data = await scanWeekends(parkId, weeks, from, tripTypes);
    return NextResponse.json(data);
  } catch (err) {
    return apiError(err);
  }
}