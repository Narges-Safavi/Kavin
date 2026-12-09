import Link from "next/link";
import LoginForm from "@/components/LoginForm";

export default function LoginPage() {
  return (
    <>
      <h1 tabIndex={-1}>به کاوین خوش آمدی.</h1>
      <p>برای دیدن رزروهایت وارد حساب کاربری شو.</p>
      <LoginForm />
      <p>
        <Link href="/forgot-password">رمزت را فراموش کرده‌ای؟</Link>
      </p>
    </>
  );
}
