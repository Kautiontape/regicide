#!/usr/bin/env node
// Draws the store art from the game's own crown, wordmark, cards and box, with headless Chromium.
//   node press/src/art.mjs            everything
//   node press/src/art.mjs cover      only names containing "cover"
// Needs `chromium` on the PATH (or CHROMIUM=/path) and Noto Sans, which the card faces are set in.
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { back, front, VIEW_BOX, WORN } from '../../src/lib/ui/paper-crown.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const ui = (name) => readFileSync(join(root, 'src/lib/ui', name), 'utf8');

/* ---------- pieces lifted from the game ---------- */

const [paperPath, crownsPath] = [...ui('Wordmark.svelte').matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
const stacked = (w, fill = '#1f2937') =>
	`<svg style="display:block;width:${w}px" viewBox="0 -76 494 170" fill="${fill}"><path transform="translate(62 0)" d="${paperPath}"/><path transform="translate(0 92)" d="${crownsPath}"/></svg>`;
const oneLine = (w, fill = '#1f2937') =>
	`<svg style="display:block;width:${w}px" viewBox="0 -76 900 79" fill="${fill}"><path d="${paperPath}"/><path transform="translate(404 0)" d="${crownsPath}"/></svg>`;

// The two halves of the worn crown, with the game's gradients.
const crownSvg = ui('PaperCrown.svelte');
const grad = (name) => crownSvg.match(new RegExp(`<linearGradient id="\\{id\\}-${name}"[\\s\\S]*?</linearGradient>`))[0].replace('{id}-', '').replace(/<stop ([^>]*?)\s*\/>/g, '<stop $1></stop>');
const dots = (list, fill) => list.map((d) => `<ellipse cx="${d.x}" cy="${d.y}" rx="${d.rx}" ry="${d.ry}" fill="${fill}"/>`).join('');
const half = (body) => `<svg style="display:block;width:100%;overflow:visible" viewBox="${VIEW_BOX}">${body}</svg>`;
const crownBack = half(`${grad('in')}<path d="${back.paper}" fill="url(#in)"/>${dots(back.dots, '#a11722')}`);
const crownFront = half(
	`${grad('gold')}${grad('band')}<path d="${front.paper}" fill="url(#gold)"/>${front.folds.map((d) => `<path d="${d}" fill="#8a4b04" opacity=".13"/>`).join('')}<path d="${front.band}" fill="url(#band)"/><path d="${front.seam}" stroke="#8a4b04" stroke-width=".7" opacity=".6"/>${dots(front.dots, '#d3202c')}`
);
// The flat crown, for anything printed.
const printed = (w, style = '') => ui('Crown.svelte').match(/<svg[\s\S]*<\/svg>/)[0].replace(/class="[^"]*"/, `style="display:block;overflow:visible;width:${w}px;${style}"`);

/* ---------- cards ---------- */

const GLYPH = { h: '♥', d: '♦', c: '♣', s: '♠' };
const NAME = { J: 'Jack', Q: 'Queen', K: 'King' };
const tone = (suit) => ('hd'.includes(suit) ? 'red' : '');
const at = (x, y, turn = 0, more = '') => `left:${x}px;top:${y}px;rotate:${turn}deg;${more}`;

function card(rank, suit, w, place, { crown = false, name = true } = {}) {
	const corner = `${rank}<br>${GLYPH[suit]}`;
	const label = NAME[rank] && name ? `<b>${NAME[rank]}</b>` : '';
	const kind = NAME[rank] ? 'royal' : 'number';
	return `<div class="card ${kind} ${tone(suit)} " style="--cw:${w}px;${place}">
		${crown ? `<div style="${WORN}">${crownBack}</div>` : ''}
		<div class="face"><span class="corner">${corner}</span><span class="mid"><i>${GLYPH[suit]}</i>${label}</span><span class="corner flip">${corner}</span></div>
		${crown ? `<div class="over" style="${WORN}">${crownFront}</div>` : ''}</div>`;
}
const royal = (rank, suit, w, place, more) => card(rank, suit, w, place, { crown: true, ...more });
const cardBack = (w, place) => `<div class="card" style="--cw:${w}px;${place}"><div class="face backing"></div></div>`;
const jester = (w, place) =>
	`<div class="card" style="--cw:${w}px;${place}"><div class="face jester">${ui('JesterIcon.svelte').match(/<svg[\s\S]*<\/svg>/)[0].replace(/<svg[\s\S]*?>\s*(?=<!--|<path)/, '<svg viewBox="0 0 24 24" fill="#fde68a" width="56%">')}</div></div>`;

/* ---------- the tuck box (TuckBox.svelte, plus cards inside and a lying-down pose) ---------- */

const CHECK = 'repeating-conic-gradient(#8f1d2c 0 25%,#b3283a 0 50%) 50%/var(--k) var(--k)';
const print = (margin, k) => `<div class="fill" style="background:#fdfaf2"></div><div class="fill" style="--k:${k}px;inset:${margin}px;background:${CHECK}"></div>`;

function standingBox({ w, h, d, x, y, title, inside }) {
	const pose = `<div class="fill" style="perspective:1500px;filter:drop-shadow(0 8px 14px rgb(0 0 0/.4))"><div class="solid" style="transform:rotateX(-13deg) rotateY(-24deg)">`;
	const r = w * 0.14;
	const dust = [[0, -90], [w, 90]].map(
		([px, turn]) => `<div style="width:${d}px;height:${d * 0.8}px;left:${px - d / 2}px;top:${-d * 0.8}px;transform-origin:50% 100%;transform:rotateY(${turn}deg) rotateX(-52deg);background:linear-gradient(0deg,#b9ad90,#d9cfb8 25%,#efe7d4);clip-path:polygon(0 100%,8% 12%,18% 0,82% 0,92% 12%,100% 100%)"></div>`
	);
	return `<div class="abs" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">
		${pose}<div style="inset:0;transform:translateZ(${-d / 2}px);background:linear-gradient(#6d5c40,#2e2415 30%)"></div>
		<div style="width:${w}px;height:${d * 1.4}px;top:${-d * 1.4}px;transform-origin:50% 100%;transform:translateZ(${-d / 2}px) rotateX(12deg);border-radius:${d * 0.42}px ${d * 0.42}px 0 0;background:linear-gradient(0deg,#b9ad90,#d9cfb8 14%,#e9e0cb 66%,#c4b899 68%,#efe7d4 71%)"></div>${dust.join('')}</div></div>
		<div class="fill">${inside}</div>
		${pose}<div style="width:${d}px;height:${h}px;left:${w - d / 2}px;transform:rotateY(90deg)">${print(9, 15)}<div class="fill" style="background:rgb(20 5 0/.32)"></div></div>
		<div style="inset:0;transform:translateZ(${d / 2}px);-webkit-mask:radial-gradient(circle ${r}px at 50% 0,transparent ${r - 1}px,#000 ${r}px)">${print(w * 0.045, w * 0.048)}
		<div class="label" style="left:${w * 0.08}px;right:${w * 0.08}px;top:${w * 0.19}px;padding:${w * 0.075}px 0">${stacked(title)}</div>
		<div class="fill" style="background:linear-gradient(100deg,rgb(255 255 255/.16),transparent 40%,rgb(30 5 0/.16))"></div></div></div></div></div>`;
}

// Lying on its long edge, open at the right-hand end.
function lyingBox(x, y, scale = 1) {
	return `<div class="abs" style="left:${x}px;top:${y}px;width:590px;height:104px;transform:scale(${scale});transform-origin:0 0">
		<div class="abs" style="left:4px;top:78px;width:640px;height:40px;border-radius:40px;background:rgb(0 0 0/.5);filter:blur(12px);rotate:2deg"></div>
		<div class="fill" style="perspective:1700px;perspective-origin:50% -60%"><div class="solid" style="transform:rotateX(-13deg) rotateY(-8deg)">
		<div style="width:150px;height:300px;left:588px;top:-46px;transform:translateZ(-150px) rotateX(90deg);background:linear-gradient(90deg,#8f8468,#d9cfb8 12%,#e9e0cb 62%,#c0b395 63.5%,#efe7d4 66%);border-radius:0 46px 46px 0"></div>
		<div style="width:590px;height:300px;top:-150px;transform:translateZ(-150px) rotateX(90deg)">${print(13, 14)}<div class="abs" style="left:215px;top:50px;width:160px;height:200px;border-radius:50%;background:#fbf6ea;box-shadow:inset 0 0 0 5px #fbf6ea,inset 0 0 0 8px #b3283a">${printed(92, 'margin:62px 34px')}</div></div>
		<div style="width:590px;height:104px;background:#fbf6ea"><div class="abs" style="inset:8px;border:2.5px solid #b3283a"></div><div class="abs" style="left:32px;top:29px">${oneLine(526)}</div></div></div></div></div>`;
}

// The King at the back and tallest, with the other two in front of it, so every rank and every crown shows.
function fan(w) {
	const side = w * 0.52;
	const king = w * 0.56;
	const mid = w / 2 - 8;
	const pivot = 'transform-origin:50% 100%;';
	return (
		royal('K', 'h', king, at(mid - king / 2 - 6, -224, -2, pivot), { name: false }) +
		royal('Q', 's', side, at(mid - side / 2 - 36, -100, -14, pivot), { name: false }) +
		royal('J', 'd', side, at(mid - side / 2 + 38, -100, 14, pivot), { name: false })
	);
}
const openBox = (x, y, s = 1) =>
	`<div class="abs" style="left:${x}px;top:${y}px;transform:scale(${s});transform-origin:0 0">${standingBox({ w: 318, h: 450, d: 84, x: 0, y: 0, title: 234, inside: fan(318) })}</div>`;
const spill = (x, y, s = 1) => `<div class="abs" style="left:${x}px;top:${y}px;transform:scale(${s});transform-origin:0 0">
	${jester(100, at(412, 14, 30))}${royal('J', 'c', 100, at(294, 28, 15))}${card('7', 's', 104, at(194, 0, -10))}${royal('K', 'h', 104, at(98, 26, 5))}${card('10', 'd', 104, at(0, 20, -5))}</div>`;

// The rest of the table either side of the box, for the wide pictures.
const around = (s) => `<div class="abs" style="left:0;top:0;transform:scale(${s});transform-origin:0 0">
	${card('10', 'd', 168, at(60, 96, -14))}${cardBack(168, at(150, 318, 11))}${card('7', 's', 168, at(-46, 372, -24))}
	${jester(168, at(1004, 82, 14))}${jester(168, at(926, 300, -9))}${card('A', 'c', 168, at(1088, 366, 21))}</div>`;

/* ---------- the pictures: [file, width, height, pixel scale, background, contents] ---------- */

const art = [
	['cover.png', 630, 500, 2, 'felt', openBox(150, 298)],
	['docs/banner.png', 1280, 250, 2, 'none', lyingBox(58, 118) + spill(728, 52)],
	// Behind itch's "Run game" button, which lands on the deck as its band.
	[
		'docs/frame.png', 1280, 720, 1, 'flat',
		`${royal('J', 'h', 170, at(196, 232, -6))}${jester(140, at(906, 226, 9))}${jester(140, at(988, 250, 22))}
		${cardBack(212, at(522, 214))}${cardBack(212, at(528, 207))}${cardBack(212, at(534, 201))}
		<div class="abs" style="left:520px;top:324px;width:240px;height:72px;background:#ffb900;border-radius:3px;box-shadow:0 3px 8px rgb(0 0 0/.45)"></div>`
	],
	['press/social.png', 1200, 630, 1, 'felt', around(1) + openBox(404, 378, 1.27)],
	['press/cover-wide.png', 1920, 1080, 1, 'felt', around(1.6) + openBox(625, 648, 2.16)],
	// 21:9, where the cards have room to lie clear of the box and each other.
	[
		'press/cover-21x9.png', 1260, 540, 2, 'felt',
		`${card('7', 's', 150, at(24, 300, -24))}${card('10', 'd', 150, at(96, 42, -14))}${cardBack(150, at(262, 236, 11))}
		${jester(150, at(872, 226, -9))}${jester(150, at(968, 36, 14))}${card('A', 'c', 150, at(1066, 282, 21))}${openBox(454, 326, 1.09)}`
	],
	['press/logo.png', 1900, 340, 1, 'none', `<div class="abs" style="left:24px;top:82px;width:380px;rotate:-6deg">${crownBack}<div class="fill">${crownFront}</div></div><div class="abs" style="left:440px;top:112px">${oneLine(1420, '#d97706')}</div>`]
];

const css = `*{box-sizing:border-box;margin:0}html,body{overflow:hidden}body{font-family:'Noto Sans',sans-serif;font-variant-emoji:text}
.stage{position:relative;overflow:hidden}.felt{background:radial-gradient(circle at 50% 40%,#0a3f33,#052c23 60%,#03201a)}.flat{background:#052c23}
.abs,.card{position:absolute}.fill{position:absolute;inset:0}
.solid{position:absolute;inset:0;transform-style:preserve-3d}.solid>*{position:absolute;overflow:hidden}
.card{width:var(--cw);height:calc(var(--cw)*1.5)}
.face{position:relative;width:100%;height:100%;border-radius:calc(var(--cw)*.09);background:#fff;color:#0f172a;font-weight:700;box-shadow:0 4px 12px rgb(0 0 0/.42)}
.red .face{color:#dc2626}.royal .face{border:calc(var(--cw)*.022) solid #cbd5e1}.royal.red .face{border-color:#fecaca}
.corner{position:absolute;left:5%;top:3%;font-size:calc(var(--cw)*.15);line-height:1.02;text-align:center}.number .corner{font-size:calc(var(--cw)*.21);left:7%}
.corner.flip{left:auto;top:auto;right:5%;bottom:3%;rotate:180deg}
.mid{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}.mid i{font-style:normal;font-weight:400;font-size:calc(var(--cw)*.42)}.mid b{margin-top:6%;font-size:calc(var(--cw)*.105)}
.over{filter:drop-shadow(0 calc(var(--cw)*.02) calc(var(--cw)*.018) rgb(60 25 0/.45))}
.backing{--k:calc(var(--cw)*.075);border:1px solid #fff;background:${CHECK};box-shadow:inset 0 0 0 calc(var(--cw)*.07) #fff,0 3px 8px rgb(0 0 0/.45)}
.jester{background:linear-gradient(135deg,#a855f7,#ec4899);border:2px solid rgb(255 255 255/.85);display:flex;align-items:center;justify-content:center}
.label{position:absolute;display:flex;justify-content:center;background:#fbf6ea;border-radius:14px;box-shadow:inset 0 0 0 6px #fbf6ea,inset 0 0 0 8.5px #b3283a}`;

const only = process.argv[2] ?? '';
const tmp = mkdtempSync(join(tmpdir(), 'paper-crowns-art-'));
const run = promisify(execFile);
try {
	for (const [file, w, h, scale, ground, html] of art.filter(([f]) => f.includes(only))) {
		const page = join(tmp, 'page.html');
		writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>${css}</style><div class="stage ${ground}" style="width:${w}px;height:${h}px">${html}</div>`);
		await run(process.env.CHROMIUM ?? 'chromium', [
			'--headless', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(tmp, 'profile')}`,
			`--window-size=${w},${h}`, `--force-device-scale-factor=${scale}`, '--default-background-color=00000000',
			`--screenshot=${join(root, file)}`, `file://${page}`
		], { timeout: 20_000 });
		console.log(`${file}  ${w * scale}x${h * scale}`);
	}
} finally {
	rmSync(tmp, { recursive: true, force: true });
}
