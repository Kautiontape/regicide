import { describe, expect, it } from 'vitest';
import { canPayDamage, lossReason, newGame, type GameState } from './engine';
import { buildRecord, describeRun, type GameRecord } from './history';

const fresh = (): GameState => newGame({ jesters: 0, handSize: 8, mode: 'normal' }, 7);
const lost = (over: Partial<GameState>): GameState => ({ ...fresh(), phase: 'lost', endedAt: Date.now(), ...over });

describe('lossReason', () => {
	it('is conceded when the player gave up', () => {
		expect(lossReason(lost({ conceded: true }))).toBe('conceded');
	});
	it('is conceded for an older save whose hand could have covered the hit', () => {
		const s = lost({});
		expect(canPayDamage(s)).toBe(true);
		expect(lossReason(s)).toBe('conceded');
	});
	it('is overwhelmed when the hand cannot cover the hit', () => {
		expect(lossReason(lost({ hand: [] }))).toBe('overwhelmed');
	});
	it('is outOfCards when there was nothing left to play', () => {
		const text = 'No cards left to play and no Jesters remaining.';
		const s = lost({ hand: [], log: [{ turn: 9, kind: 'lose', text }] });
		expect(lossReason(s)).toBe('outOfCards');
	});
});

describe('describeRun', () => {
	const won = { outcome: 'won', turns: 35 } as GameRecord;
	it('says how each kind of run ended', () => {
		expect(describeRun(won)).toBe('Won in 35 turns');
		const s = lost({ hand: [] });
		const royal = `${{ J: 'Jack', Q: 'Queen', K: 'King' }[s.currentEnemy!.rank]} of ${s.currentEnemy!.suit}`;
		expect(describeRun(buildRecord(s))).toBe(`Fell to the ${royal}`);
		expect(describeRun(buildRecord(lost({ conceded: true })))).toBe('Conceded on turn 1');
	});
	it('still reads for records saved before the last royal was kept', () => {
		expect(describeRun({ outcome: 'lost', turns: 21 } as GameRecord)).toBe('Lost on turn 21');
	});
});
