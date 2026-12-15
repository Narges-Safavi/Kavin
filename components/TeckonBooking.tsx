"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import DatePicker from "./ui/DatePicker";
import Button from "./ui/Button";
import Input from "./ui/Input";
import { formatNumber, formatTime } from "@/lib/date";

type Slot = { start: number; remaining: number };
type Venue = {
  id: string;
  name: string;
  image: string;
  unit: "day" | "hour";
  capacity: number;
  price: number;
  slots: Slot[];
};
type Hold = { ref: string; amount: number; expires: number };
const toman = (value: number) => `${formatNumber(value)} تومان`;

class BookingError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(
    `/api/teckon/${path}`,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : undefined,
  );
  const result = await response.json();
  if (!response.ok)
    throw new BookingError(
      result.error ?? result.detail ?? "درخواست انجام نشد.",
      result.code,
    );
  return result;
}

export default function TeckonBooking({
  today,
  preferred,
}: {
  today: string;
  preferred?: string;
}) {
  const [day, setDay] = useState(today);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [closed, setClosed] = useState(false);
  const [selected, setSelected] = useState(preferred ?? "");
  const [hour, setHour] = useState<number>();
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [hold, setHold] = useState<Hold>();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let current = true;
    request<{ spaces: Venue[]; closed: boolean }>(
      `availability?date=${encodeURIComponent(day)}`,
    )
      .then(({ spaces, closed }) => {
        if (!current) return;
        setVenues(spaces);
        setClosed(closed);
      })
      .catch((reason: Error) => {
        if (!current) return;
        setVenues([]);
        setError(reason.message);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [day, reload]);

  const venue = venues.find((item) => item.id === selected);
  const slots = venue?.slots.filter((slot) => slot.remaining > 0) ?? [];
  const slot = slots.find((item) => item.start === hour) ?? slots[0];
  const total = venue ? venue.price * (venue.id === "hall" ? quantity : 1) : 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!venue || !slot || busy) return;
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await request<Hold>("bookings", {
        date: day,
        space: venue.id,
        qty: quantity,
        start: slot.start,
        name: values.get("name"),
        phone: values.get("phone"),
      });
      setHold(result);
      dialog.current?.showModal();
    } catch (reason) {
      setError((reason as Error).message);
      setReload((value) => value + 1);
    } finally {
      setBusy(false);
    }
  }

  async function pay(outcome: "paid" | "cancelled") {
    if (!hold || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await request<{ code: string }>("test-payment", {
        ref: hold.ref,
        outcome,
      });
      dialog.current?.close();
      setHold(undefined);
      setStatus(
        outcome === "paid"
          ? `رزرو آزمایشی ثبت شد. کد پیگیری ${result.code}`
          : "پرداخت لغو شد و ظرفیت آزاد شد.",
      );
      setReload((value) => value + 1);
    } catch (reason) {
      setError((reason as Error).message);
      if (reason instanceof BookingError && reason.code === "hold_expired") {
        dialog.current?.close();
        setHold(undefined);
        setReload((value) => value + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="card min-w-0 space-y-4 rounded-2xl p-4 sm:p-6">
          <DatePicker
            id="teckon-date"
            label="تاریخ رزرو"
            value={day}
            onChange={(value) => {
              if (value === day) return;
              setLoading(true);
              setDay(value);
              setError("");
              setHour(undefined);
              setQuantity(1);
            }}
          />
          {loading && <p role="status">در حال بررسی ظرفیت…</p>}
          {!loading && closed && <p role="status">رزرو این روز بسته است.</p>}
          {!loading &&
            venues.map((item) => {
              const free = Math.max(
                0,
                ...item.slots.map(({ remaining }) => remaining),
              );
              return (
                <Button
                  key={item.id}
                  variant={item.id === selected ? "primary" : "secondary"}
                  className="!flex w-full !justify-start gap-3 !text-right"
                  disabled={!free}
                  aria-pressed={item.id === selected}
                  onClick={() => {
                    setSelected(item.id);
                    setHour(undefined);
                    setQuantity(1);
                    setError("");
                  }}
                >
                  <Image
                    src={`/images/teckon/${item.image}.webp`}
                    alt=""
                    width={64}
                    height={48}
                    className="hidden h-12 w-16 shrink-0 rounded-lg object-cover sm:block"
                  />
                  <span className="flex-1">
                    {item.name}
                    <small className="block font-normal">
                      {toman(item.price)} /{" "}
                      {item.id === "hall"
                        ? "نفر / روز"
                        : item.unit === "day"
                          ? "روز"
                          : "ساعت"}
                    </small>
                  </span>
                  <span>
                    {free
                      ? item.id === "hall"
                        ? `${formatNumber(free)} صندلی آزاد`
                        : "آزاد"
                      : "ناموجود"}
                  </span>
                </Button>
              );
            })}
        </section>
        <section className="card min-w-0 space-y-4 rounded-2xl p-4 sm:p-6">
          <h2>{venue?.name ?? "خلاصهٔ رزرو"}</h2>
          {(venue?.id.startsWith("office-") || venue?.id === "conference") && (
            <p>تعرفهٔ نمونه برای پیش‌نمایش</p>
          )}
          {venue && slot && !loading ? (
            <form onSubmit={submit} className="space-y-4">
              {venue.unit === "hour" && (
                <div className="field">
                  <label htmlFor="teckon-hour">ساعت رزرو</label>
                  <select
                    id="teckon-hour"
                    className="input"
                    value={slot.start}
                    onChange={(event) => {
                      setHour(Number(event.target.value));
                      setQuantity(1);
                    }}
                  >
                    {slots.map(({ start }) => (
                      <option key={start} value={start}>
                        {formatTime(`${start}:00 تا ${start + 1}:00`)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <Input
                id="teckon-qty"
                label="تعداد نفرات"
                type="number"
                min={1}
                max={slot.remaining}
                required
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
              />
              <Input
                id="teckon-name"
                name="name"
                label="نام و نام خانوادگی"
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
              />
              <Input
                id="teckon-phone"
                name="phone"
                label="شماره همراه"
                required
                inputMode="tel"
                type="tel"
                maxLength={11}
                autoComplete="tel"
              />
              <p>
                مبلغ کل <strong>{toman(total)}</strong>
              </p>
              <Button type="submit" disabled={busy}>
                ثبت درخواست و پرداخت آزمایشی
              </Button>
            </form>
          ) : (
            <p>تاریخ و یک فضای آزاد رو انتخاب کن.</p>
          )}
          {error && (
            <p role="alert" className="field-error">
              {error}
            </p>
          )}
          {status && <p role="status">{status}</p>}
        </section>
      </div>
      <dialog
        ref={dialog}
        onCancel={(event) => event.preventDefault()}
        aria-labelledby="teckon-payment-title"
        className="m-auto w-[min(90%,30rem)] rounded-2xl bg-white p-6 text-inherit shadow-lg backdrop:bg-black/50"
      >
        <h2 id="teckon-payment-title">درگاه آزمایشی تکآن</h2>
        <p>
          مبلغ رزرو {hold ? toman(hold.amount) : ""} است. وجهی جابه‌جا نمی‌شود.
        </p>
        <div className="my-4 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => pay("paid")}>
            پرداخت موفق
          </Button>
          <Button
            disabled={busy}
            variant="secondary"
            onClick={() => pay("cancelled")}
          >
            لغو پرداخت
          </Button>
        </div>
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
      </dialog>
    </>
  );
}
