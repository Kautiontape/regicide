/* The paper crown as a ring, seen from slightly above, so something can be inside it: `back` goes behind the
   card and `front` over it. 0,0 is the middle of the ring, where the card's edge crosses it.
   The marketing art (press/src/art.mjs) draws the same crown from here. */

const RADIUS = 53;
const SAG = 6; // How far the front of the ring dips below its sides.
const BASE = 5; // The ring's lower edge, at its sides.
const BAND = 13;
const POINT = 28;
const POINTS = 7;
const STEP = 360 / POINTS;

const BOX = { left: 60, top: 44, width: 120, height: 62 };
export const VIEW_BOX = `${-BOX.left} ${-BOX.top} ${BOX.width} ${BOX.height}`;

/** Worn tipped over the card's top right corner, clear of the rank and suit in the top left. The ring runs from
    the top edge to the right edge, so the corner really is inside it. For an element in a card sized by --cw. */
export const WORN = (() => {
	const size = 0.74; // The ring's width, in card widths.
	const turn = 24;
	const inside = 0.9 * size; // How much of the ring the card fills.
	const a = (turn * Math.PI) / 180;
	const x = 1 - (inside * Math.cos(a)) / 2;
	const y = (inside * Math.sin(a)) / 2;
	const width = (size * BOX.width) / (RADIUS * 2);
	const left = x - (width * BOX.left) / BOX.width;
	const top = y - (width * BOX.top) / BOX.width;
	return [
		'position: absolute',
		`width: ${(width * 100).toFixed(2)}%`,
		`left: ${(left * 100).toFixed(2)}%`,
		`top: calc(var(--cw) * ${top.toFixed(4)})`,
		`transform-origin: 50% ${((BOX.top / BOX.height) * 100).toFixed(2)}%`,
		`rotate: ${turn}deg`
	].join('; ');
})();

type Place = { x: number; y: number };

/** A spot on the ring: 0 degrees faces you, 180 is the far side. It flares slightly towards the top. */
function at(deg: number, height: number): Place {
	const a = (deg * Math.PI) / 180;
	const flare = 1 + 0.05 * (height / (BAND + POINT));
	return { x: RADIUS * flare * Math.sin(a), y: BASE + SAG * flare * Math.cos(a) - height };
}

/** Height of the paper's cut edge: a point every STEP degrees with a straight cut down to the band. */
function edge(deg: number): number {
	const off = Math.abs(((((deg + STEP / 2) % STEP) + STEP) % STEP) - STEP / 2);
	return BAND + 1 + (POINT - 1) * (1 - off / (STEP / 2));
}

const fmt = (p: Place) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;

/** The strip of ring between two angles, from one height to another. */
function strip(from: number, to: number, low: (deg: number) => number, high: (deg: number) => number): string {
	const stops = new Set([from, to]);
	for (let d = from; d < to; d += 3) stops.add(d);
	// The tips and valleys have to be exact or they come out blunt.
	for (let k = -POINTS * 2; k <= POINTS * 2; k++) {
		const d = (k * STEP) / 2;
		if (d > from && d < to) stops.add(d);
	}
	const angles = [...stops].sort((a, b) => a - b);
	const top = angles.map((d) => fmt(at(d, high(d))));
	const bottom = angles.reverse().map((d) => fmt(at(d, low(d))));
	return `M${top.join('L')}L${bottom.join('L')}Z`;
}

const tips = Array.from({ length: POINTS }, (_, i) => (i - (POINTS - 1) / 2) * STEP);
const facing = (deg: number) => Math.abs(Math.cos((deg * Math.PI) / 180));
const dot = (deg: number, height: number, r: number) => ({ ...at(deg, height), rx: r * (0.45 + 0.55 * facing(deg)), ry: r });

export const back = {
	/** The unpainted inside of the far half. It runs on down behind the card so no gap shows in the dips. */
	paper: strip(90, 270, (d) => -9 * facing(d), edge),
	dots: tips.filter((d) => Math.abs(d) > 90).map((d) => dot(d, BAND + POINT, 3.4))
};

export const front = {
	paper: strip(-90, 90, () => 0, edge),
	band: strip(-90, 90, () => 0, () => BAND),
	/** The half of each point that turns away from the light. */
	folds: tips.filter((d) => Math.abs(d) < 90).map((d) => strip(d, d + STEP / 2, () => BAND, edge)),
	/** Where the strip of paper was glued into a ring. */
	seam: `M${fmt(at(33, 0))}L${fmt(at(33, BAND))}`,
	dots: tips.filter((d) => Math.abs(d) < 90).flatMap((d) => [dot(d, BAND + POINT, 3.9), dot(d, BAND / 2, 3.1)])
};
