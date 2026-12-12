import { rejectCrossOrigin } from "@/lib/session";
import { NextRequest, NextResponse } from "next/server";
import { ApiError, apiRequest } from "@/lib/api";
import { SESSION_COOKIE, errorResponse } from "@/lib/session";

export async function POST(request: NextRequest) {
  const denied = rejectCrossOrigin(request);
  if (denied) return denied;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    try {
      await apiRequest<void>("/auth/logout/", { method: "POST", token });
    } catch (error) {
      // A revoked/expired token is already logged out. A network failure needs retry.
      if (!(error instanceof ApiError && error.status === 401))
        return errorResponse(error);
    }
  }
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
