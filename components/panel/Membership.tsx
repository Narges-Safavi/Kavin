import { useEffect, useState, type FormEvent } from "react";

import DatePicker from "../ui/DatePicker";
import Input from "../ui/Input";
import TeckonPlan from "../TeckonPlan";
import { formatNumber as fa } from "@/lib/date";
import {
  api,
  date,
  message,
  money,
  nextDay,
  type Summary,
  type Entry,
} from "./data";
import { Checkout } from "./History";
import c from "./Panel.module.css";

type Month = {
  spaces: { id: string; name: string; capacity: number; occupied: number[] }[];
  end: string;
  hour: number;
  closed: boolean;
  enabled: boolean;
};
export default function Membership({
  data,
  renewal,
  preferred,
  reload,
  done,
}: {
  data: Summary;
  renewal?: Entry;
  preferred: string;
  reload: () => void;
  done: (status: string) => void;
}) {
  const start =
    renewal?.end && renewal.end >= data.today
      ? nextDay(renewal.end)
      : data.today;
  const [day, setDay] = useState(start);
  const [code, setCode] = useState(renewal?.plan || preferred);
  const match = data.plans.find((p) => p.code === code);
  const plan = match ?? data.plans[0];
  const [office, setOffice] = useState(renewal?.venue ?? "");
  const [seat, setSeat] = useState(renewal?.seats[0]);
  const [month, setMonth] = useState<Month>();
  const [hold, setHold] = useState<{ ref: string; amount: number }>();
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    api<Month>("panel/month?date=" + day)
      .then((value) => {
        if (current) setMonth(value);
      })
      .catch((e) => {
        if (current) setError(message(e));
      });
    return () => {
      current = false;
    };
  }, [day, version]);
  const fixed = plan?.code !== "office";
  const rooms = month?.spaces.filter((s) => s.id.startsWith("office-")) ?? [];
  const venue = fixed
    ? month?.spaces.find((v) => v.id === "hall")
    : rooms.find((v) => v.id === office);
  const selected =
    seat && venue && !venue.occupied.includes(seat) && seat <= venue.capacity
      ? seat
      : undefined;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !month ||
      !venue ||
      !plan ||
      (!!code && !match) ||
      busy ||
      (fixed && !selected)
    )
      return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const result = await api<{ ref: string; amount: number }>(
        "teckon/bookings",
        {
          date: day,
          plan: plan.code,
          space: venue.id,
          qty: fixed ? 1 : venue.capacity,
          start: month.hour,
          seats: fixed ? [selected] : [],
          name: fields.get("name"),
          phone: fields.get("phone"),
        },
      );
      setHold(result);
    } catch (e) {
      setError(message(e));
      setVersion((x) => x + 1);
    } finally {
      setBusy(false);
    }
  }
  if (!plan) return <p className={c.card}>در حال حاضر طرح فعالی نداریم.</p>;
  return (
    <>
      <section className={c.card}>
        <h2>{renewal ? "تمدید برای دورهٔ بعد" : "فضای ثابت برای ۳۰ روز"}</h2>
        <p>
          میز یا دفتر انتخابی در تمام دوره مخصوص توئه. تمدید خودکار نیست. تا قبل
          از شروع دوره می‌تونی رزرو رو لغو کنی.
        </p>
        {!match && code && (
          <p role="alert">
            طرح قبلی فعال نیست. برای ادامه یکی از طرح‌های زیر رو انتخاب کن.
          </p>
        )}
        <div className={c.plans}>
          {data.plans.map((p) => (
            <button
              type="button"
              key={p.code}
              aria-pressed={(!code || !!match) && p.code === plan.code}
              onClick={() => setCode(p.code)}
            >
              <small>
                ۳۰ روز · {p.code === "office" ? "کل دفتر" : "یک نفر"}
              </small>
              <b>{p.title}</b>
              <strong>{money(p.price)}</strong>
            </button>
          ))}
        </div>
        <div className={c.pair}>
          <DatePicker
            label="شروع دوره"
            id="start"
            value={day}
            onChange={(value) => {
              if (day !== value) {
                setMonth(undefined);
                setError("");
                setDay(value);
              }
            }}
          />
          <p>{month && "تا پایان " + date(month.end)}</p>
        </div>
        {month?.closed ? (
          <p role="alert">
            بخشی از این دوره بسته است. تاریخ دیگری رو انتخاب کن.
          </p>
        ) : (
          month && (
            <>
              {fixed ? (
                venue ? (
                  <>
                    <p>
                      صندلی‌هایی که حتی یک روز از این دوره رزرو شدن قابل انتخاب
                      نیستن.
                    </p>
                    <TeckonPlan
                      capacity={venue.capacity}
                      occupied={venue.occupied}
                      chosen={selected ? [selected] : []}
                      change={(values) =>
                        setSeat(values.find((n) => n !== selected))
                      }
                    />
                  </>
                ) : (
                  <p>سالن غیرفعال است.</p>
                )
              ) : (
                <div className={c.tools}>
                  {rooms.map((v) => (
                    <button
                      key={v.id}
                      className={
                        "button button-" +
                        (office === v.id ? "primary" : "secondary")
                      }
                      onClick={() => setOffice(v.id)}
                    >
                      {v.name}
                    </button>
                  ))}
                  {rooms.length === 0 && "دفتری برای کل دوره آزاد نیست."}
                </div>
              )}
              <form className={c.form} onSubmit={submit}>
                <div className={c.pair}>
                  <Input
                    id="fullName"
                    name="name"
                    label="نام و نام خانوادگی"
                    required
                    minLength={2}
                    maxLength={100}
                    defaultValue={
                      renewal?.contact ||
                      [data.profile.firstName, data.profile.lastName]
                        .join(" ")
                        .trim()
                    }
                  />
                  <Input
                    label="شماره همراه"
                    name="phone"
                    type="tel"
                    id="phone"
                    maxLength={11}
                    required
                    defaultValue={renewal?.phone || data.profile.phone}
                  />
                </div>
                <div className={c.line}>
                  <b>
                    {fixed
                      ? selected
                        ? "صندلی " + fa(selected)
                        : "یک صندلی انتخاب کن"
                      : venue?.name || "دفتر رو انتخاب کن"}{" "}
                    · {money(plan.price)}
                  </b>
                  <button
                    className="button button-primary"
                    disabled={
                      busy ||
                      !!hold ||
                      (!!code && !match) ||
                      !month.enabled ||
                      !venue ||
                      (fixed && !selected)
                    }
                  >
                    {month.enabled
                      ? "ثبت و پرداخت آزمایشی"
                      : "درگاه غیرفعال است"}
                  </button>
                </div>
              </form>
            </>
          )
        )}
        {error && <p role="alert">{error}</p>}
        <button className="text-link" onClick={() => done("")}>
          سابقهٔ اشتراک‌ها ←
        </button>
      </section>
      {hold && (
        <Checkout
          id={hold.ref}
          amount={hold.amount}
          close={(status) => {
            setHold(undefined);
            reload();
            done(status || "مهلت پرداخت تا ۱۰ دقیقه بعد از ثبت درخواست است.");
          }}
        />
      )}
    </>
  );
}
