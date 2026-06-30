import { NextResponse } from "next/server";
import { apiError } from "@/lib/server/apiError";
import { getCampgroundMapSvgs } from "@/lib/server/siteDetails";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ parkId: string }> },
) {
  try {
    const { parkId: parkIdParam } = await params;
    const parkId = Number(parkIdParam);
    const data = await getCampgroundMapSvgs(parkId);
    return NextResponse.json({ parkId, ...data });
  } catch (err) {
    return apiError(err);
  }
}