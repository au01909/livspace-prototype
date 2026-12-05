import { describe, expect, it } from "vitest";

import {
  VISIT_WINDOWS,
  cleanVisit,
  emptyVisit,
  normalisePhone,
  validateVisit,
  visitDateRange,
} from "@/lib/site-visit";

const today = new Date(2026, 11, 5); // 5 Dec 2026
const good = {
  ...emptyVisit,
  name: "Asha Rao",
  phone: "+91 98765 43210",
  flat: "B-402, Green Meadows",
  street: "5th Cross, HSR Layout",
  city: "Bengaluru",
  pincode: "560102",
  date: "2026-12-10",
  window: VISIT_WINDOWS[0]!,
};

describe("site measurement booking", () => {
  it("accepts a complete booking and normalises the mobile number", () => {
    expect(validateVisit(good, today)).toEqual({});
    expect(cleanVisit({ ...good, name: "  Asha Rao " })).toMatchObject({
      name: "Asha Rao",
      phone: "9876543210",
    });
  });

  it("asks for every required detail", () => {
    const errors = validateVisit(emptyVisit, today);
    expect(Object.keys(errors).sort()).toEqual(
      ["city", "date", "flat", "name", "phone", "pincode", "street", "window"].sort(),
    );
    expect(errors.email).toBeUndefined();
    expect(errors.landmark).toBeUndefined();
  });

  it("rejects invalid phone, pincode, email and out-of-range dates", () => {
    expect(normalisePhone("12345 67890")).toBeNull();
    expect(normalisePhone("09876543210")).toBe("9876543210");
    const errors = validateVisit(
      { ...good, phone: "555", pincode: "012345", email: "not-an-email", date: "2026-12-05" },
      today,
    );
    expect(Object.keys(errors).sort()).toEqual(["date", "email", "phone", "pincode"]);
    expect(validateVisit({ ...good, date: "2027-03-01" }, today).date).toBeDefined();
  });

  it("offers dates from tomorrow to 60 days ahead", () => {
    expect(visitDateRange(today)).toEqual({ min: "2026-12-06", max: "2027-02-03" });
  });
});
