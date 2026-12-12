import type { Board } from "../design/design";
import type { BoardRole } from "../design/design";
import type { Design } from "../design/design";
import type { Suggestions } from "../design/suggestions";
import { hasMiter } from "../joint/joint";
import { nothingProud } from "../joint/joint";
import type { Units } from "../units/length";
import { UNITS } from "../units/length";
import type { ChoiceQuestion } from "./question";
import type { NumberQuestion } from "./question";
import type { Question } from "./question";
import type { WoodQuestion } from "./question";

const UNIT_LABELS: Readonly<Record<Units, string>> = { in: "Inches", mm: "Millimeters" };

const KEYS: Readonly<Record<BoardRole, "tailBoard" | "pinBoard">> = {
  tail: "tailBoard",
  pin: "pinBoard",
};

const NAMES: Readonly<Record<BoardRole, string>> = { tail: "Tail board", pin: "Pin board" };

function withBoard(design: Design, role: BoardRole, board: Board): Design {
  return { ...design, [KEYS[role]]: board };
}

/** Inches or millimeters, for reading and showing lengths. */
export function unitsQuestion(design: Design): ChoiceQuestion<Units> {
  return {
    kind: "choice",
    label: "Units",
    chosen: design.units,
    choices: UNITS.map((units) => ({
      value: units,
      label: UNIT_LABELS[units],
      detail: undefined,
      choose: () => ({ ...design, units }),
    })),
  };
}

/** The joint's width, across the boards. */
export function widthQuestion(design: Design): NumberQuestion {
  return {
    kind: "number",
    label: "Width",
    quantity: "width",
    value: design.width,
    suggested: undefined,
    fields: ["width"],
    answer: (width) => ({ ...design, width }),
  };
}

/** The dovetails' slope, starting from its suggestion. */
export function slopeQuestion(design: Design, suggestions: Suggestions): NumberQuestion {
  return {
    kind: "number",
    label: "Slope",
    quantity: "slope",
    value: design.slope ?? suggestions.slope,
    suggested: undefined,
    fields: ["slope"],
    answer: (slope) => ({ ...design, slope }),
  };
}

/**
 * When the chamfer is asked: `needsProud` only while anything stands proud, a proud of 0 dropping
 * the chamfer; `keptWhileSet` also while the chamfer is set, whatever the proud.
 */
export type ChamferRule = "needsProud" | "keptWhileSet";

/**
 * How far the pins and tails stand proud, and the chamfer around their ends as its
 * {@link ChamferRule} asks it; nothing for a joint where nothing stands proud.
 */
export function proudQuestions(
  design: Design,
  suggestions: Suggestions,
  rule: ChamferRule,
): ReadonlyArray<NumberQuestion> {
  if (nothingProud(design.joint)) {
    return [];
  }
  const proud = design.proud ?? suggestions.proud;
  const needsProud = rule === "needsProud";
  const proudQuestion: NumberQuestion = {
    kind: "number",
    label: "Proud",
    quantity: "proud",
    value: proud,
    suggested: undefined,
    fields: ["proud"],
    answer: (value) => {
      const dropped = needsProud && value === 0;
      return { ...design, proud: value, ...(dropped ? { chamfer: undefined } : {}) };
    },
  };
  const chamfered = !needsProud && design.chamfer !== undefined;
  if (!(proud > 0 || chamfered)) {
    return [proudQuestion];
  }
  const chamferQuestion: NumberQuestion = {
    kind: "number",
    label: "Chamfer",
    quantity: "chamfer",
    value: design.chamfer,
    suggested: { suggestion: suggestions.chamfer, reset: { ...design, chamfer: undefined } },
    fields: ["chamfer"],
    answer: (chamfer) => ({ ...design, chamfer }),
  };
  return [proudQuestion, chamferQuestion];
}

/** One board's thickness, following its suggestion until it is given. */
export function thicknessQuestion(
  design: Design,
  suggestions: Suggestions,
  role: BoardRole,
): NumberQuestion {
  const board = design[KEYS[role]];
  return {
    kind: "number",
    label: `${NAMES[role]} thickness`,
    quantity: "thickness",
    value: board.thickness,
    suggested: {
      suggestion: suggestions.thickness[role],
      reset: withBoard(design, role, { ...board, thickness: undefined }),
    },
    fields: [`${role}_board.thickness`],
    answer: (thickness) => withBoard(design, role, { ...board, thickness }),
  };
}

/** One thickness for both boards, as a joint with a miter needs. */
export function sharedThicknessQuestion(design: Design, suggestions: Suggestions): NumberQuestion {
  const both = (thickness: number | undefined): Design => ({
    ...design,
    tailBoard: { ...design.tailBoard, thickness },
    pinBoard: { ...design.pinBoard, thickness },
  });
  return {
    kind: "number",
    label: "Board thickness (both boards)",
    quantity: "thickness",
    value: design.tailBoard.thickness ?? design.pinBoard.thickness,
    suggested: { suggestion: suggestions.thickness.tail, reset: both(undefined) },
    fields: ["tail_board.thickness", "pin_board.thickness"],
    answer: both,
  };
}

/** One board's wood; choosing the suggested wood leaves it following the suggestion. */
export function woodQuestion(
  design: Design,
  suggestions: Suggestions,
  role: BoardRole,
): WoodQuestion {
  const board = design[KEYS[role]];
  const suggestion = suggestions.species[role];
  return {
    kind: "wood",
    label: `${NAMES[role]} wood`,
    value: board.species,
    suggestion,
    answer: (wood) =>
      withBoard(design, role, { ...board, species: wood === suggestion ? undefined : wood }),
  };
}

/**
 * The boards' questions: each board's thickness and wood, or for a joint with a miter, one
 * thickness for both boards and then each board's wood.
 */
export function boardQuestions(
  design: Design,
  suggestions: Suggestions,
): ReadonlyArray<NumberQuestion | WoodQuestion> {
  if (hasMiter(design.joint)) {
    return [
      sharedThicknessQuestion(design, suggestions),
      woodQuestion(design, suggestions, "tail"),
      woodQuestion(design, suggestions, "pin"),
    ];
  }
  return [
    thicknessQuestion(design, suggestions, "tail"),
    woodQuestion(design, suggestions, "tail"),
    thicknessQuestion(design, suggestions, "pin"),
    woodQuestion(design, suggestions, "pin"),
  ];
}

/** The size and boards questions, in order: units, width, the boards and the slope. */
export function sizeQuestions(design: Design, suggestions: Suggestions): ReadonlyArray<Question> {
  return [
    unitsQuestion(design),
    widthQuestion(design),
    ...boardQuestions(design, suggestions),
    slopeQuestion(design, suggestions),
  ];
}
