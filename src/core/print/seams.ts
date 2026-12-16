import { CONFIG } from "../config";
import { shortNumber } from "../drawing/shortNumber";
import type { Span } from "../geometry/point";
import type { CutGuide } from "./seamCost";
import type { SeamCost } from "./seamCost";
import { costAt } from "./seamCost";
import { pinsAndTails } from "./seamCost";
import { plus } from "./seamCost";
import { worse } from "./seamCost";

/** One place for a seam, with the cost of it and of the best seams before it. */
interface Choice {
  readonly seam: number;
  readonly back: number;
  readonly total: SeamCost;
  readonly before: Choice | undefined;
}

const { overlap: OVERLAP, seamClearance: CLEARANCE, seamStops: STOPS } = CONFIG.print;

const WITHIN = Array.from({ length: STOPS - 1 }, (_, index) => (index + 1) / STOPS);

/**
 * Each choice's best choice for the seam before it: one no farther back, so the page between is no
 * longer than a full one, and at most `most` less far back, so it isn't too short.
 */
function bestBefore(choices: ReadonlyArray<Choice>, most: number): ReadonlyArray<Choice> {
  const queue: Array<Choice> = [];
  return choices.map((choice) => {
    for (
      let last = queue.at(-1);
      last !== undefined && worse(last.total, choice.total);
      last = queue.at(-1)
    ) {
      queue.pop();
    }
    queue.push(choice);
    queue.splice(
      0,
      queue.findIndex(({ back }) => choice.back - back <= most),
    );
    const [earliest = choice] = queue;
    return earliest;
  });
}

function backsToTry(
  { joint, marked, views, texts }: CutGuide,
  pieces: ReadonlyArray<Span>,
  furthest: ReadonlyArray<number>,
  room: number,
): ReadonlyArray<number> {
  const wanted = [
    ...[joint, marked, ...views, ...texts].flatMap(([low, high]) => [
      low + OVERLAP / 2,
      low - CLEARANCE,
      high - OVERLAP / 2,
      high + CLEARANCE,
    ]),
    ...pieces.flatMap(([low, high]) => WITHIN.map((part) => low + part * (high - low))),
  ];
  const backs = furthest.flatMap((far) =>
    wanted.map((seam) => shortNumber(far - seam)).filter((back) => back > 0 && back < room),
  );
  return [...new Set([0, ...backs, room])].sort((a, b) => a - b);
}

function seamsTo(choice: Choice | undefined): ReadonlyArray<number> {
  return choice === undefined ? [] : [...seamsTo(choice.before), choice.seam];
}

/** The seams' furthest places, each on full pages, and how far back from there they can all go. */
interface Places {
  readonly furthest: ReadonlyArray<number>;
  readonly room: number;
  /** The longest a page is. */
  readonly page: number;
}

function bestSeams(
  guide: CutGuide,
  { furthest, room, page }: Places,
  price: (cost: SeamCost) => SeamCost,
): Choice {
  const pieces = pinsAndTails(guide.joint, guide.tails);
  const backs = backsToTry(guide, pieces, furthest, room);
  const choices = furthest.reduce<ReadonlyArray<Choice>>((earlier, far) => {
    const near = ([low, high]: Span): boolean => high > far - room - OVERLAP && low < far + OVERLAP;
    const nearby: CutGuide = {
      ...guide,
      tails: guide.tails.filter(near),
      views: guide.views.filter(near),
      texts: guide.texts.filter(near),
    };
    const nearPieces = pieces.filter(near);
    const before = bestBefore(earlier, page - 2 * OVERLAP);
    return backs.map((back, index): Choice => {
      const seam = far - back;
      const cost = price(costAt(nearby, nearPieces, seam, back));
      const best = before[index];
      return best === undefined
        ? { seam, back, total: cost, before: undefined }
        : { seam, back, total: plus(best.total, cost), before: best };
    });
  }, []);
  return choices.reduce((best, choice) => (worse(best.total, choice.total) ? choice : best));
}

/**
 * Where the pages meet along one axis: the middle of each overlap, for a drawing `length` long from
 * `start` on pages at most `page` long. There are as many pages as it takes when every page is
 * full, and the room left over moves the seams back to keep the joint whole on one page, with its
 * dimensions, whenever there is enough of it; then to cut between tails, through the middle of a
 * pin, or failing that of a tail; then to keep the other views and the text whole. A joint that
 * can't be whole may be cut more than once when that keeps the cuts between its tails. No two seams
 * are closer than the overlap, so a page only shares its edges with the pages beside it.
 */
export function placeSeams(
  start: number,
  length: number,
  page: number,
  guide: CutGuide,
): ReadonlyArray<number> {
  if (length <= page) {
    return [];
  }
  const step = page - OVERLAP;
  const count = Math.ceil((length - OVERLAP) / step) - 1;
  const room = (count + 1) * step + OVERLAP - length;
  const furthest = Array.from(
    { length: count },
    (_, index) => start + (index + 1) * step + OVERLAP / 2,
  );
  const places: Places = { furthest, room, page };
  const best = bestSeams(guide, places, (cost) => cost);
  return seamsTo(
    best.total.jointCut === 0
      ? best
      : bestSeams(guide, places, (cost) => ({ ...cost, jointCut: 0, markedCut: 0 })),
  );
}
