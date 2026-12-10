/** A value with every number in it rounded to nine decimals, for comparing computed lengths. */
export function rounded(value: unknown): unknown {
  if (typeof value === "number") {
    return Math.round(value * 1e9) / 1e9;
  }
  if (Array.isArray(value)) {
    return value.map(rounded);
  }
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, rounded(item)]));
  }
  return value;
}
