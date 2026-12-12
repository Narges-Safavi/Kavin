import PasswordRecoveryForm from "@/components/PasswordRecoveryForm";
import Link from "next/link";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  const enabled = process.env.KAVIN_PASSWORD_RESET_ENABLED === "1";
  return (
    <Container className="content-page">
      <PageHeader
        title="رمزت را فراموش کرده‌ای؟"
        description={
          enabled
            ? "ایمیل حسابت رو وارد کن تا لینک بازیابی رو دریافت کنی."
            : "بازیابی رمز عبور فعلاً در دسترس نیست."
        }
      />
      {enabled && <PasswordRecoveryForm />}
      <p>
        <Link href="/login">بازگشت به ورود</Link>
      </p>
    </Container>
  );
}
