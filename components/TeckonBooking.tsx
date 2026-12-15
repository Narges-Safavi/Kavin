"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import RoomScene from "./RoomScene";
import Image from "next/image";
import TeckonPlan from "./TeckonPlan";
import styles from "./Teckon.module.css";
import DatePicker from "./ui/DatePicker";
import Button from "./ui/Button";
import Input from "./ui/Input";
import { formatNumber, formatTime, formatPersianDate } from "@/lib/date";

type Slot = { start: number; remaining: number; occupiedSeats?: number[] };
type Venue = {
  id: string;
  name: string;
  image: string;
  features: string;
  unit: "day" | "hour";
  capacity: number;
  price: number;
  slots: Slot[];
};
type Hold = { seats: number[]; ref: string; amount: number; expires: number };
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
    `/api/kavin/teckon/${path}`,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : undefined,
  );
  const result = await response.json();
  if (response.status === 401)
    throw new BookingError("برای ثبت رزرو وارد حساب کاربری‌ات شو.", "login");
  if (!response.ok)
    throw new BookingError(
      Object.values<string[]>(result.errors ?? {}).flat()[0] ??
        result.detail ??
        "درخواست انجام نشد.",
      result.code,
    );
  return result;
}

export default function TeckonBooking({
  today,
  signedIn,
  preferred,
  initialSeats,
  initialHour,
  initialQty,
}: {
  today: string;
  signedIn: boolean;
  preferred?: string;
  initialSeats: number[];
  initialHour?: number;
  initialQty: number;
}) {
  const router = useRouter();
  const [day, setDay] = useState(today);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [paymentEnabled, setPaymentEnabled] = useState(true);
  const [closed, setClosed] = useState(false);
  const [selected, setSelected] = useState(preferred ?? "hall");
  const [hour, setHour] = useState<number | undefined>(initialHour);
  const [seats, setSeats] = useState<number[]>(initialSeats);
  const [quantity, setQuantity] = useState(initialQty);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [hold, setHold] = useState<Hold>();
  const feedback = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (status) feedback.current?.scrollIntoView({ block: "center" });
  }, [status]);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let current = true;
    request<{ spaces: Venue[]; closed: boolean; paymentEnabled?: boolean }>(
      `availability?date=${encodeURIComponent(day)}`,
    )
      .then(({ spaces, closed, paymentEnabled }) => {
        if (!current) return;
        setVenues(spaces);
        setHour((old) =>
          spaces
            .find((v) => v.id === selected)
            ?.slots.some((slot) => slot.start === old && slot.remaining)
            ? old
            : undefined,
        );
        const occupied = spaces.find((item) => item.id === "hall")?.slots[0]
          ?.occupiedSeats;
        setSeats((old) =>
          occupied ? old.filter((n) => !occupied.includes(n)) : [],
        );
        setClosed(closed);
        setPaymentEnabled(paymentEnabled !== false);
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
  }, [day, reload, selected]);

  const venue = venues.find((item) => item.id === selected) ?? venues[0];
  const hall = venue?.id === "hall";
  const count = hall ? seats.length : quantity;
  const seatText = (list: number[]) =>
    list.map((n) => formatNumber(n)).join("، ");
  const officeCount = venues.filter((v) => v.image === "office").length;
  const categories = venues.filter(
    (v) =>
      v.image !== "office" ||
      v.id === venues.find((item) => item.image === "office")?.id,
  );
  function reset() {
    setError("");
    setStatus("");
    setHour(undefined);
    setQuantity(1);
    setSeats([]);
  }
  const slots = venue?.slots.filter((slot) => slot.remaining > 0) ?? [];
  const slot =
    slots.find((item) => item.start === hour) ??
    (hour === undefined ? slots[0] : undefined);
  const total = venue ? venue.price * (venue.id === "hall" ? count : 1) : 0;

  function signIn() {
    if (!venue || !slot) return;
    const draft = new URLSearchParams({
      space: venue.id,
      day,
      seats: seats.join(","),
      hour: String(slot.start),
      qty: String(count),
    });
    sessionStorage.removeItem("panel-return");
    sessionStorage.setItem("teckon-draft", "/teckon?" + draft);
    router.push("/login");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!venue || !slot || !count || busy || loading) return;
    if (!signedIn) return signIn();
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const result = await request<Hold>("bookings", {
        date: day,
        space: venue.id,
        qty: count,
        seats: hall ? seats : [],
        start: slot.start,
        name: values.get("name"),
        phone: values.get("phone"),
      });
      setHold(result);
      dialog.current?.showModal();
    } catch (reason) {
      if (reason instanceof BookingError && reason.code === "login") {
        signIn();
        return;
      }
      setError((reason as Error).message);
      setLoading(true);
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
          ? `رزرو آزمایشی ${venue?.name} برای ${formatPersianDate(day)}${hold.seats.length ? "، صندلی‌های " + seatText(hold.seats) : ""} ثبت شد. کد پیگیری ${result.code}`
          : "پرداخت لغو شد و ظرفیت آزاد شد.",
      );
      setLoading(true);
      setReload((value) => value + 1);
    } catch (reason) {
      setError((reason as Error).message);
      if (
        reason instanceof BookingError &&
        ["hold_expired", "not_found", "login", "permission_denied"].includes(
          reason.code ?? "",
        )
      ) {
        dialog.current?.close();
        setHold(undefined);
        setLoading(true);
        setReload((value) => value + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <fieldset disabled={busy || !!hold} className={styles.booking}>
        <div className={styles.heading}>
          <div>
            <h1>رزرو فضای تکآن</h1>
            <p>روز و فضای دلخواهت رو انتخاب کن.</p>
          </div>
          <DatePicker
            id="teckon-date"
            label="تاریخ رزرو"
            value={day}
            onChange={(value) => {
              if (value !== day) {
                reset();
                setLoading(true);
                setDay(value);
              }
            }}
          />
        </div>
        <div className={styles.tabs}>
          {categories.map((v) => (
            <button
              type="button"
              key={v.id}
              aria-pressed={v.image === venue?.image}
              onClick={() => {
                if (v.image !== venue?.image) {
                  reset();
                  setSelected(v.id);
                }
              }}
            >
              <Image
                src={`/images/teckon/${v.image}.webp`}
                width={128}
                height={108}
                alt=""
              />
              <span>
                {v.image === "office" ? "دفتر اختصاصی" : v.name}
                <small>
                  {v.image === "office"
                    ? formatNumber(officeCount) +
                      " دفتر · " +
                      formatNumber(v.capacity) +
                      " نفره"
                    : formatNumber(v.capacity) + " نفر"}{" "}
                  · {v.unit === "day" ? "روزانه" : "ساعتی"}
                </small>
              </span>
            </button>
          ))}
        </div>
        {status && (
          <p ref={feedback} className={styles.notice} role="status">
            {status}{" "}
            <Link href="/bookings" className="underline">
              رزروهای من ←
            </Link>
          </p>
        )}
        {error && !hold && (
          <div role="alert" className="field-error">
            {error}{" "}
            <button
              type="button"
              className="underline"
              onClick={() => {
                setLoading(true);
                setError("");
                setReload((v) => v + 1);
              }}
            >
              بررسی مجدد
            </button>
          </div>
        )}
        {loading && <p role="status">در حال بررسی ظرفیت…</p>}
        {!loading && !venues.length && !error && (
          <p role="status">فضایی برای رزرو فعال نیست.</p>
        )}
        {closed && !loading && (
          <p role="status" className={styles.notice}>
            رزرو این روز بسته است. یک روز دیگر را انتخاب کن.
          </p>
        )}
        {venue && !closed && (
          <div className={styles.layout} hidden={loading}>
            <section className={styles.map}>
              <div className={styles.title}>
                <h2>{hall ? "صندلی‌هات رو انتخاب کن" : venue.name}</h2>
                <span>
                  {hall
                    ? formatNumber(venue.slots[0]?.remaining ?? 0) +
                      " صندلی آزاد"
                    : "ظرفیت " + formatNumber(venue.capacity) + " نفر"}
                </span>
              </div>
              {hall ? (
                venue.slots[0]?.occupiedSeats && (
                  <TeckonPlan
                    capacity={venue.capacity}
                    occupied={venue.slots[0].occupiedSeats}
                    chosen={seats}
                    change={(list) => {
                      setSeats(list);
                      setStatus("");
                      setError("");
                    }}
                  />
                )
              ) : (
                <>
                  {venue.image === "office" && (
                    <div className={styles.choices}>
                      {venues
                        .filter((v) => v.image === "office")
                        .map((v) => (
                          <button
                            type="button"
                            key={v.id}
                            disabled={!v.slots[0]?.remaining}
                            aria-pressed={v.id === venue.id}
                            onClick={() => {
                              reset();
                              setSelected(v.id);
                            }}
                          >
                            {v.name}
                            {!v.slots[0]?.remaining ? " · پر" : ""}
                          </button>
                        ))}
                    </div>
                  )}
                  <div className="room-scene">
                    <RoomScene
                      kind={venue.image}
                      guests={quantity}
                      capacity={venue.capacity}
                    />
                    <span>نمای شماتیک · {formatNumber(quantity)} نفر</span>
                  </div>
                  <p className="mt-4">{venue.features} · رزرو کل فضا</p>
                  {venue.unit === "hour" && (
                    <div className={styles.choices}>
                      {venue.slots.map(({ start, remaining }) => (
                        <button
                          type="button"
                          key={start}
                          disabled={!remaining}
                          aria-pressed={slot?.start === start}
                          onClick={() => {
                            setHour(start);
                            setStatus("");
                            setError("");
                          }}
                        >
                          {formatTime(`${start}:00 تا ${start + 1}:00`)}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
              {slots.length === 0 && (
                <p role="status" className={styles.notice}>
                  برای این روز ظرفیت آزاد نداریم. تاریخ یا فضای دیگری رو انتخاب
                  کن.
                </p>
              )}
              {hall && count > 0 && (
                <a href="#receipt" className={styles.mobile}>
                  {formatNumber(count)} صندلی · {toman(total)}{" "}
                  <strong>ادامهٔ رزرو ←</strong>
                </a>
              )}
            </section>
            <aside id="receipt" className={styles.receipt}>
              <div className={styles.photo}>
                <Image
                  src={`/images/teckon/${venue.image}.webp`}
                  width={480}
                  height={240}
                  alt=""
                />
                <h2>{venue.name}</h2>
              </div>
              <form onSubmit={submit}>
                <div className={styles.line}>
                  <strong>خلاصهٔ رزرو</strong>
                  {formatPersianDate(day, true)}
                </div>
                {hall ? (
                  <div aria-live="polite">
                    <div className={styles.line}>
                      {formatNumber(count)} صندلی × {toman(venue.price)}
                      {count > 0 && (
                        <button type="button" onClick={() => setSeats([])}>
                          پاک کردن
                        </button>
                      )}
                    </div>
                    <div className={styles.chips}>
                      {seats.map((n) => (
                        <button
                          type="button"
                          key={n}
                          aria-label={"حذف صندلی " + formatNumber(n)}
                          onClick={() => setSeats(seats.filter((v) => v !== n))}
                        >
                          {formatNumber(n)} ×
                        </button>
                      ))}
                      {!count && "از روی نقشه یک یا چند صندلی انتخاب کن."}
                    </div>
                  </div>
                ) : (
                  <>
                    {(venue.image === "office" ||
                      venue.id === "conference") && (
                      <small>تعرفهٔ نمونه برای پیش‌نمایش</small>
                    )}
                    {venue.unit === "hour" && slot && (
                      <p>
                        {formatTime(
                          `ساعت ${slot.start}:00 تا ${slot.start + 1}:00`,
                        )}
                      </p>
                    )}
                    <Input
                      id="teckon-qty"
                      label="تعداد نفرات"
                      type="number"
                      min={1}
                      max={venue.capacity}
                      required
                      value={quantity || ""}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                    />
                  </>
                )}
                {signedIn && (
                  <>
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
                  </>
                )}
                <div className={styles.total}>
                  مبلغ کل <strong>{toman(total)}</strong>
                </div>
                {!signedIn && (
                  <small>
                    انتخاب‌هات تا برگشت از ورود یا ثبت‌نام حفظ می‌شن. ظرفیت بعد
                    از ثبت درخواست نگه داشته می‌شه.
                  </small>
                )}
                <Button
                  type="submit"
                  disabled={
                    !paymentEnabled || !slot || !count || loading || busy
                  }
                >
                  {!paymentEnabled
                    ? "درگاه پرداخت فعال نیست"
                    : busy
                      ? "در حال ثبت…"
                      : signedIn
                        ? "ثبت و پرداخت آزمایشی"
                        : "ورود و ادامهٔ رزرو"}
                </Button>
                {error && !hold && <p className="field-error">{error}</p>}
              </form>
            </aside>
          </div>
        )}
      </fieldset>
      <dialog
        ref={dialog}
        onCancel={(event) => {
          event.preventDefault();
          if (!busy) void pay("cancelled");
        }}
        aria-labelledby="teckon-payment-title"
        className="m-auto w-[min(90%,30rem)] rounded-2xl bg-white p-6 text-inherit shadow-lg backdrop:bg-black/50"
      >
        <h2 id="teckon-payment-title">درگاه آزمایشی تکآن</h2>
        <p>
          {venue?.name} · {formatPersianDate(day, true)}
        </p>
        {!!hold?.seats.length && <p>شمارهٔ صندلی‌ها‌ {seatText(hold.seats)}</p>}
        {venue?.unit === "hour" && slot && (
          <p>{formatTime(`ساعت ${slot.start}:00 تا ${slot.start + 1}:00`)}</p>
        )}
        <p>مهلت پرداخت ۱۰ دقیقه است.</p>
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
