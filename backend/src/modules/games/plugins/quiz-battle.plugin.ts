import { GamePlugin } from '../engine/game-plugin.interface';
import {
  GameOutcome,
  GamePlayer,
  GameServerContext,
  MoveResult,
} from '../engine/game-session.types';
import { V1_GAME_CATALOG } from '../engine/game-registry.service';

export interface QuizQuestionItem {
  id: string;
  questionEn: string;
  questionAr: string;
  optionsEn: [string, string, string, string];
  optionsAr: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export const STARTER_QUIZ_BANK: QuizQuestionItem[] = [
  {
    id: 'q1',
    questionEn: 'Which planet is known as the Red Planet?',
    questionAr: 'أي كوكب يُعرف بالكوكب الأحمر؟',
    optionsEn: ['Venus', 'Mars', 'Jupiter', 'Mercury'],
    optionsAr: ['الزهرة', 'المريخ', 'المشتري', 'عطارد'],
    correctIndex: 1,
  },
  {
    id: 'q2',
    questionEn: 'How many squares are on a standard chessboard?',
    questionAr: 'كم عدد المربعات في رقعة الشطرنج القياسية؟',
    optionsEn: ['32', '48', '64', '81'],
    optionsAr: ['32', '48', '64', '81'],
    correctIndex: 2,
  },
  {
    id: 'q3',
    questionEn: 'What is the capital city of Saudi Arabia?',
    questionAr: 'ما هي عاصمة المملكة العربية السعودية؟',
    optionsEn: ['Jeddah', 'Dammam', 'Riyadh', 'Medina'],
    optionsAr: ['جدة', 'الدمام', 'الرياض', 'المدينة المنورة'],
    correctIndex: 2,
  },
  {
    id: 'q4',
    questionEn: 'Which ocean is the largest on Earth?',
    questionAr: 'أي محيط هو الأكبر على كوكب الأرض؟',
    optionsEn: ['Atlantic', 'Indian', 'Arctic', 'Pacific'],
    optionsAr: ['الأطلسي', 'الهندي', 'المتجمد الشمالي', 'الهادئ'],
    correctIndex: 3,
  },
  {
    id: 'q5',
    questionEn: 'How many players are on a standard soccer team on the field?',
    questionAr: 'كم عدد لاعبي فريق كرة القدم داخل الملعب؟',
    optionsEn: ['9', '10', '11', '12'],
    optionsAr: ['9', '10', '11', '12'],
    correctIndex: 2,
  },
];

export interface QuizState {
  players: { userId: string; nickname: string }[];
  questions: QuizQuestionItem[];
  roundIndex: number;
  roundStartedAtMs: number;
  roundTimeoutSec: number;
  scores: Record<string, number>;
  /** HIDDEN until round closes */
  answers: Record<string, { optionIndex: number; answeredAtMs: number }>;
  lastReveal: {
    roundIndex: number;
    correctIndex: number;
    deltas: Record<string, number>;
  } | null;
  outcome: GameOutcome | null;
}

export interface QuizMove {
  roundIndex: number;
  optionIndex: number;
}

export interface QuizView {
  players: { userId: string; nickname: string }[];
  roundIndex: number;
  totalRounds: number;
  question: {
    id: string;
    questionEn: string;
    questionAr: string;
    optionsEn: [string, string, string, string];
    optionsAr: [string, string, string, string];
  } | null;
  answeredUserIds: string[];
  myAnswerIndex: number | null;
  scores: Record<string, number>;
  lastReveal: QuizState['lastReveal'];
  outcome: GameOutcome | null;
}

export class QuizBattlePlugin implements GamePlugin<QuizState, QuizMove, QuizView> {
  readonly gameType = 'quiz_battle' as const;
  readonly metadata = V1_GAME_CATALOG.find((g) => g.gameType === 'quiz_battle')!;

  initState(
    players: GamePlayer[],
    config: Record<string, unknown>,
    ctx: GameServerContext,
  ): QuizState {
    if (players.length < 2 || players.length > 8) {
      throw new Error('Quiz Battle requires 2 to 8 players');
    }
    const customBank = Array.isArray(config.questions)
      ? (config.questions as QuizQuestionItem[])
      : STARTER_QUIZ_BANK;
    const total = Math.min(
      typeof config.totalRounds === 'number' ? config.totalRounds : 5,
      customBank.length,
    );
    const pool = [...customBank];
    // Server-side Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = ctx.randomInt(0, i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return {
      players: players.map((p) => ({ userId: p.userId, nickname: p.nickname })),
      questions: pool.slice(0, total),
      roundIndex: 0,
      roundStartedAtMs: ctx.nowMs,
      roundTimeoutSec:
        typeof config.turnTimeoutSec === 'number'
          ? config.turnTimeoutSec
          : this.metadata.defaultTurnTimeoutSec,
      scores: Object.fromEntries(players.map((p) => [p.userId, 0])),
      answers: {},
      lastReveal: null,
      outcome: null,
    };
  }

  validateAndApplyMove(
    state: QuizState,
    playerId: string,
    move: QuizMove,
    ctx: GameServerContext,
  ): MoveResult<QuizState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    if (!state.players.some((p) => p.userId === playerId)) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Not a participant' };
    }
    if (move?.roundIndex !== state.roundIndex) {
      return { ok: false, code: 'INVALID_ACTION', message: 'Stale round index' };
    }
    if (!Number.isInteger(move.optionIndex) || move.optionIndex < 0 || move.optionIndex > 3) {
      return { ok: false, code: 'ILLEGAL_MOVE', message: 'Option index must be 0..3' };
    }
    if (state.answers[playerId]) {
      return { ok: false, code: 'ALREADY_SUBMITTED', message: 'Already answered this round' };
    }

    const answers = {
      ...state.answers,
      [playerId]: { optionIndex: move.optionIndex, answeredAtMs: ctx.nowMs },
    };

    if (Object.keys(answers).length < state.players.length) {
      return {
        ok: true,
        state: { ...state, answers },
        summary: 'Player answered',
        nextTurnDeadlineMs: state.roundStartedAtMs + state.roundTimeoutSec * 1000,
        outcome: null,
      };
    }

    return this.advanceRound({ ...state, answers }, ctx);
  }

  handleTimeout(state: QuizState, _timedOutPlayerId: string, ctx: GameServerContext): MoveResult<QuizState> {
    if (state.outcome) {
      return { ok: false, code: 'GAME_NOT_ACTIVE', message: 'Game already finished' };
    }
    return this.advanceRound(state, ctx);
  }

  private advanceRound(state: QuizState, ctx: GameServerContext): MoveResult<QuizState> {
    const q = state.questions[state.roundIndex];
    const scores = { ...state.scores };
    const deltas: Record<string, number> = {};
    const maxMs = state.roundTimeoutSec * 1000;

    for (const p of state.players) {
      const ans = state.answers[p.userId];
      if (ans && ans.optionIndex === q.correctIndex) {
        const elapsed = Math.max(0, Math.min(maxMs, ans.answeredAtMs - state.roundStartedAtMs));
        const speedBonus = Math.round(((maxMs - elapsed) / maxMs) * 50);
        const pts = 100 + speedBonus;
        scores[p.userId] = (scores[p.userId] ?? 0) + pts;
        deltas[p.userId] = pts;
      } else {
        deltas[p.userId] = 0;
      }
    }

    const isLast = state.roundIndex + 1 >= state.questions.length;
    let outcome: GameOutcome | null = null;
    if (isLast) {
      const maxScore = Math.max(...Object.values(scores));
      const winners = state.players.filter((p) => scores[p.userId] === maxScore).map((p) => p.userId);
      const losers = state.players.filter((p) => scores[p.userId] !== maxScore).map((p) => p.userId);
      outcome = {
        winnerUserIds: winners.length === state.players.length ? [] : winners,
        loserUserIds: losers,
        isDraw: winners.length > 1,
        reason: 'rounds_completed',
        scores,
      };
    }

    const nextState: QuizState = {
      ...state,
      roundIndex: isLast ? state.roundIndex : state.roundIndex + 1,
      roundStartedAtMs: ctx.nowMs,
      scores,
      answers: {},
      lastReveal: {
        roundIndex: state.roundIndex,
        correctIndex: q.correctIndex,
        deltas,
      },
      outcome,
    };

    return {
      ok: true,
      state: nextState,
      summary: isLast ? 'Quiz Battle finished' : `Round ${state.roundIndex + 1} revealed`,
      nextTurnDeadlineMs: isLast ? undefined : ctx.nowMs + state.roundTimeoutSec * 1000,
      outcome,
    };
  }

  handlePlayerLeave(state: QuizState, playerId: string, ctx: GameServerContext): MoveResult<QuizState> {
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
    const updated: QuizState = { ...state, players: remaining };
    return {
      ok: true,
      state: updated,
      summary: 'Player left Quiz Battle',
      nextTurnDeadlineMs: state.roundStartedAtMs + state.roundTimeoutSec * 1000,
      outcome: null,
    };
  }

  evaluateOutcome(state: QuizState): GameOutcome | null {
    return state.outcome;
  }

  /** NEVER leaks `correctIndex` for the active question */
  projectViewForPlayer(state: QuizState, viewerUserId: string | null): QuizView {
    const q = state.outcome ? null : state.questions[state.roundIndex];
    return {
      players: state.players,
      roundIndex: state.roundIndex,
      totalRounds: state.questions.length,
      question: q
        ? {
            id: q.id,
            questionEn: q.questionEn,
            questionAr: q.questionAr,
            optionsEn: q.optionsEn,
            optionsAr: q.optionsAr,
          }
        : null,
      answeredUserIds: Object.keys(state.answers),
      myAnswerIndex:
        viewerUserId && state.answers[viewerUserId]
          ? state.answers[viewerUserId].optionIndex
          : null,
      scores: state.scores,
      lastReveal: state.lastReveal,
      outcome: state.outcome,
    };
  }
}
