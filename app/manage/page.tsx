import Dashboard from "@/components/panel/Dashboard";
export const metadata = { title: "مدیریت تکآن | کاوین" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; plan?: string }>;
}) {
  const { tab, plan } = await searchParams;
  return (
    <Dashboard
      key={String(tab) + String(plan)}
      admin={true}
      tab={typeof tab === "string" ? tab : "home"}
      plan={typeof plan === "string" ? plan : ""}
    />
  );
}
