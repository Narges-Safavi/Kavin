// این فایل فقط تو route handlerهای سمت سرور استفاده می‌شود، نه تو کامپوننت‌های کلاینت.
import { NextRequest, NextResponse } from "next/server";
import { ApiError } from "@/lib/api";
import type { AuthUser } from "@/lib/auth";

export const SESSION_COOKIE = "kavin_token";

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 7, // هفت روز
};

// شکل جواب ورود/ثبت‌نام Django.
export type DjangoAuthResponse = {
  token: string;
  user: AuthUser;
};

export function errorResponse(error: unknown) {
  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { code: "parse_error", detail: "ساختار داده‌های ارسالی معتبر نیست." },
      { status: 400 },
    );
  }
  if (error instanceof ApiError) {
    return NextResponse.json(
      { code: error.code, detail: error.message, errors: error.errors },
      { status: error.status === 0 ? 502 : error.status },
    );
  }
  return NextResponse.json(
    { code: "unknown_error", detail: "خطایی رخ داد. دوباره تلاش کنید." },
    { status: 500 },
  );
}
// Browser writes must come from this application. Server-to-server clients may
// omit Origin, but cross-site Fetch Metadata is rejected even without Origin.
export function rejectCrossOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host") ?? request.nextUrl.host;
  const expected =
    process.env.KAVIN_PUBLIC_ORIGIN ?? `${request.nextUrl.protocol}//${host}`;
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && origin !== expected)
  ) {
    return NextResponse.json(
      { code: "permission_denied", detail: "این درخواست مجاز نیست." },
      { status: 403 },
    );
  }
  return null;
}
