/** A saved design as a list shows it, without its document. */
export interface DesignSummary {
  readonly id: string;
  readonly name: string;
  /** When the design last changed, as an ISO 8601 time. */
  readonly updated: string;
}

/** A design to save: a new one without an id, or a change to the saved design with that id. */
export interface DesignEntry {
  readonly id?: string | undefined;
  readonly name: string;
  /** The design document's text. */
  readonly text: string;
  /** When the design last changed, as an ISO 8601 time; now when left out. */
  readonly updated?: string | undefined;
}

/**
 * Where designs are saved, as design documents' text: reading, parsing and checking them is left
 * to the caller. Every method rejects with a {@link StoreError} when the store can't do it.
 */
export interface DesignStore {
  /** Every saved design, the most recently changed first. */
  readonly list: () => Promise<ReadonlyArray<DesignSummary>>;
  /** The document text of the saved design with this id. */
  readonly load: (id: string) => Promise<string>;
  /** Saves a design, giving a new one an id, and returns how it is now listed. */
  readonly save: (entry: DesignEntry) => Promise<DesignSummary>;
  /** Renames the saved design with this id, leaving when it last changed as it was. */
  readonly rename: (id: string, name: string) => Promise<void>;
  /** Deletes the saved design with this id. */
  readonly remove: (id: string) => Promise<void>;
}

/** A store that couldn't do what was asked, with a message for the user. */
export class StoreError extends Error {
  override readonly name = "StoreError";
}
