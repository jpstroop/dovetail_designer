import type { Design } from "../../core/design/design";
import type { Units } from "../../core/units/length";
import { lengthText } from "../../core/units/length";
import { parseLength } from "../../core/units/length";
import { roundedNearest } from "../../core/units/length";
import { DesignError } from "../../core/designError";

/** One answer a choice question offers. */
export interface Option<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly detail: string;
}

interface Asked {
  /** Names the question, so a typed answer can be offered again. */
  readonly id: string;
  readonly prompt: string;
  readonly hint?: string | undefined;
  /** Whether the answer is checked by fitting the joint, not only by checking the fields. */
  readonly fits?: boolean | undefined;
  /** Whether the question is asked, given the answers before it; always when left out. */
  readonly applies?: ((design: Design) => boolean) | undefined;
  /** The answer offered: the suggestion, worked out from the answers before it. */
  readonly initial: (design: Design) => string;
  /**
   * The design with this answer. An answer equal to an optional field's suggestion leaves the
   * field unset. Throws a {@link DesignError} for an answer it can't read.
   */
  readonly apply: (design: Design, answer: string) => Design;
}

/** A question picking one of several answers. */
export interface ChoiceQuestion extends Asked {
  readonly kind: "choice";
  readonly options: ReadonlyArray<Option>;
}

/** A question answered by typing, or by picking a color. */
export interface TypedQuestion extends Asked {
  readonly kind: "text" | "color";
}

/** A question of the new design wizard. */
export type Question = ChoiceQuestion | TypedQuestion;

/** The step showing the fitted layout, to use it or choose it again. */
export interface SummaryStep {
  readonly kind: "summary";
  readonly id: "summary";
}

/** A step of the new design wizard. */
export type Step = Question | SummaryStep;

/**
 * A length as the wizard offers it, in the form people type: rounded to 1⁄64″ or 0.1 mm and
 * written as `3/4`, `1-1/2` or `6` in inches, or `12.7` in millimeters.
 */
export function shown(millimeters: number, units: Units): string {
  return lengthText(roundedNearest(millimeters, units), units);
}

interface Field {
  /** Whether the field may be left unset, following its suggestion. */
  readonly optional: boolean;
}

/** An optional field, unset to follow its suggestion. */
export interface OptionalField extends Field {
  readonly optional: true;
  readonly set: (design: Design, value: number | undefined) => Design;
}

/** A required field. */
export interface RequiredField extends Field {
  readonly optional: false;
  readonly set: (design: Design, value: number) => Design;
}

/** How a question reads and writes a numeric field. */
export type NumericField = (OptionalField | RequiredField) & {
  readonly id: string;
  readonly prompt: string;
  readonly hint?: string | undefined;
  readonly fits?: boolean | undefined;
  readonly applies?: ((design: Design) => boolean) | undefined;
  /** The value offered when the field is unset. */
  readonly offer: (design: Design) => number;
  readonly get: (design: Design) => number | undefined;
};

/** How a number question shows and reads its answer. */
export interface NumberFormat {
  readonly format: (value: number, design: Design) => string;
  /** Reads the typed answer; throws a {@link DesignError} for one it can't read. */
  readonly read: (text: string, design: Design) => number;
}

/**
 * A question asking for a number, such as a length, a slope or a count. Accepting the offer
 * leaves an optional field unset and keeps a required field's exact offer.
 */
export function numberQuestion(field: NumericField, number: NumberFormat): TypedQuestion {
  const start = (design: Design): number => field.get(design) ?? field.offer(design);
  const initial = (design: Design): string => number.format(start(design), design);
  return {
    kind: "text",
    id: field.id,
    prompt: field.prompt,
    hint: field.hint,
    fits: field.fits,
    applies: field.applies,
    initial,
    apply: (design, answer) => {
      const accepted = answer.trim() === initial(design);
      if (field.optional)
        return field.set(design, accepted ? undefined : number.read(answer, design));
      return field.set(design, accepted ? start(design) : number.read(answer, design));
    },
  };
}

/** A question asking for a length in the design's units, offered as {@link shown}. */
export function lengthQuestion(field: NumericField): TypedQuestion {
  return numberQuestion(field, {
    format: (value, design) => shown(value, design.units),
    read: (text, design) => parseLength(text, design.units),
  });
}

/** How a choice question reads and writes its field. */
export interface ChoiceField<T extends string> {
  readonly id: string;
  readonly prompt: string;
  readonly applies?: ((design: Design) => boolean) | undefined;
  readonly options: ReadonlyArray<Option<T>>;
  readonly get: (design: Design) => T;
  readonly set: (design: Design, value: T) => Design;
}

/** A question picking one of its options; any other answer is refused. */
export function choiceQuestion<T extends string>(field: ChoiceField<T>): ChoiceQuestion {
  return {
    kind: "choice",
    id: field.id,
    prompt: field.prompt,
    applies: field.applies,
    options: field.options,
    initial: field.get,
    apply: (design, answer) => {
      const chosen = field.options.find((option) => option.value === answer);
      if (chosen === undefined) {
        const names = field.options.map((option) => option.value).join(", ");
        throw new DesignError(`choose one of ${names}`);
      }
      return field.set(design, chosen.value);
    },
  };
}
