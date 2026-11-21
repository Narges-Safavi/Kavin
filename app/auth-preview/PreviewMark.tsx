"use client";

import { useState } from "react";
import Image from "next/image";
import styles from "./PreviewMark.module.css";

type PreviewMarkProps = {
  isLogin: boolean;
};

export default function PreviewMark({ isLogin }: PreviewMarkProps) {
  const [nightReady, setNightReady] = useState(false);

  return (
    <div
      className={styles.scene}
      data-form={isLogin ? "login" : "signup"}
      data-night-ready={nightReady}
      aria-hidden="true"
    >
      <Image
        src="/images/auth/workspace-day.webp"
        alt=""
        fill
        sizes="(max-width: 600px) 100vw, 440px"
        loading="eager"
        className={styles.image}
      />

      <Image
        src="/images/auth/workspace-night.webp"
        alt=""
        fill
        sizes="(max-width: 600px) 100vw, 440px"
        loading="eager"
        className={`${styles.image} ${styles.nightImage}`}
        onLoad={() => setNightReady(true)}
        onError={() => setNightReady(false)}
      />
    </div>
  );
}
