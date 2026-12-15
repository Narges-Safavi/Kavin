"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Icon from "./ui/Icon";
import { formatNumber as fa } from "@/lib/date";
import c from "./Life.module.css";

const moments = [
  {
    time: "۰۸:۰۰",
    title: "شروعِ یک روز کاری",
    image: "team",
    alt: "میزهای اشتراکی و اعضای تکآن در حال کار",
    text: "از روی نقشه صندلی‌ات رو انتخاب کن، وسایلت رو توی کمد بذار و پشت میزت مستقر شو.",
  },
  {
    time: "۱۱:۰۰",
    title: "وقتِ هم‌فکری",
    image: "meeting",
    alt: "میز و صندلی‌های اتاق جلسه",
    text: "برای مرور کارهای تیم یا ارائه به مشتری، اتاق جلسهٔ هشت‌نفره با نمایشگر ۵۰ اینچی رو ساعتی رزرو کن.",
  },
  {
    time: "۱۳:۳۰",
    title: "چند دقیقه هوای تازه",
    image: "patio",
    alt: "درخت‌ها و دیوار سبز پاسیو",
    text: "بعد از ناهار از پشت میز بلند شو و چند دقیقه توی پاسیو، بین درخت‌ها قدم بزن.",
  },
  {
    time: "۱۶:۰۰",
    title: "قرار کنار پنجره",
    image: "lounge",
    alt: "مبل‌های فضای استراحت کنار پنجره",
    text: "از کافه یک نوشیدنی بگیر و روی مبل‌های کنار پنجره، با هم‌تیمی‌هات گپ بزن.",
  },
];
export function DayStory() {
  const [active, setActive] = useState(0);
  const m = moments[active];
  return (
    <section id="life" className={c.story}>
      <div className={`container ${c.spread}`}>
        <div>
          <span className={c.label}>یک روز در تکآن</span>
          <h2>از پشت میز تا زیر درخت‌ها</h2>
          <div className={c.timeline}>
            {moments.map((item, i) => (
              <button
                type="button"
                key={item.time}
                aria-pressed={i === active}
                onClick={() => setActive(i)}
              >
                <bdi>{item.time}</bdi>
                <span>{item.title}</span>
                <Icon name="arrow" size={19} />
              </button>
            ))}
          </div>
        </div>
        <figure className={c.scene} aria-live="polite">
          <Image
            key={m.image}
            src={`/images/teckon/${m.image}.webp`}
            fill
            alt={m.alt}
            sizes="(max-width:820px) 100vw, 680px"
          />
          <figcaption>{m.text}</figcaption>
          <div className={c.pager}>
            <button
              aria-label="عکس قبلی"
              onClick={() =>
                setActive((active + moments.length - 1) % moments.length)
              }
            >
              →
            </button>
            <span>
              {fa(active + 1)} از {fa(moments.length)}
            </span>
            <button
              aria-label="عکس بعدی"
              onClick={() => setActive((active + 1) % moments.length)}
            >
              ←
            </button>
          </div>
        </figure>
      </div>
    </section>
  );
}
export function CostGuide({
  daily,
  options,
}: {
  daily: number;
  options: import("./panel/data").Plan[];
}) {
  const plans = options.filter((p) => p.code !== "office");
  const [days, setDays] = useState(12),
    [plan, setPlan] = useState(0);
  if (!plans.length)
    return (
      <section className="container section" id="membership">
        در حال حاضر طرح میز ثابت فعال نیست.
      </section>
    );
  const monthly = plans[plan].price;
  const diff = days * daily - monthly;
  return (
    <section className={c.calculator} id="membership">
      <div className={`container ${c.spread}`}>
        <div>
          <span className={c.label}>مقایسهٔ هزینه برای یک نفر</span>
          <h2>میز روزانه یا میز ثابت؟</h2>
          <p>
            تعداد روزهای حضورت رو تغییر بده تا ببینی کدوم انتخاب برای یک ماه
            به‌صرفه‌تره.
          </p>
          <div className={c.toggle}>
            {plans.map((item, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === plan}
                onClick={() => setPlan(i)}
              >
                {item.title.replace("میز ثابت با ", "")}
              </button>
            ))}
          </div>
          <div className={c.range}>
            <label htmlFor="days">چند روز در ماه میای؟</label>
            <strong>{fa(days)} روز</strong>
          </div>
          <input
            id="days"
            type="range"
            min="1"
            max="30"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            aria-valuetext={fa(days) + " روز"}
          />
        </div>
        <div className={c.receipt} aria-live="polite">
          <div>
            <span>میز اشتراکی برای {fa(days)} روز</span>
            <strong>{fa(daily * days)} تومان</strong>
          </div>
          <div>
            <span>میز ثابت یک‌ماهه</span>
            <strong>{fa(monthly)} تومان</strong>
          </div>
          <p>
            {!diff
              ? "هزینهٔ هر دو انتخاب برابره."
              : `${diff > 0 ? "میز ثابت" : "رزرو روزانه"} ${fa(Math.abs(diff))} تومان کمتر می‌شه.`}
          </p>
          <small>
            هر دوره ۳۰ روزه است. تمدید دستی انجام می‌شه و قبل از پرداخت می‌تونی
            موجودی کل دوره رو بررسی کنی.
          </small>
          <Link
            href={
              diff > 0
                ? "/account?tab=buy&plan=" + plans[plan].code
                : "/teckon?space=hall"
            }
          >
            {diff > 0 ? "انتخاب اشتراک" : "انتخاب میز روزانه"}{" "}
            <Icon name="arrow" />
          </Link>
        </div>
      </div>
    </section>
  );
}
export function Visit() {
  const [copied, setCopied] = useState("");
  const address =
    "تهران، خیابان آزادی، ناحیهٔ نوآوری شریف، بلوار جواد اکبری، همکف برج فیناری بانک تک";
  return (
    <section className={`container ${c.visit}`} id="visit">
      <Image
        src="/images/teckon/building.webp"
        alt="نمای آجری ساختمان تکآن"
        fill
        sizes="(max-width:820px) 100vw, 1200px"
      />
      <div>
        <span className={c.label}>مسیر رسیدن به تکآن</span>
        <h2>دنبال این نمای آجری بگرد</h2>
        <p>{address}</p>
        <p>
          <Icon name="clock" size={17} /> ساعت کاری ۸ صبح تا ۱۰ شب
        </p>
        <div className={c.visitLinks}>
          <a
            href={
              "https://www.google.com/maps/search/?api=1&query=" +
              encodeURIComponent(address)
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="pin" size={17} />
            جست‌وجو در نقشه
          </a>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(address);
                setCopied("نشانی کپی شد");
              } catch {
                setCopied("متن نشانی رو انتخاب و کپی کن");
              }
            }}
            aria-live="polite"
          >
            {copied || "کپی نشانی"}
          </button>
        </div>
      </div>
    </section>
  );
}
