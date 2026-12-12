import { DesignError } from "../design/designError";

/** A named wood: what it is called on screen and the color it is drawn in. */
export interface Wood {
  readonly name: string;
  readonly color: string;
}

/** Each named wood, by the key a design document gives it. */
export const SPECIES = {
  ash: { name: "Ash", color: "#d9c7a0" },
  beech: { name: "Beech", color: "#e0b88a" },
  cherry: { name: "Cherry", color: "#a5533a" },
  mahogany: { name: "Mahogany/Sapele", color: "#7c3a26" },
  maple: { name: "Maple", color: "#ead7b0" },
  oak: { name: "Oak", color: "#c19a62" },
  padauk: { name: "Padauk", color: "#b8432a" },
  pine: { name: "Pine", color: "#e8cf96" },
  walnut: { name: "Walnut", color: "#5a3b26" },
} as const satisfies Readonly<Record<string, Wood>>;

/** The key of a named wood, as a design document gives it. */
export type SpeciesKey = keyof typeof SPECIES;

/** The keys of the named woods, in order. */
export const SPECIES_KEYS: ReadonlyArray<SpeciesKey> = Object.keys(SPECIES).filter(isSpeciesKey);

/** Whether a key, already in lowercase, names one of the woods. */
export function isSpeciesKey(key: string): key is SpeciesKey {
  return Object.hasOwn(SPECIES, key);
}

function woodOf(species: string): Wood | undefined {
  const key = species.toLowerCase();
  return isSpeciesKey(key) ? SPECIES[key] : undefined;
}

/** A species as it is shown: a named wood's name, such as `Maple`, or the color as given. */
export function speciesName(species: string): string {
  return woodOf(species)?.name ?? species;
}

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Whether a species is a named wood, in any case, or a `#rrggbb` color. */
export function isSpecies(name: string): boolean {
  return HEX.test(name) || woodOf(name) !== undefined;
}

/** Why a species can't be read, listing the choices. */
export function unknownSpecies(name: string): string {
  const known = Object.keys(SPECIES).join(", ");
  return `unknown species ${JSON.stringify(name)}; use one of ${known} or a #rrggbb color`;
}

/**
 * The `#rrggbb` color a species is drawn in. A species is a named wood, in any case, or a
 * `#rrggbb` color. Throws a {@link DesignError} for anything else.
 */
export function speciesColor(name: string): string {
  if (HEX.test(name)) {
    return name.toLowerCase();
  }
  const color = woodOf(name)?.color;
  if (color === undefined) {
    throw new DesignError(unknownSpecies(name));
  }
  return color;
}
