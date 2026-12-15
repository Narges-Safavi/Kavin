"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Space } from "@/lib/data";
import { formatNumber } from "@/lib/date";
import Icon from "./ui/Icon";
import RoomScene from "./RoomScene";
import styles from "./Studio.module.css";

export default function LandingStudio({ spaces }: { spaces: Space[] }) {
  const [active, setActive] = useState(0);
  const space = spaces[active] ?? spaces[0];
  if (!space)
    return (
      <section className="container section">
        <h1>فضاهای کاری کاوین</h1>
        <Link href="/spaces">دیدن فضاها</Link>
      </section>
    );
  const kind = space.venue?.split("-")[0] ?? "hall";
  const unit =
    kind === "hall"
      ? "هر نفر در روز"
      : kind === "office"
        ? "روزانه"
        : "هر ساعت";
  return (
    <section className={styles.studio}>
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <span className={styles.kicker}>
            <Icon name="pin" size={17} />
            تکآن، ناحیهٔ نوآوری شریف
          </span>
          <h1>
            برای کار امروزت،
            <br />
            <em>جا داریم.</em>
          </h1>
          <p>
            یک میز برای تمرکز، یک اتاق برای تیم یا یک سالن برای ایده‌ای که
            می‌خوای با بقیه در میون بذاری.
          </p>
          <div className={styles.actions}>
            <Link href={`/teckon?space=${space.venue}`}>
              {" "}
              {kind === "hall" ? "انتخاب صندلی" : "رزرو " + space.name}
              <Icon name="arrow" size={20} />
            </Link>
            <a href="#teckon-tour">
              تماشای ویدئو <span>▷</span>
            </a>
          </div>
        </div>
        <div className={styles.model} aria-live="polite">
          <RoomScene key={kind} kind={kind} capacity={space.capacity} />
          <div className={styles.tag}>
            <strong>{space.name}</strong>
            <span>
              {formatNumber(space.capacity)} نفر · {formatNumber(space.price)}{" "}
              تومان {unit}
            </span>
          </div>
        </div>
        <div className={styles.selector} aria-label="پیش‌نمایش فضاها">
          {spaces.map((item, i) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={i === active}
              onClick={() => setActive(i)}
            >
              <Image width={144} height={112} src={item.image} alt="" />
              <span>
                {item.name}
                <small>{item.tag}</small>
              </span>
              <i />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
