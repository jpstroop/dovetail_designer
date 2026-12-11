type Repeated<L extends ReadonlyArray<unknown>> = L extends readonly [infer H, ...infer R]
  ? [H] extends [R[number]]
    ? H
    : Repeated<R>
  : never;

type Problems<T, L extends ReadonlyArray<T>> = ([Exclude<T, L[number]>] extends [never]
  ? unknown
  : { readonly missing: Exclude<T, L[number]> }) &
  ([Repeated<L>] extends [never] ? unknown : { readonly repeated: Repeated<L> });

/**
 * A list of every member of the union `T`, each once, checked when compiled:
 * `everyOf<T>()([...])` fails to compile, naming the member, when the list leaves one out or
 * gives one twice.
 */
export function everyOf<T>(): <const L extends ReadonlyArray<T>>(list: L & Problems<T, L>) => L {
  return (list) => list;
}
