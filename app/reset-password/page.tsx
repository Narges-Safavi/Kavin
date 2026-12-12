import Link from "next/link";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import PasswordRecoveryForm from "@/components/PasswordRecoveryForm";

export const metadata = { robots: { index: false, follow: false } };

export default function ResetPasswordPage() {
  return (
    <Container className="content-page">
      <PageHeader
        title="رمز عبور تازه"
        description="برای حسابت یک رمز تازه انتخاب کن."
      />
      <PasswordRecoveryForm confirm />
      <p>
        <Link href="/login">بازگشت به ورود</Link>
      </p>
    </Container>
  );
}
