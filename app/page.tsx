import Link from "next/link";
import Image from "next/image";
import SpaceCard from "@/components/SpaceCard";
import Icon from "@/components/ui/Icon";
import { getSpaces } from "@/lib/spaces";
import type { Space } from "@/lib/data";
import styles from "./home.module.css";
import catalogStyles from "@/components/SpaceCatalog.module.css";

// فضاها از API می‌آیند، پس صفحه هر بار تازه ساخته می‌شود.
export const dynamic = "force-dynamic";

export default async function Home() {
  let spaces: Space[] = [];
  try {
    spaces = await getSpaces();
  } catch {
    // اگر سرور در دسترس نبود، صفحه‌ی اصلی بدون کارت فضاها هم باز می‌شود.
  }
  return (
    <div className={`${styles.home} ${catalogStyles.catalog}`}>
      <section className={`hero ${styles.hero}`} aria-labelledby="home-title">
        <div className={styles.heroImage} aria-hidden="true">
          <Image
            src="/images/home-hero.webp"
            alt=""
            fill
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
          />
        </div>
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>کاوین / فضای کار، به وقت تو</span>
            <h1 id="home-title">
              برای کار،
              <br />
              جای مناسب
              <br />
              پیدا کن.
            </h1>
            <p>
              از میز اشتراکی تا اتاق جلسه؛ فضاها را ببین و زمان مناسب خودت را
              رزرو کن.
            </p>
            <Link href="/spaces" className={styles.heroButton}>
              دیدن فضاها
              <Icon name="arrow" size={20} />
            </Link>
          </div>
          <span className={styles.caption}>کاوین / جایی برای تمرکز</span>
        </div>
      </section>
      <section className="container section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">هر کاری، فضای خودش را می‌خواهد</span>
            <h2>چه فضایی لازم داری؟</h2>
            <p>ظرفیت، امکانات و قیمت را مقایسه کن.</p>
          </div>
          <Link className="text-link" href="/spaces">
            همه‌ی فضاها
            <Icon name="arrow" size={18} />
          </Link>
        </div>
        {spaces.length ? (
          <div className="spaces-grid home-spaces">
            {spaces.slice(0, 3).map((space) => (
              <SpaceCard key={space.id} space={space} />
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
          <svg className={styles.guideCurve} viewBox="0 0 360 360" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <path d="M358 0 C330 135 205 92 130 90 C35 85 105 345 0 358 L360 360 L360 0 Z" fill="var(--primary)" />
            <path d="M358 0 C330 135 205 92 130 90 C35 85 105 345 0 358" fill="none" stroke="var(--primary-hover)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="eyebrow">ساده، مثل یک قرار کاری</span>
          <h2 id="booking-guide-title">رزرو، در سه قدم</h2>
          <Link className="text-link" href="/spaces">
            شروع کنیم
            <Icon name="arrow" size={18} />
          </Link>
        </div>
        <ol className={styles.guideSteps}>
          {[
            {
              title: "فضا را انتخاب کن",
              text: "فضاها را ببین و براساس ظرفیت و نیازت انتخاب کن.",
              icon: "grid" as const,
            },
            {
              title: "زمان را مشخص کن",
              text: "روز، ساعت و تعداد نفرات را مشخص کن؛ بازه‌های آزاد را می‌بینی.",
              icon: "calendar" as const,
            },
            {
              title: "رزرو را ثبت کن",
              text: "جزئیات را تأیید کن و رزروت را در «رزروهای من» ببین.",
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
    </div>
  );
}
