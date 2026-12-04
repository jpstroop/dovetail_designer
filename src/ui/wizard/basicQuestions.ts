import { SPECIES } from "../../core/boards/species";
import { speciesColor } from "../../core/boards/species";
import { CONFIG } from "../../core/config";
import type { Board } from "../../core/design/design";
import type { Design } from "../../core/design/design";
import { DesignError } from "../../core/designError";
import type { Units } from "../../core/units/length";
import { formatSlope } from "../../core/units/slope";
import { parseSlope } from "../../core/units/slope";
import type { Option } from "./question";
import type { Question } from "./question";
import { choiceQuestion } from "./question";
import { lengthQuestion } from "./question";
import { numberQuestion } from "./question";

const COLOR = "color";
const HEX = /^#[0-9a-fA-F]{6}$/;

const WOODS: ReadonlyArray<Option> = [
  ...Object.entries(SPECIES).map(([value, wood]) => ({ value, label: wood.name, detail: "" })),
  { value: COLOR, label: "Color", detail: "a color of your own, such as #3b5b7a" },
];

type Role = "tail" | "pin";

const BOARDS = {
  tail: { key: "tailBoard", name: "Tail board", species: CONFIG.tailSpecies },
  pin: { key: "pinBoard", name: "Pin board", species: CONFIG.pinSpecies },
} as const;

function board(design: Design, role: Role): Board {
  return design[BOARDS[role].key];
}

function withBoard(design: Design, role: Role, next: Board): Design {
  return { ...design, [BOARDS[role].key]: next };
}

function speciesOf(design: Design, role: Role): string {
  return board(design, role).species ?? BOARDS[role].species;
}

function boardQuestions(role: Role): ReadonlyArray<Question> {
  const { name, species } = BOARDS[role];
  return [
    lengthQuestion({
      id: `${role}-thickness`,
      prompt: `${name} thickness`,
      offer: () => CONFIG.boardThickness,
      get: (design) => board(design, role).thickness,
      set: (design, thickness) => withBoard(design, role, { ...board(design, role), thickness }),
      optional: true,
    }),
    choiceQuestion({
      id: `${role}-wood`,
      prompt: `${name} wood`,
      options: WOODS,
      get: (design) => {
        const current = speciesOf(design, role);
        return HEX.test(current) ? COLOR : current;
      },
      set: (design, value) => {
        const chosen = value === COLOR ? speciesColor(speciesOf(design, role)) : value;
        const kept = chosen === species ? undefined : chosen;
        return withBoard(design, role, { ...board(design, role), species: kept });
      },
    }),
    {
      kind: "color",
      id: `${role}-color`,
      prompt: `${name} color`,
      applies: (design) => HEX.test(speciesOf(design, role)),
      initial: (design) => speciesOf(design, role),
      apply: (design, answer) => {
        const color = answer.trim();
        if (!HEX.test(color)) {
          throw new DesignError("enter a color as # and six hex digits, such as #3b5b7a");
        }
        return withBoard(design, role, { ...board(design, role), species: color.toLowerCase() });
      },
    },
  ];
}

const UNIT_OPTIONS: ReadonlyArray<Option<Units>> = [
  { value: "in", label: "Inches", detail: "6, 3⁄4, 1-1⁄2" },
  { value: "mm", label: "Millimeters", detail: "150, 19" },
];

/** The first questions: units, width, both boards and the slope. */
export const BASIC_QUESTIONS: ReadonlyArray<Question> = [
  choiceQuestion({
    id: "units",
    prompt: "Units",
    options: UNIT_OPTIONS,
    get: (design) => design.units,
    set: (design, units) => ({ ...design, units }),
  }),
  lengthQuestion({
    id: "width",
    prompt: "Joint width, across the boards",
    offer: (design) => design.width,
    get: () => undefined,
    set: (design, width) => ({ ...design, width }),
    optional: false,
  }),
  ...boardQuestions("tail"),
  ...boardQuestions("pin"),
  numberQuestion(
    {
      id: "slope",
      prompt: "Slope",
      hint: "Slope is written 1:N, one unit sideways for every N of depth; 1:6 to 1:8 is usual.",
      offer: () => CONFIG.slope,
      get: (design) => design.slope,
      set: (design, slope) => ({ ...design, slope }),
      optional: true,
    },
    { format: formatSlope, read: parseSlope },
  ),
];
