"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import Container from "@/components/ui/Container";
import RoomScene from "../RoomScene";
import styles from "./AuthPanel.module.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isLogin = pathname === "/login";
  const reduceMotion = useReducedMotion();
  const formPanel = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current === pathname) return;
    const frame = requestAnimationFrame(() => {
      previousPath.current = pathname;
      const heading = formPanel.current?.querySelector("h1");
      heading?.focus({ preventScroll: true });
      if (window.matchMedia("(max-width: 600px)").matches) {
        heading?.scrollIntoView({
          behavior: reduceMotion ? "instant" : "smooth",
          block: "start",
        });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, reduceMotion]);

  return (
    <Container className="section">
      <div className={styles.preview} data-mode={isLogin ? "login" : "signup"}>
        <section
          ref={formPanel}
          className={`${styles.formPanel} ${styles.liveFormPanel}`}
        >
          <motion.div
            key={pathname}
            className={`${styles.form} ${styles.liveContent}`}
            initial={false}
            animate={{ opacity: 1 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
          >
            {children}
          </motion.div>
        </section>
        <section className={styles.welcomePanel}>
          <RoomScene
            compact
            kind={isLogin ? "office" : "meeting"}
            capacity={isLogin ? 4 : 8}
          />
          <h2>{isLogin ? "اولین بارته اینجایی؟" : "خوش برگشتی!"}</h2>
          <p>
            {isLogin
              ? "برای روز کاری بعدی‌ات، یک جای خوب پیدا کن."
              : "وارد حسابت شو و رزروهایت را مدیریت کن."}
          </p>
          <Link
            href={isLogin ? "/signup" : "/login"}
            scroll={false}
            className={styles.switchButton}
          >
            {isLogin ? "ساخت حساب کاربری" : "ورود به حساب"}
          </Link>
        </section>
      </div>
    </Container>
  );
}
