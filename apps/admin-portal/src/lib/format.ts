const INR = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/** ₹ amount in Indian digit grouping, e.g. 184650 -> "₹1,84,650". */
export function formatInr(amount: number): string {
  return INR.format(Number.isFinite(amount) ? amount : 0);
}

const COUNT = new Intl.NumberFormat("en-IN");

/** Count with Indian grouping, or an em dash when unknown. */
export function formatCount(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : COUNT.format(value);
}
