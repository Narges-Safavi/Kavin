import Container from "@/components/ui/Container";

import TeckonBooking from "@/components/TeckonBooking";
import { getTodayLocal } from "@/lib/date";

export const dynamic = "force-dynamic";
export const metadata = { title: "رزرو فضای تکآن | کاوین" };

export default async function TeckonPage({
  searchParams,
}: {
  searchParams: Promise<{ space?: string }>;
}) {
  const { space } = await searchParams;
  return (
    <Container className="py-8 md:py-12">
      <TeckonBooking
        today={getTodayLocal()}
        preferred={typeof space === "string" ? space : undefined}
      />
    </Container>
  );
}
