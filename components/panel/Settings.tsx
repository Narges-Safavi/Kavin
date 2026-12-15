import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Input from "../ui/Input";
import DatePicker from "../ui/DatePicker";
import { logout } from "@/lib/auth";
import { formatNumber as fa } from "@/lib/date";
import { api, message, date, type Summary } from "./data";
import c from "./Panel.module.css";

type Slot = { start: number; remaining: number; occupiedSeats?: number[] };
type Inventory = {
  date: string;
  closed: boolean;
  spaces: { id: string; name: string; slots: Slot[] }[];
};
export default function Settings({
  data,
  section,
  reload,
}: {
  data: Summary;
  section: string;
  reload: () => void;
}) {
  const router = useRouter();
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [day, setDay] = useState(data.today),
    [inventory, setInventory] = useState<Inventory>();
  const profile = data.profile;
  useEffect(() => {
    if (section !== "calendar") return;
    let current = true;
    api<Inventory>("teckon/availability?date=" + day)
      .then((value) => {
        if (current) setInventory(value);
      })
      .catch((e) => {
        if (current) setError(message(e));
      });
    return () => {
      current = false;
    };
  }, [section, day, data]);
  async function save(path: string, body: object, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api("panel/" + path, body);
      if (path === "account/password") {
        await logout().catch(() => undefined);
        router.replace("/login");
        return;
      }
      setNotice(success);
      reload();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function update(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (section === "password" && fields.password !== fields.confirm) {
      setNotice("");
      setError("تکرار رمز درست نیست.");
      return;
    }
    void save("account/" + section, fields, "اطلاعات ذخیره شد.");
    e.currentTarget
      .querySelectorAll<HTMLInputElement>("input[type=password]")
      .forEach((input) => {
        input.value = "";
      });
  }
  const result = (
    <>
      {error && <p role="alert">{error}</p>}
      {notice && (
        <p role="status" className={c.success}>
          {notice}
        </p>
      )}
    </>
  );
  if (section === "calendar") {
    const closed = data.closed.includes(day);
    return (
      <section className={c.card}>
        <div className={c.line}>
          <h2>ظرفیت روزانه</h2>
          <button className="button button-secondary" onClick={reload}>
            به‌روزرسانی
          </button>
        </div>
        <div className={c.pair}>
          <DatePicker
            label="روز مورد نظر"
            id="day"
            value={day}
            onChange={(value) => {
              setDay(value);
              setError("");
              setNotice("");
            }}
          />
          <button
            className={"button button-" + (closed ? "primary" : "danger")}
            disabled={busy || data.fixed.includes(day)}
            onClick={() => {
              if (
                window.confirm(
                  (closed ? "باز کردن" : "بستن") + " رزرو " + date(day) + "؟",
                )
              )
                void save(
                  "manage/" + (closed ? "open" : "close"),
                  { date: day },
                  closed ? "رزرو باز شد." : "رزرو بسته شد.",
                );
            }}
          >
            {closed ? "باز کردن رزرو" : "بستن رزرو این روز"}
          </button>
        </div>
        {result}
        {inventory?.date === day &&
          (inventory.closed ? (
            <p>در این روز رزرو بسته است.</p>
          ) : (
            inventory.spaces.map((v) => (
              <div className={c.item} key={v.id}>
                <div>
                  <strong>{v.name}</strong>
                  {v.id === "hall" && !!v.slots[0]?.occupiedSeats?.length && (
                    <p>
                      صندلی‌های غیرآزاد ·{" "}
                      {v.slots[0].occupiedSeats.map((n) => fa(n)).join("، ")}
                    </p>
                  )}
                  <div className={c.tools}>
                    {v.slots.map((s) => (
                      <span
                        className={c.badge}
                        key={s.start}
                        data-state={!s.remaining ? "cancelled" : ""}
                      >
                        {v.id === "hall"
                          ? fa(s.remaining) + " صندلی آزاد"
                          : (v.id.startsWith("office")
                              ? "تمام روز"
                              : fa(s.start) + " تا " + fa(s.start + 1)) +
                            (s.remaining ? " · آزاد" : " · پر")}
                      </span>
                    ))}
                    {!v.slots.length && "ساعت کاری تمام شده."}
                  </div>
                </div>
              </div>
            ))
          ))}
        <h3>روزهای بسته</h3>
        <div className={c.tools}>
          {data.closed.map((d) => (
            <button key={d} onClick={() => setDay(d)}>
              {date(d)}
            </button>
          ))}
          {!data.closed.length && "روز بسته‌ای ثبت نشده."}
        </div>
      </section>
    );
  }
  if (section === "spaces") {
    const pricing = (
      key: string,
      name: string,
      price: number,
      active: boolean,
      monthly: boolean,
    ) => (
      <form
        key={key + price + active}
        className={c.pricing}
        onSubmit={(e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          void save(
            "manage/" + (monthly ? "plan" : "space"),
            {
              key,
              price: Number(values.get("price")),
              active: values.has("active"),
            },
            name + " به‌روز شد.",
          );
        }}
      >
        <span>
          <b>{name}</b>
          <small>
            {monthly
              ? "۳۰ روزه"
              : key === "hall"
                ? "هر نفر در روز"
                : key.startsWith("office")
                  ? "روزانه"
                  : "ساعتی"}
          </small>
        </span>
        <input
          aria-label={"قیمت " + name}
          type="number"
          min="1"
          max="2147483647"
          required
          name="price"
          defaultValue={price}
        />
        <label>
          <input type="checkbox" name="active" defaultChecked={active} /> فعال
        </label>
        <button disabled={busy} className="button button-secondary">
          ذخیره
        </button>
      </form>
    );
    return (
      <section className={c.card}>
        <h2>قیمت‌ها به تومان</h2>
        <p>
          تغییر تعرفه روی رزروهای ثبت‌شده اثر نداره. غیرفعال‌سازی جلوی خرید جدید
          رو می‌گیره.
        </p>
        {result}
        {data.spaces.map((s) =>
          pricing(s.venue, s.name, s.price, s.is_active, false),
        )}
        <h2>اشتراک‌ها</h2>
        {data.plans.map((p) =>
          pricing(p.code, p.title, p.price, p.active, true),
        )}
      </section>
    );
  }
  return (
    <form className={c.card} onSubmit={update}>
      {section === "profile" ? (
        <>
          <h2>حساب {profile.username}</h2>
          <div className={c.pair}>
            <Input
              label="نام"
              name="firstName"
              id="firstName"
              maxLength={150}
              defaultValue={profile.firstName}
            />
            <Input
              label="نام خانوادگی"
              name="lastName"
              id="lastName"
              maxLength={150}
              defaultValue={profile.lastName}
            />
            <Input
              label="موبایل"
              name="phone"
              id="phone"
              type="tel"
              maxLength={11}
              defaultValue={profile.phone}
            />
            <Input
              label="ایمیل بازیابی"
              name="email"
              id="email"
              type="email"
              defaultValue={profile.email}
            />
          </div>
        </>
      ) : (
        <>
          <h2>رمز تازه انتخاب کن</h2>
          <p>
            بعد از تغییر رمز، همهٔ نشست‌ها بسته می‌شن و باید دوباره وارد بشی.
          </p>
          <div className={c.pair}>
            <Input
              id="new"
              label="رمز جدید"
              name="password"
              autoComplete="new-password"
              type="password"
              minLength={8}
              required
            />
            <Input
              id="confirm"
              label="تکرار رمز"
              name="confirm"
              type="password"
              autoComplete="new-password"
              required
            />
          </div>
        </>
      )}
      <Input
        label="رمز فعلی برای تأیید"
        id="current"
        type="password"
        name="current"
        autoComplete="current-password"
        required
      />
      {result}
      <button disabled={busy} className="button button-primary">
        {section === "profile" ? "ذخیرهٔ تغییرات" : "تغییر رمز و خروج"}
      </button>
    </form>
  );
}
