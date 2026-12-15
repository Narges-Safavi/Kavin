import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/session";
import Container from "@/components/ui/Container";

import TeckonBooking from "@/components/TeckonBooking";
import { getTodayLocal } from "@/lib/date";

export const dynamic = "force-dynamic";
export const metadata = { title: "رزرو فضای تکآن | کاوین" };

export default async function TeckonPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { space, day, seats, hour, qty } = await searchParams;
  const today = getTodayLocal();
  const date =
    typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= today
      ? day
      : today;
  return (
    <Container className="py-8 md:py-12">
      <TeckonBooking
        signedIn={(await cookies()).has(SESSION_COOKIE)}
        today={date}
        initialSeats={
          typeof seats === "string"
            ? Array.from(
                new Set(
                  seats
                    .split(",")
                    .map(Number)
                    .filter((n) => Number.isInteger(n) && n > 0 && n <= 60),
                ),
              )
            : []
        }
        initialHour={hour ? Number(hour) : undefined}
        initialQty={Number(qty) || 1}
        preferred={typeof space === "string" ? space : undefined}
      />
    </Container>
  );
}
