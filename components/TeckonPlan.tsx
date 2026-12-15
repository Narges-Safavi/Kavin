import { useState } from "react";
import RoomScene from "./RoomScene";
import { formatNumber as fa } from "@/lib/date";
import styles from "./Teckon.module.css";

function Plant() {
  return (
    <svg aria-hidden="true" width="36" height="36" viewBox="0 0 40 40">
      <circle cx="20" cy="21" r="13" fill="#dbd7c7" />
      {[0, 60, 120, 180, 240, 300].map((angle, i) => (
        <path
          key={angle}
          transform={`rotate(${angle} 20 20)`}
          d="M20 21Q9 11 19 1Q29 9 20 21"
          fill={["#67916a", "#88ac72", "#3f775b"][i % 3]}
        />
      ))}
      <circle cx="20" cy="20" r="4" fill="var(--accent)" />
    </svg>
  );
}

type PlanProps = {
  capacity: number;
  occupied: number[];
  chosen: number[];
  change: (seats: number[]) => void;
};
export default function TeckonPlan({
  capacity,
  occupied,
  chosen,
  change,
}: PlanProps) {
  const [iso, setIso] = useState(false);
  const toggle = (n: number) =>
    change(
      chosen.includes(n)
        ? chosen.filter((v) => v !== n)
        : [...chosen, n].sort((a, b) => a - b),
    );
  return (
    <>
      <div className={styles.legend}>
        <strong>نمای شماتیک سالن</strong>
        <span>آزاد</span>
        <span>انتخاب شما</span>
        <span>رزروشده</span>
      </div>
      {capacity === 60 && (
        <div className="view-switch">
          <button
            type="button"
            aria-pressed={!iso}
            onClick={() => setIso(false)}
          >
            از بالا
          </button>
          <button type="button" aria-pressed={iso} onClick={() => setIso(true)}>
            نمای سه‌بعدی
          </button>
        </div>
      )}
      {iso && capacity === 60 ? (
        <div className="room-scene seat-view">
          <RoomScene
            kind="hall"
            capacity={capacity}
            selection={{ chosen, occupied, toggle }}
          />
        </div>
      ) : (
        <div className={styles.floor}>
          <div className={styles.edge}>
            <Plant />
            <i />
            کمدهای سالن
            <i />
            <Plant />
          </div>
          <div className={styles.tables}>
            {Array.from({ length: Math.ceil(capacity / 10) }, (_, position) => {
              const index =
                capacity === 60 ? [0, 2, 4, 1, 3, 5][position] : position;
              const numbers = Array.from(
                { length: Math.min(10, capacity - index * 10) },
                (_, i) => index * 10 + i + 1,
              );
              const table = "بخش " + fa(index + 1);
              return (
                <div
                  key={index}
                  role="group"
                  aria-label={table}
                  className={styles.island}
                >
                  {[0, 1].map((side) => (
                    <div key={side} className={styles.row}>
                      {numbers.slice(side * 5, side * 5 + 5).map((n) => {
                        const active = chosen.includes(n);
                        const taken = occupied.includes(n);
                        return (
                          <button
                            key={n}
                            type="button"
                            disabled={taken}
                            aria-label={`صندلی ${fa(n)}، ${table}${taken ? "، رزروشده" : ""}`}
                            aria-pressed={active}
                            onClick={() => toggle(n)}
                          >
                            <span>{fa(n)}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                  <div className={styles.desk}>
                    <i />
                    {table}
                    <i />
                  </div>
                </div>
              );
            })}
          </div>
          <div className={styles.edge}>
            <Plant />
            <b />
            دیوار شیشه‌ای
            <b />
            <Plant />
          </div>
        </div>
      )}
    </>
  );
}
