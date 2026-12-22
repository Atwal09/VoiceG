import { GamePlugin } from '../engine/game-plugin.interface';
import {
  GameOutcome,
  GamePlayer,
  GameServerContext,
  MoveResult,
} from '../engine/game-session.types';
import { V1_GAME_CATALOG } from '../engine/game-registry.service';

export interface WordBankEntry {
  word: string;
  hintEn: string;
  hintAr: string;
  locale: 'en' | 'ar';
}

export const STARTER_WORD_BANK: WordBankEntry[] = [
  { word: 'VOICE', hintEn: 'Used to speak in rooms', hintAr: 'نستخدمه للتحدث في الغرف', locale: 'en' },
  { word: 'CHESS', hintEn: 'Classic 64-square strategy game', hintAr: 'لعبة استراتيجية من 64 مربعاً', locale: 'en' },
  { word: 'PLANET', hintEn: 'Orbits a star', hintAr: 'يدور حول نجم', locale: 'en' },
  { word: 'MUSIC', hintEn: 'Sound arranged in harmony', hintAr: 'فن الأصوات والإيقاع', locale: 'en' },
  { word: 'FRIEND', hintEn: 'Someone you trust', hintAr: 'شخص قريب منك', locale: 'en' },
];

export interface WordGuessState {
  players: { userId: string; nickname: string }[];
  /** SECRET: never emitted directly in projectViewForPlayer while active */
  secretWord: string;
  hintEn: string;
  hintAr: string;
  guessedLetters: string[];
  wrongAttempts: number;
  maxAttempts: number;
  currentTurnIndex: number;
  scores: Record<string, number>;
  outcome: GameOutcome | null;
  turnTimeoutSec: number;
}

export type WordGuessMove =
  | { type: 'letter'; value: string }
  | { type: 'word'; value: string };

export interface WordGuessView {
  players: { userId: string; nickname: string }[];
  maskedWord: string;
  hintEn: string;
  hintAr: string;
  guessedLetters: string[];
  wrongAttempts: number;
  maxAttempts: number;
  currentTurnUserId: string;
  scores: Record<string, number>;
  revealedWord: string | null;
  outcome: GameOutcome | null;
}

function maskWord(secret: string, guessed: string[]): string {
  const set = new Set(guessed);
  return secret
    .split('')
    .map((ch) => (set.has(ch) ? ch : '_'))
    .join(' ');
}

export class WordGuessPlugin implements GamePlugin<WordGuessState, WordGuessMove, WordGuessView> {
  readonly gameType = 'word_guess' as const;
  readonly metadata = V1_GAME_CATALOG.find((g) => g.gameType === 'word_guess')!;

  initState(
    players: GamePlayer[],
    config: Record<string, unknown>,
    ctx: GameServerContext,
  ): WordGuessState {
    if (players.length < 2 || players.length > 6) {
      throw new Error('Word Guess requires 2 to 6 players');
    }
    const entry = STARTER_WORD_BANK[ctx.randomInt(0, STARTER_WORD_BANK.length)];
    return {
      players: players.map((p) => ({ userId: p.userId, nickname: p.nickname })),
      secretWord: entry.word.toUpperCase(),
      hintEn: entry.hintEn,
      hintAr: entry.hintAr,
      guessedLetters: [],
      wrongAttempts: 0,
      maxAttempts: 6,
      currentTurnIndex: 0,
      scores: Object.fromEntries(players.map((p) => [p.userId, 0])),
      outcome: null,
      turnTimeoutSec:
        typeof config.turnTimeoutSec === 'number'
          ? config.turnTimeoutSec
          : this.metadata.defaultTurnTimeoutSec,
    };
  }

  validateAndApplyMove(
    state: WordGuessState,
    playerId: string,
    move: WordGuessMove,
    ctx: GameServerContext,
  ): MoveResult<WordGuessState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    const current = state.players[state.currentTurnIndex];
    if (current.userId !== playerId) {
      return { ok: false, code: 'NOT_YOUR_TURN', message: 'Not your turn' };
    }
    const raw = (move?.value ?? '').trim().toUpperCase();
    if (!raw) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Guess cannot be empty' };
    }

    const guessedLetters = [...state.guessedLetters];
    let wrongAttempts = state.wrongAttempts;
    const scores = { ...state.scores };
    let outcome: GameOutcome | null = null;
    let summary = '';

    if (move.type === 'letter') {
      if (raw.length !== 1) {
        return { ok: false, code: 'INVALID_ACTION', message: 'Provide exactly 1 letter' };
      }
      if (guessedLetters.includes(raw)) {
        return { ok: false, code: 'ALREADY_SUBMITTED', message: 'Letter already guessed' };
      }
      guessedLetters.push(raw);
      if (state.secretWord.includes(raw)) {
        const occurrences = state.secretWord.split('').filter((c) => c === raw).length;
        scores[playerId] = (scores[playerId] ?? 0) + occurrences * 10;
        summary = `${current.nickname} revealed '${raw}'`;
        if (!maskWord(state.secretWord, guessedLetters).includes('_')) {
          outcome = this.buildWinOutcome(state.players, playerId, scores, 'word_solved');
        }
      } else {
        wrongAttempts += 1;
        summary = `${current.nickname} missed '${raw}'`;
      }
    } else if (move.type === 'word') {
      if (raw === state.secretWord) {
        scores[playerId] = (scores[playerId] ?? 0) + 50;
        outcome = this.buildWinOutcome(state.players, playerId, scores, 'word_solved');
        summary = `${current.nickname} guessed the word!`;
      } else {
        wrongAttempts += 1;
        summary = `${current.nickname} guessed wrong word`;
      }
    } else {
      return { ok: false, code: 'INVALID_ACTION', message: 'type must be letter or word' };
    }

    if (!outcome && wrongAttempts >= state.maxAttempts) {
      outcome = {
        winnerUserIds: [],
        loserUserIds: state.players.map((p) => p.userId),
        isDraw: true,
        reason: 'max_attempts_reached',
        scores,
      };
    }

    const nextIndex = (state.currentTurnIndex + 1) % state.players.length;
    const nextPlayer = state.players[nextIndex];
    const nextState: WordGuessState = {
      ...state,
      guessedLetters,
      wrongAttempts,
      scores,
      currentTurnIndex: outcome ? state.currentTurnIndex : nextIndex,
      outcome,
    };

    return {
      ok: true,
      state: nextState,
      summary,
      nextTurnUserId: outcome ? undefined : nextPlayer.userId,
      nextTurnDeadlineMs: outcome ? undefined : ctx.nowMs + state.turnTimeoutSec * 1000,
      outcome,
    };
  }

  private buildWinOutcome(
    players: { userId: string }[],
    winnerId: string,
    scores: Record<string, number>,
    reason: string,
  ): GameOutcome {
    return {
      winnerUserIds: [winnerId],
      loserUserIds: players.filter((p) => p.userId !== winnerId).map((p) => p.userId),
      isDraw: false,
      reason,
      scores,
    };
  }

  handleTimeout(state: WordGuessState, _timedOutPlayerId: string, ctx: GameServerContext): MoveResult<WordGuessState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    const nextIndex = (state.currentTurnIndex + 1) % state.players.length;
    return {
      ok: true,
      state: { ...state, currentTurnIndex: nextIndex },
      summary: 'Turn timed out — skipped',
      nextTurnUserId: state.players[nextIndex].userId,
      nextTurnDeadlineMs: ctx.nowMs + state.turnTimeoutSec * 1000,
      outcome: null,
    };
  }

  handlePlayerLeave(state: WordGuessState, playerId: string, ctx: GameServerContext): MoveResult<WordGuessState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    const remaining = state.players.filter((p) => p.userId !== playerId);
    if (remaining.length <= 1) {
      const outcome: GameOutcome = {
        winnerUserIds: remaining.map((p) => p.userId),
        loserUserIds: [playerId],
        isDraw: remaining.length === 0,
        reason: 'forfeit',
        scores: { ...state.scores },
      };
      return { ok: true, state: { ...state, outcome }, summary: 'Player left; match ended', outcome };
    }
    const nextIndex = state.currentTurnIndex % remaining.length;
    return {
      ok: true,
      state: { ...state, players: remaining, currentTurnIndex: nextIndex },
      summary: 'Player left Word Guess',
      nextTurnUserId: remaining[nextIndex].userId,
      nextTurnDeadlineMs: ctx.nowMs + state.turnTimeoutSec * 1000,
      outcome: null,
    };
  }

  evaluateOutcome(state: WordGuessState): GameOutcome | null {
    return state.outcome;
  }

  /** NEVER leaks secretWord while match is active */
  projectViewForPlayer(state: WordGuessState): WordGuessView {
    return {
      players: state.players,
      maskedWord: maskWord(state.secretWord, state.guessedLetters),
      hintEn: state.hintEn,
      hintAr: state.hintAr,
      guessedLetters: state.guessedLetters,
      wrongAttempts: state.wrongAttempts,
      maxAttempts: state.maxAttempts,
      currentTurnUserId: state.players[state.currentTurnIndex].userId,
      scores: state.scores,
      revealedWord: state.outcome ? state.secretWord : null,
      outcome: state.outcome,
    };
  }
}
