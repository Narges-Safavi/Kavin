import Link from "next/link";
import { DayStory, CostGuide, Visit } from "@/components/TeckonLife";
import life from "@/components/Life.module.css";
import { questions } from "@/lib/questions";
import SpaceCard from "@/components/SpaceCard";
import Icon from "@/components/ui/Icon";
import { apiRequest } from "@/lib/api";
import type { Plan } from "@/components/panel/data";
import { getSpaces } from "@/lib/spaces";
import LandingStudio from "@/components/LandingStudio";

import styles from "./home.module.css";
import catalogStyles from "@/components/SpaceCatalog.module.css";

// فضاها از API می‌آیند، پس صفحه هر بار تازه ساخته می‌شود.
export const dynamic = "force-dynamic";

export default async function Home() {
  const [all, { plans }] = await Promise.all([
    getSpaces(),
    apiRequest<{ plans: Plan[] }>("/panel/plans/").catch(() => ({ plans: [] })),
  ]);
  const spaces = all
    .filter(
      (s) =>
        s.venue &&
        (!s.venue.startsWith("office-") ||
          s.id === all.find((v) => v.venue?.startsWith("office-"))?.id),
    )
    .map((s) =>
      s.venue?.startsWith("office-") ? { ...s, name: "دفترهای اختصاصی" } : s,
    );
  const hall = spaces.find((item) => item.venue === "hall");
  return (
    <div className={`${styles.home} ${catalogStyles.catalog}`}>
      <LandingStudio spaces={spaces} />
      <section id="workspace" className="container section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">هر کاری، فضای خودش را می‌خواهد</span>
            <h2>چه فضایی لازم داری؟</h2>
            <p>ظرفیت، امکانات و قیمت را مقایسه کن.</p>
          </div>
          <Link className="text-link" href="/teckon">
            همه‌ی فضاها
            <Icon name="arrow" size={18} />
          </Link>
        </div>
        {spaces.length ? (
          <div className="spaces-grid home-spaces">
            {spaces.map((space) => (
              <SpaceCard
                key={space.id}
                space={space}
                href={`/teckon?space=${space.venue}`}
                priceUnit={
                  space.type === "shared-desk"
                    ? "نفر / روز"
                    : space.type === "private-office"
                      ? "روز"
                      : "ساعت"
                }
              />
            ))}
          </div>
        ) : (
          <p>فضاها الان در دسترس نیستند. کمی بعد دوباره سر بزن.</p>
        )}
      </section>
      <DayStory />
      <section id="teckon-tour" className={`container ${life.cinema}`}>
        <div>
          <span className={life.label}>ویدئوی معرفی</span>
          <h2>تکآن از نزدیک</h2>
          <p>
            قبل از اولین روز کاری، توی فضا چرخی بزن. از کنار میزهای اشتراکی تا
            دفترهای شیشه‌ای و سالن رویداد.
          </p>
          <ul>
            {[
              ["coffee", "کافه، آشپزخانه و سالن غذاخوری"],
              ["wifi", "اینترنت و کمد اختصاصی"],
              ["leaf", "پاسیو و فضای باز رویداد برای ۱۰۰ نفر"],
            ].map(([icon, title]) => (
              <li key={icon}>
                <Icon name={icon as "coffee" | "wifi" | "leaf"} />
                {title}
              </li>
            ))}
          </ul>
        </div>
        <video
          controls
          playsInline
          preload="none"
          poster="/images/teckon/film.webp"
          aria-label="ویدئوی معرفی تکآن"
        >
          <source src="/images/teckon/techon.mp4" type="video/mp4" />
        </video>
      </section>
      {hall && <CostGuide daily={hall.price} options={plans} />}
      <section
        id="guide"
        className={`container ${styles.bookingGuide}`}
        aria-labelledby="booking-guide-title"
      >
        <div className={styles.guideIntro}>
          <svg
            className={styles.guideCurve}
            viewBox="0 0 360 360"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M358 0 C330 135 205 92 130 90 C35 85 105 345 0 358 L360 360 L360 0 Z"
              fill="var(--primary)"
            />
            <path
              d="M358 0 C330 135 205 92 130 90 C35 85 105 345 0 358"
              fill="none"
              stroke="var(--primary-hover)"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span className="eyebrow">ساده، مثل یک قرار کاری</span>
          <h2 id="booking-guide-title">رزرو، در سه قدم</h2>
          <Link className="text-link" href="/teckon">
            شروع کنیم
            <Icon name="arrow" size={18} />
          </Link>
        </div>
        <ol className={styles.guideSteps}>
          {[
            {
              title: "روز را انتخاب کن",
              text: "تاریخ دلخواه را انتخاب کن تا ظرفیت همان روز را ببینی.",
              icon: "calendar" as const,
            },
            {
              title: "فضا را انتخاب کن",
              text: "میز، دفتر یا سالن را انتخاب کن و تعداد نفرات و زمان را مشخص کن.",
              icon: "grid" as const,
            },
            {
              title: "رزرو را ثبت کن",
              text: "درخواست را تأیید کن و بعد از پرداخت آزمایشی کد پیگیری بگیر.",
              icon: "check" as const,
            },
          ].map((step, i) => (
            <li className={styles.guideStep} key={step.title}>
              <span className={styles.sketchNumber} aria-hidden="true">
                <svg viewBox="0 0 100 80" fill="none" focusable="false">
                  <path
                    d="M43 69C19 72 7 59 12 40C17 20 47 7 72 13C94 18 98 37 84 54C73 68 54 72 38 68"
                    stroke="currentColor"
                    strokeWidth="7"
                    strokeLinecap="butt"
                  />
                  <path
                    d="M27 65C9 55 15 34 32 21C51 8 80 10 89 26"
                    stroke="currentColor"
                    strokeWidth="3"
                    opacity=".55"
                  />
                </svg>
                <span>{["۱", "۲", "۳"][i]}</span>
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <Visit />
      <section className={`container ${life.help}`}>
        <div>
          <span className={life.label}>راهنمای رزرو</span>
          <h2>قبل از اینکه بیای</h2>
          <Link className="text-link" href="/faq">
            همهٔ سؤال‌ها <Icon name="arrow" />
          </Link>
        </div>
        <div>
          {questions.slice(1, 5).map(([q, answer]) => (
            <details key={q} name="landing-faq">
              <summary>
                {q}
                <Icon name="plus" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
