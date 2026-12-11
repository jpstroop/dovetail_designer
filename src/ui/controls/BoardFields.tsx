import type { JSX } from "react";
import type { Board } from "../../core/design/design";
import type { BoardRole } from "../../core/design/design";
import type { Design } from "../../core/design/design";
import { problemAt } from "../problem";
import type { DesignFieldsProps } from "./designFieldsProps";
import { NumberField } from "./NumberField";
import { SpeciesField } from "./SpeciesField";
import { lengthScale } from "./scales";
import { SLIDERS } from "./sliders";

const KEYS: Readonly<Record<BoardRole, "tailBoard" | "pinBoard">> = {
  tail: "tailBoard",
  pin: "pinBoard",
};

const NAMES: Readonly<Record<BoardRole, string>> = { tail: "Tail board", pin: "Pin board" };

function withBoard(design: Design, role: BoardRole, board: Board): Design {
  return { ...design, [KEYS[role]]: board };
}

/** One board's wood, with a color field for a color of its own. */
export function BoardWoodField({
  role,
  design,
  suggestions,
  onChange,
}: Pick<DesignFieldsProps, "design" | "suggestions" | "onChange"> & {
  readonly role: BoardRole;
}): JSX.Element {
  const board = design[KEYS[role]];
  return (
    <SpeciesField
      label={`${NAMES[role]} wood`}
      value={board.species}
      suggestion={suggestions.species[role]}
      onChange={(species) => {
        onChange(withBoard(design, role, { ...board, species }));
      }}
    />
  );
}

/** One board's fields: its thickness and its wood. */
export function BoardFields({
  role,
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps & { readonly role: BoardRole }): JSX.Element {
  const board = design[KEYS[role]];
  const set = (next: Board): void => {
    onChange(withBoard(design, role, next));
  };
  return (
    <>
      <NumberField
        label={`${NAMES[role]} thickness`}
        scale={lengthScale(design.units, SLIDERS.thickness)}
        value={board.thickness}
        optional={{
          suggestion: suggestions.thickness[role],
          onReset: () => {
            set({ ...board, thickness: undefined });
          },
        }}
        onChange={(value) => {
          set({ ...board, thickness: value });
        }}
        problem={problemAt(evaluation, `${role}_board.thickness`)}
      />
      <BoardWoodField role={role} design={design} suggestions={suggestions} onChange={onChange} />
    </>
  );
}

/** One thickness for both boards, as a joint with a miter needs. */
export function SharedThicknessField({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  const both = (thickness: number | undefined): Design => ({
    ...design,
    tailBoard: { ...design.tailBoard, thickness },
    pinBoard: { ...design.pinBoard, thickness },
  });
  return (
    <NumberField
      label="Board thickness (both boards)"
      scale={lengthScale(design.units, SLIDERS.thickness)}
      value={design.tailBoard.thickness ?? design.pinBoard.thickness}
      optional={{
        suggestion: suggestions.thickness.tail,
        onReset: () => {
          onChange(both(undefined));
        },
      }}
      onChange={(value) => {
        onChange(both(value));
      }}
      problem={
        problemAt(evaluation, "tail_board.thickness") ??
        problemAt(evaluation, "pin_board.thickness")
      }
    />
  );
}
