import type { JSX } from "react";
import { Modal } from "dtaw-common";
import { useDialogOpen } from "../dialog/useDialogOpen";

/**
 * A Help button that opens a dialog explaining the controls, the views, saved designs and the
 * files. Escape, the Close button or a press outside the panel closes it.
 */
export function Help(): JSX.Element {
  const [open, setOpen] = useDialogOpen(false);
  const close = (): void => {
    setOpen(false);
  };
  return (
    <>
      <button
        type="button"
        className="dtaw-button"
        onClick={() => {
          setOpen(true);
        }}
      >
        Help
      </button>
      <Modal
        className="help"
        title="Help"
        head={
          <button type="button" className="dtaw-button" onClick={close}>
            Close
          </button>
        }
        open={open}
        pressOutsideCloses
        onClose={close}
      >
        <DesigningHelp />
        <ViewsHelp />
        <DesignsHelp />
      </Modal>
    </>
  );
}

function DesigningHelp(): JSX.Element {
  return (
    <>
      <h3>Designing</h3>
      <ul>
        <li>
          New takes four steps: the joint, the size and boards, the layout, with a drawing of it as
          it stands, and a name, suggested from the joint. Every field starts with a suggestion, so
          you can go straight through and refine the design in the controls later.
        </li>
        <li>
          Every control applies as you change it. Type a length as 0.75, 3/4, 1-1/2 or 19mm, or drag
          its slider.
        </li>
        <li>
          A field marked Suggested follows the rest of the design. Set it to fix its value; Use
          suggested lets it follow again.
        </li>
        <li>
          Pin widths are measured at the baseline, where each pin is at its widest, so you can set
          them to match a chisel.
        </li>
        <li>
          End pins, at the top and bottom edges, can be Half, half as wide as the other pins; Full,
          as wide as them; or Custom, a width you give, starting from the width they had. Half-blind
          and mitered half-blind joints start at Full, other joints at Half.
        </li>
        <li>
          When a design doesn’t work, the problem shows beside the field at fault, or across the top
          of the 3D view when no one field is to blame. The views keep the last design that worked,
          dimmed.
        </li>
        <li>
          Pins and tails can stand proud only on a through or mitered joint. Changing to any other
          joint clears Proud and Chamfer.
        </li>
        <li>
          A mitered joint has a half pin or a half tail beside each miter. With Half-tail, the miter
          is cut from a wide end tail, square on its outer side, and there is no end pin. Tails
          counts only the full tails; each half tail takes half a tail’s share, and a custom layout
          gives each half tail a tail weight of its own.
        </li>
        <li>
          A mitered half-blind joint’s pins run through the tail board, square-ended like a through
          dovetail’s, so they show on the tail board. The tails’ ends and the pin board’s lap
          between the pins meet in a 45° miter along the corner, so nothing shows on the pin board.
          Top end and Bottom end each choose Butt, an end pin meeting the tail board square and
          sized by End pins; Half-pin miter, a miter across the end with an end pin beside it; or
          Half-tail miter, a miter with a half tail beside it. A mitered end takes its own width.
          Nothing stands proud, and both boards must be the same thickness, as for any joint with a
          miter.
        </li>
        <li>
          A secret mitered joint, also called a full-blind dovetail, shows on neither face: each
          board keeps a lap on its outside, the laps meet in a miter, and the dovetails sit between
          them. Lap sets both laps. Edge to first pin sets how far the plain miter runs at each edge
          before the first pin, measured at the baseline; unless you set it, it is half a tail. The
          layout is always even, the pin beside each edge is a full pin, and nothing stands proud.
        </li>
      </ul>
    </>
  );
}

function ViewsHelp(): JSX.Element {
  return (
    <>
      <h3>Views</h3>
      <ul>
        <li>
          Drag the 3D view to turn the corner, and scroll to zoom. Take apart separates it, and Hide
          pin board or Hide tail board shows the other board alone. Reset view turns the corner back
          to where it started.
        </li>
        <li>
          The layout is the tail board’s outside face as you mark it out. The tails are the wood
          that stays, and the dotted areas are the pin board. For a secret mitered joint, it is the
          tail board’s inside face, as you mark it after rebating the ends. Pins and tails are
          measured up from the bottom edge.
        </li>
        <li>
          Every joint but a through dovetail also shows the top and bottom ends of the corner, with
          edges hidden behind an end dashed. A mitered half-blind joint, or a mitered joint with a
          miter, shows the pin board’s end too, and a secret mitered joint shows both boards’
          rebated ends, drawn apart. Hatched faces are mitered.
        </li>
        <li>
          Above the layout, choose what it shows: nothing, the dimensions, each corner’s distance
          from the top edge, to mark from that edge too, or a diagonal ruler.
        </li>
        <li>
          The diagonal ruler shows what a ruler laid at a slant across the tail board reads at each
          tail’s center. Lay yours with 0 on the bottom edge and the length shown on the top edge,
          mark the centers, and square them across to the end. Then measure out from each center to
          the tail’s sides by the distances shown.
        </li>
        <li>A ~ before a size means it is rounded to the nearest 1⁄64″.</li>
        <li>
          A size followed by “typ.” is shared by every pin or tail of that width along the same line
          of dimensions.
        </li>
        <li>
          Zoom the layout with + and −, a pinch, Ctrl-scroll or a double-click, then drag to move
          around it. Fit shows the whole layout again.
        </li>
      </ul>
    </>
  );
}

function DesignsHelp(): JSX.Element {
  return (
    <>
      <h3>Your designs</h3>
      <ul>
        <li>
          Save saves your changes to the open design. A dot beside the name means there are changes
          not yet saved, and New, Open and Delete ask before losing them.
        </li>
        <li>Turn on Autosave to save changes as you work, with no need to press Save.</li>
        <li>
          Save as saves a copy of the design under a new name and opens it. The original keeps what
          it had when you last saved it.
        </li>
        <li>Click the design’s name, or use Rename, to rename it.</li>
        <li>
          Open lists your saved designs, to open, download or delete one. Delete in the header
          deletes the open design and goes back to the sample, untitled.
        </li>
        <li>
          Designs stay on this device and browser. In Open, use Back up to keep a copy of them all
          in one file or move them to another computer, Restore… to bring them back, and Open file…
          to open a design file.
        </li>
      </ul>
      <h3>Printing</h3>
      <ul>
        <li>
          Print prints the layout on one letter page, at full size when it fits and shrunk when it
          doesn’t. The heading on the page gives the scale as a ratio, such as 1:1.72.
        </li>
        <li>With None chosen above the layout, it prints without measurements.</li>
        <li>
          A wide drawing, such as one with the diagonal ruler, may be turned sideways on the page so
          that it prints larger.
        </li>
        <li>
          With the diagonal ruler, a small tail on a shrunk print may show one distance at its
          center instead of two. Measure it from the center mark to each side.
        </li>
      </ul>
    </>
  );
}
