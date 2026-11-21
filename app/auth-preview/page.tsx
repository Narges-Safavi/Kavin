"use client";

import { useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import styles from "./auth-preview.module.css";

export default function AuthPreviewPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const reduceMotion = useReducedMotion();

  const isLogin = mode === "login";

  function toggleMode() {
    setMode((current) => (current === "login" ? "signup" : "login"));
  }

  return (
    <Container className="section">
      <PageHeader
        title="پیش‌نمایش ورود و ثبت‌نام"
        description="نمونهٔ نمایشی برای بررسی طراحی؛ به حساب کاربری متصل نیست."
      />

      <div className={styles.preview} data-mode={mode}>
        <section className={styles.formPanel}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reduceMotion ? 0 : 0.2,
                ease: "easeInOut",
              }}
            >
              <h2>{isLogin ? "ورود به کاوین" : "ساخت حساب کاربری"}</h2>

              <p className={styles.description}>
                {isLogin
                  ? "برای ادامه، وارد حساب خودت شو."
                  : "برای شروع، حساب خودت را بساز."}
              </p>

              <form
                className={styles.form}
                onSubmit={(event) => event.preventDefault()}
              >
                <Input
                  id="preview-username"
                  label="نام کاربری"
                  type="text"
                  autoComplete="off"
                />

                {!isLogin && (
                  <Input
                    id="preview-email"
                    label="ایمیل — اختیاری"
                    type="email"
                    autoComplete="off"
                  />
                )}

                <Input
                  id="preview-password"
                  label="رمز عبور"
                  type="password"
                  autoComplete="new-password"
                />

                <Button type="submit" disabled>
                  {isLogin
                    ? "ورود — نمونهٔ نمایشی"
                    : "ثبت‌نام — نمونهٔ نمایشی"}
                </Button>
              </form>
            </motion.div>
          </AnimatePresence>
        </section>

        <section className={styles.welcomePanel}>
          <h2>{isLogin ? "اولین بارته اینجایی؟" : "خوش برگشتی!"}</h2>

          <p>
            {isLogin
              ? "برای روز کاری بعدی‌ات، یک جای خوب پیدا کن."
              : "وارد حسابت شو و رزروهایت را مدیریت کن."}
          </p>

          <button
            type="button"
            className={styles.switchButton}
            onClick={toggleMode}
          >
            {isLogin ? "ساخت حساب کاربری" : "ورود به حساب"}
          </button>
        </section>
      </div>
    </Container>
  );
}