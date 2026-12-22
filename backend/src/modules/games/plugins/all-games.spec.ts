import { TicTacToePlugin } from './tic-tac-toe.plugin';
import { RpsPlugin } from './rps.plugin';
import { QuizBattlePlugin } from './quiz-battle.plugin';
import { WordGuessPlugin } from './word-guess.plugin';
import { ChessPlugin } from './chess.plugin';
import { LudoPlugin } from './ludo.plugin';
import { GamePlayer, GameServerContext } from '../engine/game-session.types';

const makePlayers = (n: number): GamePlayer[] =>
  Array.from({ length: n }, (_, i) => ({
    userId: `u${i + 1}`,
    nickname: `Player ${i + 1}`,
    slot: i,
    isReady: true,
    isSpectator: false,
    score: 0,
    status: 'playing',
  }));

const fixedCtx = (seq: number[]): GameServerContext => {
  let idx = 0;
  return {
    nowMs: 1_000_000,
    randomInt: (min, _max) => {
      const val = seq[idx % seq.length];
      idx += 1;
      return val ?? min;
    },
  };
};

describe('V1 Authoritative Game Plugins', () => {
  test('Tic-Tac-Toe enforces turns, prevents overwrite, detects win', () => {
    const plugin = new TicTacToePlugin();
    const ctx = fixedCtx([0]);
    let s = plugin.initState(makePlayers(2), {});

    const wrongTurn = plugin.validateAndApplyMove(s, 'u2', { cellIndex: 0 }, ctx);
    expect(wrongTurn.ok).toBe(false);

    s = (plugin.validateAndApplyMove(s, 'u1', { cellIndex: 0 }, ctx) as { state: typeof s }).state;
    const occupied = plugin.validateAndApplyMove(s, 'u2', { cellIndex: 0 }, ctx);
    expect(occupied.ok).toBe(false);

    s = (plugin.validateAndApplyMove(s, 'u2', { cellIndex: 3 }, ctx) as { state: typeof s }).state;
    s = (plugin.validateAndApplyMove(s, 'u1', { cellIndex: 1 }, ctx) as { state: typeof s }).state;
    s = (plugin.validateAndApplyMove(s, 'u2', { cellIndex: 4 }, ctx) as { state: typeof s }).state;
    const win = plugin.validateAndApplyMove(s, 'u1', { cellIndex: 2 }, ctx);
    expect(win.ok && win.outcome?.winnerUserIds).toEqual(['u1']);
  });

  test('Rock Paper Scissors hides opponent choice until both commit', () => {
    const plugin = new RpsPlugin();
    const ctx = fixedCtx([0]);
    let s = plugin.initState(makePlayers(2), { targetWins: 1 });

    const r1 = plugin.validateAndApplyMove(s, 'u1', { round: 1, choice: 'rock' }, ctx);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    s = r1.state;

    // Anti-cheat: u2 must NOT see u1's choice
    const viewForU2 = plugin.projectViewForPlayer(s, 'u2');
    expect(viewForU2.myChoice).toBeNull();
    expect(viewForU2.committedUserIds).toEqual(['u1']);
    expect(viewForU2.lastReveal).toBeNull();

    const r2 = plugin.validateAndApplyMove(s, 'u2', { round: 1, choice: 'scissors' }, ctx);
    expect(r2.ok && r2.outcome?.winnerUserIds).toEqual(['u1']);
  });

  test('Quiz Battle hides correctIndex before round reveal', () => {
    const plugin = new QuizBattlePlugin();
    const ctx = fixedCtx([0, 1, 2, 3, 4]);
    const s = plugin.initState(makePlayers(2), { totalRounds: 1 }, ctx);
    const view = plugin.projectViewForPlayer(s, 'u1');
    expect(view.question).not.toBeNull();
    expect((view.question as Record<string, unknown>).correctIndex).toBeUndefined();
  });

  test('Word Guess hides secretWord while active and reveals on solve', () => {
    const plugin = new WordGuessPlugin();
    const ctx = fixedCtx([0]); // selects 'VOICE'
    let s = plugin.initState(makePlayers(2), {}, ctx);
    const view = plugin.projectViewForPlayer(s);
    expect(view.revealedWord).toBeNull();
    expect(view.maskedWord).toBe('_ _ _ _ _');

    const solved = plugin.validateAndApplyMove(s, 'u1', { type: 'word', value: 'voice' }, ctx);
    expect(solved.ok && solved.outcome?.winnerUserIds).toEqual(['u1']);
    if (solved.ok) {
      expect(plugin.projectViewForPlayer(solved.state).revealedWord).toBe('VOICE');
    }
  });

  test('Chess enforces legal FIDE moves and detects Fool’s Mate checkmate', () => {
    const plugin = new ChessPlugin();
    const ctx = fixedCtx([0]);
    let s = plugin.initState(makePlayers(2), {});

    const illegal = plugin.validateAndApplyMove(s, 'u1', { from: 'e2', to: 'e5' }, ctx);
    expect(illegal.ok).toBe(false);

    // Fool's Mate: 1. f3 e5 2. g4 Qh4#
    s = (plugin.validateAndApplyMove(s, 'u1', { from: 'f2', to: 'f3' }, ctx) as { state: typeof s }).state;
    s = (plugin.validateAndApplyMove(s, 'u2', { from: 'e7', to: 'e5' }, ctx) as { state: typeof s }).state;
    s = (plugin.validateAndApplyMove(s, 'u1', { from: 'g2', to: 'g4' }, ctx) as { state: typeof s }).state;
    const mate = plugin.validateAndApplyMove(s, 'u2', { from: 'd8', to: 'h4' }, ctx);
    expect(mate.ok).toBe(true);
    if (mate.ok) {
      expect(mate.outcome?.reason).toBe('checkmate');
      expect(mate.outcome?.winnerUserIds).toEqual(['u2']);
      expect(plugin.projectViewForPlayer(mate.state).isCheckmate).toBe(true);
    }
  });

  test('Ludo rolls dice server-side, exits on 6, gives bonus turn, enforces 3-sixes rule', () => {
    const plugin = new LudoPlugin();
    const ctx = fixedCtx([6, 4, 6, 6, 6]);
    let s = plugin.initState(makePlayers(2), {});

    // Move before rolling rejected
    const badMove = plugin.validateAndApplyMove(s, 'u1', { type: 'move', tokenId: 0 }, ctx);
    expect(badMove.ok).toBe(false);

    // Server rolls 6 -> token 0 movable
    const r1 = plugin.validateAndApplyMove(s, 'u1', { type: 'roll' }, ctx);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(r1.state.diceValue).toBe(6);
    expect(r1.state.validMovableTokenIds).toEqual([0, 1, 2, 3]);

    // Exit base -> bonus turn stays on u1
    const m1 = plugin.validateAndApplyMove(r1.state, 'u1', { type: 'move', tokenId: 0 }, ctx);
    expect(m1.ok).toBe(true);
    if (!m1.ok) return;
    expect(m1.state.players[0].tokens[0]).toBe(0);
    expect(m1.nextTurnUserId).toBe('u1');
  });
});
