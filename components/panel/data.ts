import { apiRequest, ApiError } from "@/lib/api";
import { formatNumber, formatPersianDate, formatTime } from "@/lib/date";
import type { AuthUser } from "@/lib/auth";

export type Profile = AuthUser & {
  firstName: string;
  lastName: string;
  phone: string;
  manager: boolean;
};
export type Plan = {
  code: string;
  price: number;
  title: string;
  active: boolean;
};
export type Venue = {
  venue: string;
  name: string;
  price: number;
  capacity: number;
  is_active: boolean;
};
export type Entry = {
  id: string;
  user: string;
  name: string;
  venue: string | null;
  plan: string;
  phone: string;
  contact: string;
  date: string;
  end: string | null;
  start: string;
  finish: string;
  seats: number[];
  qty: number;
  state: string;
  total: number;
  paid: string | null;
  refund: string | null;
  created: string;
  expires: string | null;
};
export type Summary = {
  profile: Profile;
  today: string;
  count: number;
  memberships: number;
  pending: number;
  revenue: number;
  next: Entry[];
  plans: Plan[];
  spaces: Venue[];
  closed: string[];
  fixed: string[];
  members: number;
};
export const money = (amount: number) => formatNumber(amount) + " تومان";
export const date = (day: string) => formatPersianDate(day, true);
export const period = (e: Entry) =>
  date(e.date) +
  (e.end ? " تا " + date(e.end) : "") +
  " · " +
  formatTime(e.start + " تا " + e.finish);
export const labels: Record<string, string> = {
  pending: "منتظر پرداخت",
  expired: "مهلت تمام شد",
  cancelled: "لغو شده",
  void: "پرداخت لغوشده",
  upcoming: "پیش رو",
  in_progress: "در حال استفاده",
  past: "پایان یافته",
};
export function api<T>(url: string, body?: object) {
  return apiRequest<T>("/" + url, {
    baseUrl: "/api/kavin",
    method: body ? "POST" : "GET",
    body,
  });
}
export function message(e: unknown) {
  if (e instanceof ApiError) {
    if (e.status === 401) {
      window.location.replace("/login");
      return "دوباره وارد شو.";
    }
    return Object.values(e.errors).flat()[0] || e.message;
  }
  return e instanceof Error ? e.message : "خطایی رخ داد.";
}
export const nextDay = (day: string) =>
  new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10);
export const timestamp = (value: string) =>
  new Date(value).toLocaleString("fa-IR", {
    timeZone: "Asia/Tehran",
    dateStyle: "medium",
    timeStyle: "short",
  });
