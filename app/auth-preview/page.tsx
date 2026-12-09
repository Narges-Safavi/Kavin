"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import WorkspaceScene from "@/components/auth/WorkspaceScene";
import Container from "@/components/ui/Container";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import styles from "@/components/auth/AuthPanel.module.css";

type FormMode = "login" | "signup";

export default function AuthPreviewPage() {
  const [mode, setMode] = useState<FormMode>("login");
  const reduceMotion = useReducedMotion();

  const headingRefs = useRef<Record<FormMode, HTMLHeadingElement | null>>({
    login: null,
    signup: null,
  });

  const shouldFocusHeading = useRef(false);
  const isLogin = mode === "login";

  function toggleMode() {
    shouldFocusHeading.current =
      window.matchMedia("(max-width: 600px)").matches;

    setMode((current) => (current === "login" ? "signup" : "login"));
  }

  useEffect(() => {
    if (!shouldFocusHeading.current) return;

    const heading = headingRefs.current[mode];

    if (!heading) return;

    // Let the click and the newly active form finish updating before focus moves.
    const frame = requestAnimationFrame(() => {
      shouldFocusHeading.current = false;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({
        behavior: reduceMotion ? "instant" : "smooth",
        block: "start",
        inline: "nearest",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [mode, reduceMotion]);

  return (
    <Container className="section">
      <PageHeader
        title="پیش‌نمایش ورود و ثبت‌نام"
        description="نمونهٔ نمایشی برای بررسی طراحی؛ به حساب کاربری متصل نیست."
      />

      <div className={styles.preview} data-mode={mode}>
        <section className={styles.formPanel} style={{ display: "grid" }}>
          {(["login", "signup"] as const).map((formMode) => {
            const active = mode === formMode;
            const loginForm = formMode === "login";

            return (
              <motion.div
                key={formMode}
                inert={!active}
                aria-hidden={!active}
                initial={false}
                animate={{ opacity: active ? 1 : 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.25,
                  ease: "easeInOut",
                }}
                style={{
                  gridArea: "1 / 1",
                  minWidth: 0,
                  pointerEvents: active ? "auto" : "none",
                }}
              >
                <h2
                  ref={(element) => {
                    headingRefs.current[formMode] = element;
                  }}
                  tabIndex={-1}
                >
                  {loginForm ? "ورود به کاوین" : "ساخت حساب کاربری"}
                </h2>

                <p className={styles.description}>
                  {loginForm
                    ? "برای ادامه، وارد حساب خودت شو."
                    : "برای شروع، حساب خودت را بساز."}
                </p>

                <form
                  className={styles.form}
                  onSubmit={(event) => event.preventDefault()}
                >
                  <Input
                    id={`${formMode}-username`}
                    label="نام کاربری"
                    type="text"
                    autoComplete="off"
                  />

                  {!loginForm && (
                    <Input
                      id={`${formMode}-email`}
                      label="ایمیل — اختیاری"
                      type="email"
                      autoComplete="off"
                    />
                  )}

                  <Input
                    id={`${formMode}-password`}
                    label="رمز عبور"
                    type="password"
                    autoComplete="new-password"
                  />

                  <Button type="submit" disabled>
                    {loginForm
                      ? "ورود — نمونهٔ نمایشی"
                      : "ثبت‌نام — نمونهٔ نمایشی"}
                  </Button>
                </form>
              </motion.div>
            );
          })}
        </section>

        <section className={styles.welcomePanel}>
          <WorkspaceScene />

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
