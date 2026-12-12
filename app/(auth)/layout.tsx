import AuthLayout from "@/components/auth/AuthLayout";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <AuthLayout>{children}</AuthLayout>;
}
