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
  return (
    <>
      <div className={styles.legend}>
        <strong>نمای شماتیک سالن</strong>
        <span>آزاد</span>
        <span>انتخاب شما</span>
        <span>رزروشده</span>
      </div>
      <div className={styles.floor}>
        <div className={styles.edge}>
          <Plant />
          <i />
          پنجره‌ها
          <i />
          <Plant />
        </div>
        <div className={styles.tables}>
          {Array.from({ length: Math.ceil(capacity / 10) }, (_, index) => {
            const numbers = Array.from(
              { length: Math.min(10, capacity - index * 10) },
              (_, i) => index * 10 + i + 1,
            );
            const table = "میز " + fa(index + 1);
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
                          onClick={() =>
                            change(
                              active
                                ? chosen.filter((v) => v !== n)
                                : [...chosen, n].sort((a, b) => a - b),
                            )
                          }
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
          <b />↑ ورودی سالن
          <b />
          <Plant />
        </div>
      </div>
    </>
  );
}
