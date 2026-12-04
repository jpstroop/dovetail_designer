/** A JSON value whose shape isn't known in advance. */
export type JSONValue = string | number | boolean | null | JSONObject | JSONArray;

/** A JSON object with string keys. */
export interface JSONObject {
  readonly [key: string]: JSONValue;
}

/** A JSON array. */
export type JSONArray = ReadonlyArray<JSONValue>;
