import type { JSX } from "react";
import type { Board } from "../../core/design/design";
import type { Design } from "../../core/design/design";
import { problemAt } from "../problem";
import type { DesignFieldsProps } from "./fieldContext";
import { NumberField } from "./NumberField";
import { SpeciesField } from "./SpeciesField";
import { lengthScale } from "./scales";
import { SLIDERS } from "./sliders";

/** The tail board or the pin board. */
export type Role = "tail" | "pin";

const KEYS: Readonly<Record<Role, "tailBoard" | "pinBoard">> = {
  tail: "tailBoard",
  pin: "pinBoard",
};

const NAMES: Readonly<Record<Role, string>> = { tail: "Tail board", pin: "Pin board" };

function withBoard(design: Design, role: Role, board: Board): Design {
  return { ...design, [KEYS[role]]: board };
}

/**
 * One board's fields: its thickness, unless `thickness` is false, and its wood, with a color field
 * for a color of its own.
 */
export function BoardFields({
  role,
  design,
  suggestions,
  evaluation,
  onChange,
  thickness = true,
}: DesignFieldsProps & {
  readonly role: Role;
  readonly thickness?: boolean | undefined;
}): JSX.Element {
  const board = design[KEYS[role]];
  const name = NAMES[role];
  const set = (next: Board): void => {
    onChange(withBoard(design, role, next));
  };
  return (
    <>
      {thickness && (
        <NumberField
          id={`${role}-thickness`}
          label={`${name} thickness`}
          scale={lengthScale(design.units, SLIDERS.thickness)}
          value={board.thickness}
          optional={{
            suggestion: role === "tail" ? suggestions.tailThickness : suggestions.pinThickness,
            onReset: () => {
              set({ ...board, thickness: undefined });
            },
          }}
          onChange={(value) => {
            set({ ...board, thickness: value });
          }}
          problem={problemAt(evaluation, `${role}_board.thickness`)}
        />
      )}
      <SpeciesField
        id={`${role}-species`}
        label={`${name} wood`}
        value={board.species}
        suggestion={role === "tail" ? suggestions.tailSpecies : suggestions.pinSpecies}
        onChange={(value) => {
          set({ ...board, species: value });
        }}
      />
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
      id="board-thickness"
      label="Board thickness (both boards)"
      scale={lengthScale(design.units, SLIDERS.thickness)}
      value={design.tailBoard.thickness ?? design.pinBoard.thickness}
      optional={{
        suggestion: suggestions.tailThickness,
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
