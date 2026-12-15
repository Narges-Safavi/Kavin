"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Space } from "@/lib/data";
import { formatNumber, getTodayLocal } from "@/lib/date";
import Icon from "./ui/Icon";
import RoomScene from "./RoomScene";
import styles from "./Studio.module.css";

export default function LandingStudio({ spaces }: { spaces: Space[] }) {
  const [active, setActive] = useState(0);
  const [offset, setOffset] = useState(0);
  const [pick, setPick] = useState(false);
  const [chosen, setChosen] = useState<number[]>([]);
  const day = new Date(Date.parse(getTodayLocal()) + offset * 86400000)
    .toISOString()
    .slice(0, 10);
  type Availability = {
    id: string;
    slots: { remaining: number; occupiedSeats?: number[] }[];
  };
  const [result, setResult] = useState<{
    day: string;
    rooms?: Availability[];
  }>();
  useEffect(() => {
    let current = true;
    fetch("/api/kavin/teckon/availability?date=" + day, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw Error();
        const data = await response.json();
        if (current) setResult({ day, rooms: data.spaces });
      })
      .catch(() => {
        if (current) setResult({ day });
      });
    return () => {
      current = false;
    };
  }, [day]);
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
  const rooms = result?.day === day ? result.rooms : undefined;
  const venue = rooms?.find((v) => v.id === space.venue);
  const offices = rooms?.filter(
    (v) => v.id.startsWith("office-") && v.slots[0]?.remaining,
  );
  const open =
    kind === "office"
      ? offices?.length
      : kind === "hall"
        ? venue?.slots[0]?.remaining
        : venue?.slots.filter((s) => s.remaining > 0).length;
  const info =
    result?.day !== day
      ? "بررسی ظرفیت…"
      : !rooms
        ? "ظرفیت در صفحهٔ رزرو"
        : !open
          ? "ظرفیت آزاد ندارد"
          : formatNumber(open) +
            (kind === "office"
              ? " دفتر آزاد"
              : kind === "hall"
                ? " صندلی آزاد"
                : " بازهٔ آزاد");
  const selection =
    kind === "hall" && pick && open
      ? {
          chosen,
          occupied: venue?.slots[0]?.occupiedSeats ?? [],
          toggle: (id: number) =>
            setChosen((old) =>
              old.includes(id)
                ? old.filter((n) => n !== id)
                : [...old, id].sort((a, b) => a - b),
            ),
        }
      : undefined;
  const href =
    "/teckon?" +
    new URLSearchParams({
      space:
        kind === "office" ? (offices?.[0]?.id ?? space.venue!) : space.venue!,
      day,
      seats: chosen.join(","),
    });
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
            {kind === "hall"
              ? "مدل رو بچرخون، از نزدیک میزها رو ببین و صندلی دلخواهت رو همین‌جا انتخاب کن."
              : kind === "office"
                ? "برای کار گروهی یک دفتر اختصاصی بگیر. هر دفتر برای یک روز کامل در اختیار تیمته."
                : kind === "meeting"
                  ? "دور یک میز جمع بشین. ساعت‌های خالی اتاق جلسه رو برای روز دلخواهت ببین."
                  : "صحنه و ردیف‌های سالن رو از زاویه‌های مختلف ببین و برای رویدادت یک ساعت انتخاب کن."}
          </p>
          <div className={styles.availability}>
            {["امروز", "فردا", "پس‌فردا"].map((label, i) => (
              <button
                type="button"
                key={i}
                aria-pressed={i === offset}
                onClick={() => {
                  if (i !== offset) {
                    setOffset(i);
                    setChosen([]);
                    setPick(false);
                  }
                }}
              >
                {label}
              </button>
            ))}
            <span role="status">{info}</span>
          </div>
          <div className={styles.actions}>
            {kind === "hall" && !!open && !pick && space.capacity === 60 ? (
              <button type="button" onClick={() => setPick(true)}>
                انتخاب روی مدل <Icon name="arrow" size={20} />
              </button>
            ) : (
              <Link href={href}>
                {" "}
                {rooms && !open
                  ? "انتخاب روز دیگر"
                  : chosen.length
                    ? `رزرو ${formatNumber(chosen.length)} صندلی`
                    : kind === "hall"
                      ? "رفتن به رزرو"
                      : "رزرو " + space.name}
                <Icon name="arrow" size={20} />
              </Link>
            )}
            {pick ? (
              <button
                type="button"
                onClick={() => {
                  setPick(false);
                  setChosen([]);
                }}
              >
                بازگشت به تور
              </button>
            ) : (
              <a href="#teckon-tour">
                تماشای ویدئو <span>▷</span>
              </a>
            )}
          </div>
        </div>
        <div className={styles.model} aria-live="polite">
          <RoomScene
            key={kind + String(pick)}
            kind={kind}
            capacity={space.capacity}
            selection={selection}
          />
          {!pick && (
            <div className={styles.tag}>
              <strong>{space.name}</strong>
              <span>
                {formatNumber(space.capacity)} نفر · {formatNumber(space.price)}{" "}
                تومان {unit}
              </span>
            </div>
          )}
          {pick && (
            <Link className={styles.summary} href={href}>
              {chosen.length
                ? `${formatNumber(chosen.length)} صندلی · ${formatNumber(chosen.length * space.price)} تومان`
                : "برای انتخاب روی شماره بزن"}{" "}
              <strong>ادامهٔ رزرو ←</strong>
            </Link>
          )}
        </div>
        <div className={styles.selector} aria-label="پیش‌نمایش فضاها">
          {spaces.map((item, i) => (
            <button
              type="button"
              key={item.id}
              aria-pressed={i === active}
              onClick={() => {
                if (active !== i) {
                  setActive(i);
                  setPick(false);
                  setChosen([]);
                }
              }}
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
