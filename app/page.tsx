import Link from "next/link";
import Image from "next/image";
import SpaceCard from "@/components/SpaceCard";
import Icon from "@/components/ui/Icon";
import { getSpaces } from "@/lib/spaces";
import LandingStudio from "@/components/LandingStudio";

import styles from "./home.module.css";
import catalogStyles from "@/components/SpaceCatalog.module.css";

// فضاها از API می‌آیند، پس صفحه هر بار تازه ساخته می‌شود.
export const dynamic = "force-dynamic";

export default async function Home() {
  const all = await getSpaces();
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
  return (
    <div className={`${styles.home} ${catalogStyles.catalog}`}>
      <LandingStudio spaces={spaces} />
      <section className="container section">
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
      <section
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
      <section
        id="teckon-tour"
        className="container section tour-grid"
        aria-labelledby="teckon-tour-title"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">ناحیه نوآوری شریف</span>
            <h2 id="teckon-tour-title">تکآن از نزدیک</h2>
            <p>با سالن کار، دفترها و فضای رویداد تکآن آشنا شو.</p>
          </div>
          <Image
            src="/images/teckon/sign.png"
            alt="نشان تکآن"
            width={46}
            height={46}
          />
        </div>
        <video
          className="aspect-video w-full rounded-2xl bg-black"
          controls
          playsInline
          preload="none"
          poster="/images/teckon/film.webp"
          aria-label="ویدئوی معرفی تکآن"
        >
          <source src="/images/teckon/techon.mp4" type="video/mp4" />
        </video>
        <div className="prose-card mt-6">
          <h3>امکانات و عضویت</h3>
          <p>
            کافه، سالن غذاخوری، آشپزخانه، پاسیو، اینترنت، کمد اختصاصی و فضای باز
            رویداد برای ۱۰۰ نفر.
          </p>
          <p>
            تعرفهٔ ماهانهٔ میز ثابت با اینترنت محدود ۴ میلیون تومان، با اینترنت
            نامحدود ۴٫۵ میلیون تومان و دفتر اختصاصی ۲۵ میلیون تومان است.
          </p>
          <h3>دسترسی</h3>
          <p>
            خیابان آزادی، ناحیه نوآوری شریف، بلوار جواد اکبری، همکف برج فیناری
            بانک تک.
          </p>
        </div>
      </section>
    </div>
  );
}
