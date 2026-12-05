// Demo catalogue. Every rate here is an ILLUSTRATIVE value, not a Livspace price.
// Replace rates, packages and milestones with real catalogue data when available;
// a rate of null means "not priced yet" and makes the estimate show as pending.
import before from "@/assets/kitchen-before.jpg.asset.json";
import modern from "@/assets/kitchen-style-modern.jpg.asset.json";
import minimal from "@/assets/kitchen-style-minimal.jpg.asset.json";
import wood from "@/assets/kitchen-style-wood.jpg.asset.json";
import contemporary from "@/assets/kitchen-style-contemporary.jpg.asset.json";
import cabWhite from "@/assets/swatch-cabinet-white.jpg.asset.json";
import cabOak from "@/assets/swatch-cabinet-oak.jpg.asset.json";
import cabOlive from "@/assets/swatch-cabinet-olive.jpg.asset.json";
import ctGranite from "@/assets/swatch-counter-granite.jpg.asset.json";
import ctQuartz from "@/assets/swatch-counter-quartz.jpg.asset.json";
import ctMarble from "@/assets/swatch-counter-marble.jpg.asset.json";
import spSubway from "@/assets/swatch-splash-subway.jpg.asset.json";
import spZellige from "@/assets/swatch-splash-zellige.jpg.asset.json";
import spSlab from "@/assets/swatch-splash-slab.jpg.asset.json";
import hdSteel from "@/assets/swatch-handle-steel.jpg.asset.json";
import hdBlack from "@/assets/swatch-handle-black.jpg.asset.json";
import hdBrass from "@/assets/swatch-handle-brass.jpg.asset.json";

export const SAMPLE_BEFORE = before.url;

export type CategoryId = "cabinet" | "counter" | "splash" | "handle";
export type Materials = Record<CategoryId, string>;
export type BreakdownKey =
  | "cabinets"
  | "countertop"
  | "backsplash"
  | "hardware"
  | "installation"
  | "other";

export type MaterialOption = {
  id: string;
  name: string;
  image: string;
  /** Extra cost over the included option, in rupees. null = not priced yet. */
  rate: number | null;
  premium?: true;
};

export type Category = {
  id: CategoryId;
  label: string;
  breakdown: BreakdownKey;
  options: MaterialOption[];
};

export const CATEGORIES: Category[] = [
  {
    id: "cabinet",
    label: "Cabinet finish",
    breakdown: "cabinets",
    options: [
      { id: "white", name: "Matte white laminate", image: cabWhite.url, rate: 0 },
      { id: "olive", name: "Olive matte lacquer", image: cabOlive.url, rate: 38000 },
      { id: "oak", name: "Natural oak veneer", image: cabOak.url, rate: 48000, premium: true },
    ],
  },
  {
    id: "counter",
    label: "Countertop",
    breakdown: "countertop",
    options: [
      { id: "granite", name: "Black granite", image: ctGranite.url, rate: 0 },
      { id: "quartz", name: "White quartz", image: ctQuartz.url, rate: 32000 },
      { id: "marble", name: "Veined sintered stone", image: ctMarble.url, rate: 68000, premium: true },
    ],
  },
  {
    id: "splash",
    label: "Backsplash",
    breakdown: "backsplash",
    options: [
      { id: "subway", name: "White subway tile", image: spSubway.url, rate: 0 },
      { id: "zellige", name: "Sage handmade tile", image: spZellige.url, rate: 14000 },
      { id: "slab", name: "Stone slab", image: spSlab.url, rate: 36000, premium: true },
    ],
  },
  {
    id: "handle",
    label: "Handles and fittings",
    breakdown: "hardware",
    options: [
      { id: "steel", name: "Brushed steel bar", image: hdSteel.url, rate: 0 },
      { id: "black", name: "Matte black profile", image: hdBlack.url, rate: 9000 },
      { id: "brass", name: "Knurled brass bar", image: hdBrass.url, rate: 18000, premium: true },
    ],
  },
];

/** Illustrative base cost of each part for a typical L-shaped kitchen (about 18 running feet). */
export const BASE_RATES: Record<BreakdownKey, number | null> = {
  cabinets: 185000,
  countertop: 45000,
  backsplash: 18000,
  hardware: 22000,
  installation: 38000,
  other: 12000,
};

export const BREAKDOWN_LABELS: Record<BreakdownKey, string> = {
  cabinets: "Cabinets and storage",
  countertop: "Countertop",
  backsplash: "Backsplash",
  hardware: "Hardware and fittings",
  installation: "Installation and labour",
  other: "Other work and add-ons",
};

export const BREAKDOWN_ORDER: BreakdownKey[] = [
  "cabinets",
  "countertop",
  "backsplash",
  "hardware",
  "installation",
  "other",
];

export type StyleId = "modern" | "minimal" | "wood" | "contemporary";
export type KitchenStyle = { id: StyleId; name: string; image: string; materials: Materials };

export const STYLES: KitchenStyle[] = [
  {
    id: "modern",
    name: "Modern",
    image: modern.url,
    materials: { cabinet: "olive", counter: "quartz", splash: "subway", handle: "steel" },
  },
  {
    id: "minimal",
    name: "Minimal",
    image: minimal.url,
    materials: { cabinet: "white", counter: "quartz", splash: "subway", handle: "steel" },
  },
  {
    id: "wood",
    name: "Warm wood",
    image: wood.url,
    materials: { cabinet: "oak", counter: "marble", splash: "slab", handle: "brass" },
  },
  {
    id: "contemporary",
    name: "Contemporary",
    image: contemporary.url,
    materials: { cabinet: "oak", counter: "quartz", splash: "zellige", handle: "black" },
  },
];

export type LayoutId = "straight" | "l" | "parallel" | "u";
export const LAYOUTS: { id: LayoutId; name: string; factor: number }[] = [
  { id: "straight", name: "Straight", factor: 0.8 },
  { id: "l", name: "L-shaped", factor: 1 },
  { id: "parallel", name: "Parallel", factor: 1.1 },
  { id: "u", name: "U-shaped", factor: 1.25 },
];
/** Running feet of counter the base rates assume. */
export const BASE_RUNNING_FEET = 18;

export type PackageId = "essential" | "balanced" | "premium";
export type KitchenPackage = {
  id: PackageId;
  name: string;
  tagline: string;
  styleId: StyleId;
  materials: Materials;
  /** Add-ons bundled in the package, in rupees. */
  extras: number | null;
  highlights: string[];
  exclusions: string[];
};

export const PACKAGES: KitchenPackage[] = [
  {
    id: "essential",
    name: "Essential",
    tagline: "Practical and budget-conscious.",
    styleId: "minimal",
    materials: { cabinet: "white", counter: "granite", splash: "subway", handle: "steel" },
    extras: 0,
    highlights: [
      "Matte laminate cabinets",
      "Granite countertop",
      "Standard hinges and channels",
      "Installation included",
    ],
    exclusions: ["Appliances", "Electrical and plumbing changes"],
  },
  {
    id: "balanced",
    name: "Balanced",
    tagline: "A considered mix of durability, looks and cost.",
    styleId: "contemporary",
    materials: { cabinet: "oak", counter: "quartz", splash: "zellige", handle: "black" },
    extras: 24000,
    highlights: [
      "Oak veneer cabinets",
      "Quartz countertop",
      "Soft-close drawers and organisers",
      "Installation included",
    ],
    exclusions: ["Appliances", "Civil work beyond the kitchen walls"],
  },
  {
    id: "premium",
    name: "Premium",
    tagline: "Higher-end finishes and features.",
    styleId: "wood",
    materials: { cabinet: "oak", counter: "marble", splash: "slab", handle: "brass" },
    extras: 78000,
    highlights: [
      "Oak veneer with stone slab backsplash",
      "Veined sintered stone countertop",
      "Tall pantry unit and under-cabinet lighting",
      "Installation included",
    ],
    exclusions: ["Appliances", "Structural changes"],
  },
];

export type BudgetId = "low" | "mid" | "high";
export const BUDGETS: { id: BudgetId; name: string; recommends: PackageId }[] = [
  { id: "low", name: "Under ₹4L", recommends: "essential" },
  { id: "mid", name: "₹4L–₹6L", recommends: "balanced" },
  { id: "high", name: "₹6L+", recommends: "premium" },
];

export const STORAGE_NEEDS = ["More drawers", "Tall pantry unit", "Open shelves", "Corner storage"];

export type Milestone = { title: string; summary: string; detail: string; days: number };

/** Sample sequence. Order and durations are set per project. */
export const MILESTONES: Milestone[] = [
  {
    title: "Design and scope approved",
    summary: "You approve the reviewed proposal.",
    detail: "Your chosen design, materials and scope are locked in as the basis for the project.",
    days: 0,
  },
  {
    title: "Site measurements verified",
    summary: "A technician measures your kitchen.",
    detail: "Walls, plumbing and electrical points are measured so the design fits your actual space.",
    days: 4,
  },
  {
    title: "Final quote and agreement confirmed",
    summary: "Price is confirmed against verified measurements.",
    detail: "Any change from the indicative estimate is explained before you sign the agreement.",
    days: 3,
  },
  {
    title: "Materials and finishes finalised",
    summary: "Final sign-off on every finish.",
    detail: "You confirm cabinet finish, countertop, backsplash and fittings from physical samples.",
    days: 5,
  },
  {
    title: "Manufacturing or procurement",
    summary: "Cabinets are made and materials ordered.",
    detail: "Modular units are manufactured and stone, tiles and hardware are procured.",
    days: 21,
  },
  {
    title: "Site preparation",
    summary: "The old kitchen is cleared.",
    detail: "Existing units are removed and walls, plumbing and electrical points are made ready.",
    days: 3,
  },
  {
    title: "Installation",
    summary: "Your new kitchen is fitted.",
    detail: "Cabinets, countertop, backsplash and fittings are installed on site.",
    days: 7,
  },
  {
    title: "Quality inspection and snag fixes",
    summary: "Everything is checked and corrected.",
    detail: "A quality check is carried out with you and any snags are fixed.",
    days: 3,
  },
  {
    title: "Handover and warranty documentation",
    summary: "The kitchen is yours.",
    detail: "You receive the handover walkthrough and warranty documents.",
    days: 1,
  },
];

/** Sample proposal terms shown in the demo. Real terms come from Livspace at review. */
export const SAMPLE_TERMS = {
  services: [
    "Design consultation and final drawings",
    "Delivery of all materials to site",
    "Installation by a supervised crew",
    "Post-installation cleaning",
  ],
  exclusions: [
    "Appliances such as hob, chimney and refrigerator",
    "Electrical, plumbing and gas line changes",
    "Civil or structural work",
    "Permissions required by your housing society",
  ],
  warranty: [
    "Warranty cover and duration are stated in your signed agreement.",
    "Cover differs by item: modular units, hardware, stone and workmanship.",
  ],
  payments: [
    { label: "On booking", share: 10 },
    { label: "Before manufacturing", share: 50 },
    { label: "Before installation", share: 40 },
  ],
};
