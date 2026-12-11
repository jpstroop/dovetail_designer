/** A count with its noun, made plural unless the count is one: "1 tail", "5 tails". */
export function plural(count: number, noun: string): string {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}
