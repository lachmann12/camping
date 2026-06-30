import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/server/apiError";
import { fetchSiteDetails } from "@/lib/server/siteDetails";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ siteId: string }> },
) {
  try {
    const { siteId } = await params;
    const parkId = Number(request.nextUrl.searchParams.get("parkId") ?? 392);
    const data = await fetchSiteDetails(parkId, siteId);
    return NextResponse.json({ parkId, ...data });
  } catch (err) {
    return apiError(err);
  }
}