/**
 * Rounds to the nearest whole number, halves to the even one, so 2.5 becomes 2 and 3.5 becomes 4.
 */
export function roundHalfEven(value: number): number {
  const down = Math.floor(value);
  const rest = value - down;
  if (rest > 0.5) {
    return down + 1;
  }
  if (rest < 0.5) {
    return down;
  }
  return down % 2 === 0 ? down : down + 1;
}
