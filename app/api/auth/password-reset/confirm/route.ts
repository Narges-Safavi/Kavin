import { NextRequest, NextResponse } from "next/server";
import { apiRequest } from "@/lib/api";
import { errorResponse, rejectCrossOrigin } from "@/lib/session";

export async function POST(request: NextRequest) {
  const denied = rejectCrossOrigin(request);
  if (denied) return denied;
  try {
    const data = await apiRequest<{ detail: string }>(
      "/auth/password-reset/confirm/",
      {
        method: "POST",
        body: await request.json(),
      },
    );
    return NextResponse.json(data);
  } catch (error) {
    return errorResponse(error);
  }
}
