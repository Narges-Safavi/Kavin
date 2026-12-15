import { NextRequest } from "next/server";
import { rejectCrossOrigin } from "@/lib/session";

type Context = { params: Promise<{ action: string }> };
const base = process.env.KAVIN_TECKON_API_URL ?? "http://127.0.0.1:8098";

async function forward(request: NextRequest, { params }: Context) {
  const { action } = await params;
  const isRead = request.method === "GET";
  if (
    isRead
      ? action !== "availability"
      : !["bookings", "test-payment"].includes(action)
  ) {
    return Response.json({ error: "مسیر پیدا نشد." }, { status: 404 });
  }
  if (!isRead) {
    const blocked = rejectCrossOrigin(request);
    if (blocked) return blocked;
  }
  try {
    const result = await fetch(
      new URL(`/api/${action}${request.nextUrl.search}`, base),
      {
        method: request.method,
        body: isRead ? undefined : await request.text(),
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      },
    );
    return new Response(await result.text(), {
      status: result.status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "سامانهٔ رزرو موقتاً در دسترس نیست." },
      { status: 503 },
    );
  }
}

export const GET = forward;
export const POST = forward;
