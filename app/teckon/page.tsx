import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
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
    <Container className="section">
      <PageHeader
        title="رزرو فضای تکآن"
        description="روز دلخواهت رو انتخاب کن تا ظرفیت سالن، چهار دفتر، اتاق جلسه و کنفرانس رو ببینی."
      />
      <TeckonBooking
        today={getTodayLocal()}
        preferred={typeof space === "string" ? space : undefined}
      />
    </Container>
  );
}
