import type { SiteVisit } from "./project-store";

export const VISIT_WINDOWS = ["Morning, 9 am–12 pm", "Afternoon, 12–4 pm", "Evening, 4–7 pm"];

/** Bookable visit dates: from tomorrow up to 60 days ahead, as yyyy-mm-dd (local time). */
export function visitDateRange(today = new Date()) {
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const min = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const max = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 60);
  return { min: iso(min), max: iso(max) };
}

export const emptyVisit: SiteVisit = {
  name: "",
  phone: "",
  email: "",
  flat: "",
  street: "",
  landmark: "",
  city: "",
  pincode: "",
  date: "",
  window: "",
};

/** Indian mobile number: 10 digits starting 6-9, optional +91 or 0 prefix and spaces. */
export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export type VisitErrors = Partial<Record<keyof SiteVisit, string>>;

export function validateVisit(v: SiteVisit, today = new Date()): VisitErrors {
  const e: VisitErrors = {};
  const { min, max } = visitDateRange(today);
  if (v.name.trim().length < 2) e.name = "Enter your full name.";
  if (!normalisePhone(v.phone)) e.phone = "Enter a 10-digit Indian mobile number.";
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) {
    e.email = "Enter a valid email, or leave it blank.";
  }
  if (!v.flat.trim()) e.flat = "Enter your flat or house number and building.";
  if (!v.street.trim()) e.street = "Enter your street or area.";
  if (v.city.trim().length < 2) e.city = "Enter your city.";
  if (!/^[1-9]\d{5}$/.test(v.pincode.trim())) e.pincode = "Enter a 6-digit pincode.";
  if (!v.date) e.date = "Choose a date for the visit.";
  else if (v.date < min || v.date > max)
    e.date = "Choose a date from tomorrow up to 60 days ahead.";
  if (!VISIT_WINDOWS.includes(v.window)) e.window = "Choose a time that suits you.";
  return e;
}

/** Trimmed copy with the phone number in its 10-digit form. */
export function cleanVisit(v: SiteVisit): SiteVisit {
  const t = Object.fromEntries(Object.entries(v).map(([k, val]) => [k, val.trim()])) as SiteVisit;
  return { ...t, phone: normalisePhone(t.phone) ?? t.phone };
}

export function formatVisitDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
