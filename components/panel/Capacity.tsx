import { useState, useEffect } from "react";
import Link from "next/link";
import { formatNumber as fa } from "@/lib/date";
import { api, message } from "./data";
import c from "./Panel.module.css";
type Stock = {
  closed: boolean;
  spaces: {
    id: string;
    capacity: number;
    slots: { remaining: number; occupiedSeats?: number[] }[];
  }[];
};
export default function Capacity({
  admin,
  day,
}: {
  admin: boolean;
  day: string;
}) {
  const [stock, setStock] = useState<Stock>();
  const [error, setError] = useState("");
  const [seat, setSeat] = useState<number>();
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let current = true;
    api<Stock>("teckon/availability?date=" + day)
      .then((value) => {
        if (current) {
          setStock(value);
          setError("");
        }
      })
      .catch((e) => {
        if (current) setError(message(e));
      });
    return () => {
      current = false;
    };
  }, [day, refresh]);
  const hall = stock?.spaces.find((v) => v.id === "hall");
  const slot = hall?.slots[0];
  const taken = slot?.occupiedSeats ?? [];
  const offices =
    stock?.spaces.filter(
      (v) => v.id.startsWith("office-") && v.slots.some((s) => s.remaining),
    ).length ?? 0;
  return (
    <section className={c.card}>
      <div className={c.line}>
        <h2>امروز در سالن</h2>
        <button onClick={() => setRefresh((v) => v + 1)}>به‌روزرسانی</button>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !stock ? (
        <p role="status">بررسی ظرفیت…</p>
      ) : stock.closed ? (
        <p>امروز رزرو بسته است.</p>
      ) : !hall ? (
        <p>رزرو سالن غیرفعال است.</p>
      ) : !slot ? (
        <p>ساعت کاری امروز تمام شده.</p>
      ) : (
        <div className={c.capacity}>
          <div>
            <strong>{fa(slot.remaining)} صندلی آزاد</strong>
            <small>
              از {fa(hall.capacity)} صندلی · {fa(offices)} دفتر آزاد
            </small>
            <p aria-live="polite">
              {seat
                ? "صندلی " +
                  fa(seat) +
                  (taken.includes(seat) ? " · پر" : " · آزاد")
                : "برای دیدن وضعیت، روی صندلی بزن."}
            </p>
            <Link
              className="text-link"
              href={admin ? "/manage?tab=calendar" : "/teckon"}
            >
              {admin ? "تقویم همهٔ فضاها" : "رفتن به انتخاب صندلی"} ←
            </Link>
          </div>
          <div className={c.mini} aria-label="چیدمان امروز سالن">
            {Array.from({ length: Math.ceil(hall.capacity / 10) }, (_, i) => {
              const zone = hall.capacity === 60 ? [0, 2, 4, 1, 3, 5][i] : i;
              return (
                <div key={zone}>
                  {Array.from(
                    { length: Math.min(10, hall.capacity - zone * 10) },
                    (_, j) => {
                      const n = zone * 10 + j + 1;
                      return (
                        <button
                          key={n}
                          aria-label={
                            "صندلی " +
                            fa(n) +
                            (taken.includes(n) ? " پر" : " آزاد")
                          }
                          data-taken={taken.includes(n)}
                          aria-pressed={seat === n}
                          onClick={() => setSeat(n)}
                        >
                          {fa(n)}
                        </button>
                      );
                    },
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
