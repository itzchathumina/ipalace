export function formatLKR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs. ${safe.toLocaleString("en-LK")}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export const PAYMENT_METHODS = {
  store_pickup: {
    id: "store_pickup",
    label: "Store Pickup (Pay at Store)",
    shortLabel: "Store Pickup",
    description: "Reserve online and collect in person at iPalace Flagship Store. Inspect your sealed unit before paying.",
  },
  cod: {
    id: "cod",
    label: "Cash on Delivery (COD)",
    shortLabel: "Cash on Delivery",
    description: "Islandwide courier delivery to your doorstep. Pay in cash when your order arrives.",
  },
  bank_transfer: {
    id: "bank_transfer",
    label: "Direct Bank Transfer",
    shortLabel: "Bank Transfer",
    description: "Transfer to our Commercial / Sampath / HNB bank account and upload your slip for priority dispatch.",
  },
} as const;

export const ORDER_STATUS_META: Record<
  string,
  { label: string; color: string; step: number }
> = {
  pending: { label: "Order Placed", color: "bg-amber-500/15 text-amber-400 border-amber-500/30", step: 1 },
  confirmed: { label: "Confirmed", color: "bg-sky-500/15 text-sky-400 border-sky-500/30", step: 2 },
  packed: { label: "Packed & Sealed", color: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30", step: 3 },
  ready_for_pickup: { label: "Ready for Pickup", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30", step: 4 },
  out_for_delivery: { label: "Out for Delivery", color: "bg-violet-500/15 text-violet-400 border-violet-500/30", step: 4 },
  completed: { label: "Completed", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40", step: 5 },
  cancelled: { label: "Cancelled", color: "bg-rose-500/15 text-rose-400 border-rose-500/30", step: 0 },
};

export const PAYMENT_STATUS_META: Record<
  string,
  { label: string; color: string }
> = {
  pending: { label: "Pending", color: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
  awaiting_verification: { label: "Slip Under Review", color: "bg-blue-500/15 text-blue-400 border-blue-500/30" },
  paid: { label: "Paid & Verified", color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" },
  rejected: { label: "Slip Rejected", color: "bg-rose-500/15 text-rose-400 border-rose-500/30" },
  pay_at_store: { label: "Pay at Store", color: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30" },
  pay_on_delivery: { label: "Pay on Delivery", color: "bg-purple-500/15 text-purple-400 border-purple-500/30" },
};

export const SL_DISTRICTS = [
  "Colombo",
  "Gampaha",
  "Kalutara",
  "Kandy",
  "Galle",
  "Matara",
  "Kurunegala",
  "Negombo",
  "Ratnapura",
  "Kegalle",
  "Anuradhapura",
  "Polonnaruwa",
  "Badulla",
  "Matale",
  "Hambantota",
  "Jaffna",
  "Batticaloa",
  "Trincomalee",
  "Ampara",
  "Puttalam",
  "Nuwara Eliya",
  "Monaragala",
  "Vavuniya",
  "Kilinochchi",
  "Mannar",
  "Mullaitivu",
];
