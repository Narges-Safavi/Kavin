"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import Icon, { type IconName } from "../ui/Icon";
import { formatNumber as fa } from "@/lib/date";
import {
  api,
  date,
  money,
  period,
  message,
  type Summary,
  type Entry,
} from "./data";
import Capacity from "./Capacity";
import History from "./History";
import Membership from "./Membership";
import Settings from "./Settings";
import styles from "./Panel.module.css";
import { ApiError } from "@/lib/api";

const titles: Record<string, [string, IconName]> = {
  home: ["نمای کلی", "grid"],
  bookings: ["رزروها", "calendar"],
  memberships: ["اشتراک‌ها", "briefcase"],
  payments: ["پرداخت و فاکتور", "shield"],
  members: ["مشتری‌ها", "users"],
  profile: ["مشخصات من", "users"],
  password: ["تغییر رمز", "shield"],
  spaces: ["فضاها و تعرفه‌ها", "grid"],
  calendar: ["تقویم کاری", "clock"],
  buy: ["خرید یا تمدید", "plus"],
};
export default function Dashboard({
  admin,
  tab,
  plan,
}: {
  admin: boolean;
  tab: string;
  plan: string;
}) {
  const router = useRouter();
  const tabs = [
    "home",
    "bookings",
    "memberships",
    "payments",
    ...(admin
      ? ["members", "spaces", "calendar"]
      : ["buy", "profile", "password"]),
  ];
  const active = tabs.includes(tab) ? tab : "home";
  const path = admin ? "/manage" : "/account";
  const [data, setData] = useState<Summary>();
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const [receipt, setReceipt] = useState("");
  const [renew, setRenew] = useState<Entry>();
  useEffect(() => {
    let current = true;
    api<Summary>("panel" + path)
      .then((value) => {
        if (current) {
          setData(value);
          if (
            active === "memberships" &&
            sessionStorage.getItem("membership-notice")
          ) {
            setReceipt(sessionStorage.getItem("membership-notice") || "");
            sessionStorage.removeItem("membership-notice");
          }
          setError("");
        }
      })
      .catch((e) => {
        if (!current) return;
        if (e instanceof ApiError && e.status === 401) {
          sessionStorage.setItem(
            "panel-return",
            path + "?tab=" + active + "&plan=" + encodeURIComponent(plan),
          );
          router.replace("/login");
          return;
        }
        setData(undefined);
        setError(message(e));
      });
    return () => {
      current = false;
    };
  }, [tick, path, active, admin, plan, router]);
  const reload = () => setTick((x) => x + 1);
  if (!data)
    return (
      <div className="container section">
        <div className="card text-center" role="status">
          {error || "در حال دریافت اطلاعات…"}
          {error && (
            <div className="mt-4">
              <Link className="button button-primary" href="/account">
                حساب من
              </Link>{" "}
              <button className="button button-secondary" onClick={reload}>
                تلاش دوباره
              </button>
            </div>
          )}
        </div>
      </div>
    );
  const { profile, today } = data;
  const name = profile.firstName || profile.username;
  const section = renew ? "buy" : active;
  const stats = [
    ["رزروهای جاری و آینده", fa(data.count), "bookings"],
    ["اشتراک جاری و آینده", fa(data.memberships), "memberships"],
    ["در انتظار پرداخت", fa(data.pending), "payments"],
    [
      admin ? "دریافتی خالص آزمایشی" : "پرداخت خالص آزمایشی",
      money(data.revenue),
      "payments",
    ],
  ];
  const link = (key: string) => path + "?tab=" + key;
  return (
    <div className={styles.bg}>
      <div className={`container ${styles.panel}`}>
        <aside className={styles.side}>
          <div className={styles.identity}>
            <b>{admin ? "ت" : name[0]}</b>
            <span>
              {admin ? "مدیریت تکآن" : name}
              <small dir="auto">
                {admin ? "پنل مجموعه" : profile.email || "عضو کاوین"}
              </small>
            </span>
          </div>
          <nav aria-label="منوی پنل">
            {tabs.map((key) => (
              <Link
                aria-current={section === key ? "page" : undefined}
                key={key}
                href={link(key)}
                onClick={() => {
                  setReceipt("");
                  setRenew(undefined);
                }}
              >
                <Icon name={titles[key][1]} size={18} />
                {titles[key][0]}
              </Link>
            ))}
          </nav>
          {profile.manager && (
            <Link
              className={styles.switch}
              href={admin ? "/account" : "/manage"}
            >
              {admin ? "حساب شخصی" : "مدیریت تکآن"} ←
            </Link>
          )}
        </aside>
        <div className={styles.main}>
          <header>
            <div>
              <small>{date(today)}</small>
              <h1>
                {section === "home"
                  ? admin
                    ? "امروز در تکآن"
                    : `سلام، ${name}`
                  : titles[section][0]}
              </h1>
            </div>
            <Link
              className="button button-primary"
              href={admin ? link("calendar") : "/teckon"}
            >
              <Icon name={admin ? "calendar" : "plus"} size={18} />
              {admin ? "ظرفیت امروز" : "رزرو جدید"}
            </Link>
          </header>
          {section === "memberships" && receipt && (
            <p role="status" className={styles.success}>
              {receipt}
              <button onClick={() => setReceipt("")}> · بستن</button>
            </p>
          )}
          {section === "home" ? (
            <>
              <div className={styles.banner}>
                <Image
                  src={
                    admin
                      ? "/images/teckon/team.webp"
                      : "/images/teckon/lounge.webp"
                  }
                  alt=""
                  fill
                  sizes="(max-width:900px) 100vw,900px"
                  priority
                />
                <div>
                  <small>{admin ? "گزارش مجموعه" : "فضای کار من"}</small>
                  <h2>
                    {admin
                      ? fa(data.members) + " مشتری در تکآن"
                      : data.next[0]?.name || "روز کاری بعدی‌ات رو بچین"}
                  </h2>
                  <p>
                    {admin
                      ? fa(data.spaces.filter((v) => v.is_active).length) +
                        " فضای فعال از " +
                        fa(data.spaces.length) +
                        " فضا"
                      : data.next[0]
                        ? period(data.next[0])
                        : "از یک روز کار تا یک ماه میز ثابت"}
                  </p>
                  <Link
                    href={link(
                      admin ? "members" : data.next.length ? "bookings" : "buy",
                    )}
                  >
                    {admin
                      ? "فهرست مشتری‌ها"
                      : data.next.length
                        ? "مدیریت رزروها"
                        : "دیدن اشتراک‌ها"}{" "}
                    ←
                  </Link>
                </div>
              </div>
              <div className={styles.metrics}>
                {stats.map(([caption, value, key], i) => (
                  <Link key={caption} href={link(key)}>
                    <Icon name={titles[key][1]} size={21} />
                    <strong className={i === 3 ? styles.amount : undefined}>
                      {value}
                    </strong>
                    <small>{caption}</small>
                  </Link>
                ))}
              </div>
              <Capacity admin={admin} day={today} />
              <section className={styles.card}>
                <div className={styles.line}>
                  <h2>رزروهای جاری و آینده</h2>
                  <Link href={link("bookings")}>همهٔ رزروها ←</Link>
                </div>
                {data.next.map((e) => (
                  <Link
                    key={e.id}
                    className={styles.visit}
                    href={link("bookings")}
                  >
                    <b>
                      {new Date(e.date + "T12:00:00").toLocaleDateString(
                        "fa-IR",
                        { day: "numeric" },
                      )}
                    </b>
                    <span>
                      {e.name} {admin && " · " + e.user}
                      <small>{period(e)}</small>
                    </span>
                    <Icon name="arrow" />
                  </Link>
                ))}
                {!data.next.length && (
                  <p className={styles.empty}>
                    فعلاً رزرو جاری یا پیش رو نداری.
                  </p>
                )}
              </section>
            </>
          ) : section === "buy" ? (
            <Membership
              data={data}
              renewal={renew}
              preferred={plan}
              reload={reload}
              done={(status) => {
                if (active !== "memberships")
                  sessionStorage.setItem("membership-notice", status);
                setReceipt(status);
                setRenew(undefined);
                router.push("/account?tab=memberships");
              }}
            />
          ) : ["spaces", "calendar", "profile", "password"].includes(
              section,
            ) ? (
            <Settings
              key={section}
              section={section}
              data={data}
              reload={reload}
            />
          ) : (
            <History
              key={section}
              admin={admin}
              section={section}
              reload={reload}
              tick={tick}
              onRenew={(e) => {
                setRenew(e);
                window.scrollTo(0, 0);
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
