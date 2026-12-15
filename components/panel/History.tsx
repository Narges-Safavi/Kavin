import { useEffect, useRef, useState, type ReactNode } from "react";
import { formatNumber as fa } from "@/lib/date";
import {
  api,
  message,
  money,
  period,
  labels,
  timestamp,
  type Entry,
} from "./data";
import DatePicker from "../ui/DatePicker";
import c from "./Panel.module.css";

type Member = {
  username: string;
  first_name: string;
  last_name: string;
  visits: number;
  date_joined: string;
  email: string;
};
export function Modal({
  children,
  close,
  busy = false,
}: {
  children: ReactNode;
  close: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={c.modal}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      {children}
    </dialog>
  );
}
export function Checkout({
  id,
  amount,
  close,
}: {
  id: string;
  amount: number;
  close: (status: string) => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function pay(outcome: string) {
    setBusy(true);
    setError("");
    try {
      await api("teckon/test-payment", { ref: id, outcome });
      close(
        outcome === "paid"
          ? "پرداخت آزمایشی تأیید شد. فاکتور آماده است."
          : "درخواست پرداخت لغو شد.",
      );
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal close={() => close("")} busy={busy}>
      <h2>درگاه آزمایشی تکآن</h2>
      <strong>{money(amount)}</strong>
      <p>
        پولی جابه‌جا نمی‌شه. درخواست تا ۱۰ دقیقه از زمان ثبت در بخش پرداخت‌ها
        قابل پیگیریه.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className={c.tools}>
        <button
          className="button button-primary"
          disabled={busy}
          onClick={() => pay("paid")}
        >
          پرداخت موفق
        </button>
        <button
          className="button button-secondary"
          disabled={busy}
          onClick={() => pay("cancelled")}
        >
          لغو پرداخت
        </button>
        <button disabled={busy} onClick={() => close("")}>
          بستن
        </button>
      </div>
    </Modal>
  );
}
function Invoice({ entry: e, close }: { entry: Entry; close: () => void }) {
  return (
    <Modal close={close}>
      <article className={c.invoice}>
        <div className={c.line}>
          <h2>کاوین / تکآن</h2>
          <b>{e.refund ? "برگشت آزمایشی" : "پرداخت آزمایشی"}</b>
        </div>
        <h3>صورتحساب خدمات فضای کار</h3>
        <bdi>{e.id}</bdi>
        <p>مشتری · {e.contact || e.user}</p>
        <p>
          {e.name} · {fa(e.qty)} نفر
        </p>
        <p>{period(e)}</p>
        {!!e.seats.length && (
          <p>صندلی‌ {e.seats.map((n) => fa(n)).join("، ")}</p>
        )}
        {e.paid && <p>زمان پرداخت · {timestamp(e.paid)}</p>}
        {e.refund && <p>زمان برگشت · {timestamp(e.refund)}</p>}
        <div className={c.line}>
          <span>مبلغ پرداختی</span>
          <strong>{money(e.total)}</strong>
        </div>
        {e.refund && <p>مبلغ برگشتی · {money(e.total)}</p>}
        <small>این سند آزمایشی است و اعتبار مالیاتی ندارد.</small>
      </article>
      <div className={c.tools}>
        <button
          className="button button-primary"
          onClick={() => window.print()}
        >
          چاپ / ذخیره PDF
        </button>
        <button onClick={close}>بستن</button>
      </div>
    </Modal>
  );
}
type Props = {
  admin: boolean;
  section: string;
  tick: number;
  reload: () => void;
  onRenew: (e: Entry) => void;
};
export default function History({
  admin,
  section,
  tick,
  reload,
  onRenew,
}: Props) {
  const [list, setList] = useState<{
    rows: (Entry | Member)[];
    count: number;
    key: string;
  }>();
  const [filter, setFilter] = useState({
    page: 1,
    search: "",
    status: "all",
    date: "",
  });
  const [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [modal, setModal] = useState<{ action: string; entry: Entry }>();
  const [busy, setBusy] = useState(false);
  const query = new URLSearchParams({
    section,
    page: String(filter.page),
    search: filter.search,
    status: filter.status,
  });
  if (filter.date) query.set("date", filter.date);
  const url = "panel/" + (admin ? "manage" : "account") + "/history?" + query;
  const key = url + ":" + tick;
  useEffect(() => {
    let current = true;
    const timer = setTimeout(
      () =>
        api<{ rows: (Entry | Member)[]; count: number }>(url)
          .then((r) => {
            if (current) {
              setList({ ...r, key });
              setError("");
            }
          })
          .catch((e) => {
            if (current) setError(message(e));
          }),
      180,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [key, url]);
  const update = (patch: Partial<typeof filter>) =>
    setFilter({ ...filter, page: 1, ...patch });
  const members = section === "members";
  async function cancel(entry: Entry) {
    setBusy(true);
    try {
      if (admin) await api("panel/manage/cancel", { id: entry.id });
      else await api("bookings/" + entry.id + "/cancel", {});
      setNotice("رزرو لغو شد و ظرفیت آزاد شد.");
      setModal(undefined);
      reload();
    } catch (e) {
      setModal(undefined);
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={c.card}>
      <div className={c.filters}>
        <input
          type="search"
          aria-label="جست‌وجو"
          placeholder={
            members ? "نام کاربری یا ایمیل" : "نام، فضا یا شناسهٔ رزرو"
          }
          value={filter.search}
          onChange={(e) => update({ search: e.target.value })}
        />
        {!members && (
          <>
            <select
              aria-label="وضعیت"
              value={filter.status}
              onChange={(e) => update({ status: e.target.value })}
            >
              {Object.entries({
                all: "همهٔ وضعیت‌ها",
                confirmed: "تأییدشده",
                pending: "منتظر پرداخت",
                expired: "منقضی",
                cancelled: "لغو رزرو",
                void: "لغو پرداخت",
              }).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <DatePicker
              id="historyDay"
              label="تاریخ رزرو"
              allowPast
              value={filter.date}
              onChange={(date) => update({ date })}
            />
          </>
        )}
        <button
          type="button"
          onClick={() => {
            update({ search: "", status: "all", date: "" });
            reload();
          }}
        >
          بازنشانی
        </button>
      </div>
      {notice && (
        <p className={c.success} role="status">
          {notice}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {list?.key !== key ? (
        !error && <p role="status">دریافت اطلاعات…</p>
      ) : (
        <>
          <small>{fa(list.count)} نتیجه</small>
          {list.rows.map((e) =>
            "username" in e ? (
              <div key={e.username} className={c.item}>
                <div>
                  <strong>
                    {e.username} · {e.first_name} {e.last_name}
                  </strong>
                  <small>
                    {e.email || "بدون ایمیل"} · عضویت {timestamp(e.date_joined)}
                  </small>
                </div>
                <b>{fa(e.visits)} رزرو تأییدشده</b>
              </div>
            ) : (
              <div key={e.id} className={c.item}>
                <div>
                  <span className={c.badge} data-state={e.state}>
                    {e.refund
                      ? "برگشت آزمایشی"
                      : section === "payments" && e.paid
                        ? "پرداخت موفق"
                        : labels[e.state]}
                  </span>
                  <h3>{e.name}</h3>
                  {admin && (
                    <p>
                      {e.user} · {e.contact} <bdi>{e.phone}</bdi>
                    </p>
                  )}
                  <p>{period(e)}</p>
                  <p>
                    {fa(e.qty)} نفر{" "}
                    {e.seats.length > 0 &&
                      " · صندلی‌ " + e.seats.map((n) => fa(n)).join("، ")}
                  </p>
                  <small>
                    شناسه <bdi>{e.id.slice(0, 8).toUpperCase()}</bdi> ·{" "}
                    {timestamp(e.paid || e.created)}
                  </small>
                </div>
                <div className={c.actions}>
                  <strong>{money(e.total)}</strong>
                  {e.paid && (
                    <button
                      onClick={() => setModal({ action: "invoice", entry: e })}
                    >
                      مشاهدهٔ فاکتور
                    </button>
                  )}
                  {!admin && e.state === "pending" && (
                    <button
                      onClick={() => setModal({ action: "pay", entry: e })}
                    >
                      ادامهٔ پرداخت
                    </button>
                  )}
                  {e.plan &&
                    !admin &&
                    ["upcoming", "in_progress", "past"].includes(e.state) && (
                      <button onClick={() => onRenew(e)}>تمدید اشتراک</button>
                    )}
                  {e.state === "upcoming" && (
                    <button
                      className={c.danger}
                      onClick={() => setModal({ action: "cancel", entry: e })}
                    >
                      لغو رزرو
                    </button>
                  )}
                </div>
              </div>
            ),
          )}
          {!list.rows.length && <p className={c.empty}>موردی پیدا نشد.</p>}
          {list.count > 12 && (
            <div className={c.line}>
              <button
                disabled={filter.page === 1}
                onClick={() => update({ page: filter.page - 1 })}
              >
                → قبلی
              </button>
              {fa(filter.page)} از {fa(Math.ceil(list.count / 12))}
              <button
                disabled={list.count <= filter.page * 12}
                onClick={() => update({ page: filter.page + 1 })}
              >
                بعدی ←
              </button>
            </div>
          )}
        </>
      )}
      {modal?.action === "cancel" && (
        <Modal close={() => setModal(undefined)} busy={busy}>
          <h2>رزرو لغو بشه؟</h2>
          <p>
            {modal.entry.name} · {period(modal.entry)}
          </p>
          <p>
            ظرفیت آزاد می‌شه و اگه پرداخت آزمایشی داشتی، مبلغ به‌صورت آزمایشی
            برمی‌گرده.
          </p>
          <div className={c.tools}>
            <button
              disabled={busy}
              className="button button-danger"
              onClick={() => cancel(modal.entry)}
            >
              تأیید لغو
            </button>
            <button disabled={busy} onClick={() => setModal(undefined)}>
              انصراف
            </button>
          </div>
        </Modal>
      )}
      {modal?.action === "invoice" && (
        <Invoice entry={modal.entry} close={() => setModal(undefined)} />
      )}
      {modal?.action === "pay" && (
        <Checkout
          id={modal.entry.id}
          amount={modal.entry.total}
          close={(status) => {
            setModal(undefined);
            setNotice(status);
            reload();
          }}
        />
      )}
    </section>
  );
}
