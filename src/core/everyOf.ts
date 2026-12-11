/**
 * A list of every member of the union `T`, checked when compiled: `everyOf<T>()([...])` fails to
 * compile, naming what is missing, when the list leaves a member out.
 */
export function everyOf<T>(): <const L extends ReadonlyArray<T>>(
  list: L &
    ([Exclude<T, L[number]>] extends [never]
      ? unknown
      : { readonly missing: Exclude<T, L[number]> }),
) => L {
  return (list) => list;
}
