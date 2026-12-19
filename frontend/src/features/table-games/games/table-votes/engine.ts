import type {
  GameAction,
  GameMode,
  ReduceContext,
  ReduceOutcome,
  ResultStat,
  TableVotesState,
  VoteRoundRecord,
} from "../../types";
import { VOTE_QUESTIONS } from "../../data/voteQuestions";
import { hashSeed, mulberry32, shuffleSeeded } from "../../engine/random";
import { timerToken } from "../../engine/timer";
import { VOTE_MATCH_POINTS } from "../../engine/scoring";

export const VOTES_QUESTIONS_PER_GAME = 6;
export const VOTES_WINDOW_MS = 45_000;

export function createTableVotesState(input: {
  playerIds: string[];
  mode: GameMode;
  now: number;
  seed: number;
}): TableVotesState {
  const picked = shuffleSeeded(VOTE_QUESTIONS, input.seed || hashSeed("votes")).slice(
    0,
    VOTES_QUESTIONS_PER_GAME
  );
  return {
    kind: "table-votes",
    mode: input.mode,
    roundIndex: 0,
    totalRounds: picked.length,
    deadline: input.mode === "room" ? input.now + VOTES_WINDOW_MS : null,
    timerToken: timerToken("votes", 0),
    questionIds: picked.map((q) => q.id),
    votes: {},
    votedIds: [],
    revealed: false,
    order: [...input.playerIds],
    turnIndex: 0,
    history: [],
  };
}

export function voteTally(state: TableVotesState): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const target of Object.values(state.votes)) {
    counts[target] = (counts[target] ?? 0) + 1;
  }
  return counts;
}

export function topVoted(state: TableVotesState): { ids: string[]; count: number } {
  const counts = voteTally(state);
  const entries = Object.entries(counts);
  if (!entries.length) return { ids: [], count: 0 };
  const max = Math.max(...entries.map(([, n]) => n));
  return { ids: entries.filter(([, n]) => n === max).map(([id]) => id), count: max };
}

function revealRound(
  state: TableVotesState,
  now: number
): { state: TableVotesState; awards: Record<string, number> } {
  const { ids } = topVoted(state);
  const matchedIds = Object.entries(state.votes)
    .filter(([, target]) => ids.includes(target))
    .map(([voter]) => voter);
  const awards: Record<string, number> = {};
  for (const id of matchedIds) awards[id] = VOTE_MATCH_POINTS;
  const record: VoteRoundRecord = {
    questionId: state.questionIds[state.roundIndex],
    votes: { ...state.votes },
    topIds: ids,
    matchedIds,
  };
  return {
    state: {
      ...state,
      revealed: true,
      deadline: null,
      history: [...state.history, record],
    },
    awards,
  };
}

export function reduceTableVotes(
  state: TableVotesState,
  action: GameAction,
  ctx: ReduceContext
): ReduceOutcome {
  const players = ctx.players.map((p) => p.id);

  if (action.type === "VOTE") {
    if (state.revealed) return { state, error: "Votes for this question are already revealed." };
    if (!players.includes(action.playerId)) return { state, error: "You are not in this game." };
    if (state.mode === "room" && action.playerId !== ctx.actorId) {
      return { state, error: "You can only cast your own vote." };
    }
    if (state.mode === "pass" && state.order[state.turnIndex] !== action.playerId) {
      return { state, error: "It is not this player's turn yet." };
    }
    if (action.targetId === action.playerId) {
      return { state, error: "You cannot vote for yourself." };
    }
    if (!players.includes(action.targetId)) return { state, error: "That player has left the game." };
    if (state.votes[action.playerId]) return { state, error: "You have already voted this round." };

    const votes = { ...state.votes, [action.playerId]: action.targetId };
    const votedIds = [...state.votedIds, action.playerId];
    const allVoted = votedIds.length >= players.length;

    let next: TableVotesState = { ...state, votes, votedIds };
    if (state.mode === "pass") {
      next = { ...next, turnIndex: state.turnIndex + 1 };
    }

    if (allVoted) {
      const revealed = revealRound(next, ctx.now);
      return { state: revealed.state, awards: revealed.awards };
    }
    return { state: next };
  }

  if (action.type === "NEXT_VOTES_ROUND") {
    if (!state.revealed) return { state, error: "Reveal the votes first." };
    if (state.roundIndex + 1 >= state.totalRounds) {
      return { state: { ...state, roundIndex: state.totalRounds, deadline: null } };
    }
    const round = state.roundIndex + 1;
    return {
      state: {
        ...state,
        roundIndex: round,
        votes: {},
        votedIds: [],
        revealed: false,
        turnIndex: 0,
        timerToken: timerToken("votes", round),
        deadline: state.mode === "room" ? ctx.now + VOTES_WINDOW_MS : null,
      },
    };
  }

  if (action.type === "TIME_UP") {
    if (action.token !== state.timerToken || state.revealed) return { state };
    const revealed = revealRound(state, ctx.now);
    return { state: revealed.state, awards: revealed.awards };
  }

  return { state, error: "That action does not belong to this game." };
}

export function tableVotesComplete(state: TableVotesState): boolean {
  return state.roundIndex >= state.totalRounds;
}

export function tableVotesActors(state: TableVotesState): string[] {
  if (state.revealed) return [];
  if (state.mode === "pass") {
    const current = state.order[state.turnIndex];
    return current ? [current] : [];
  }
  return state.order.filter((id) => !state.votedIds.includes(id));
}

export function tableVotesStats(state: TableVotesState, names: Record<string, string>): ResultStat[] {
  const counts: Record<string, number> = {};
  for (const round of state.history) {
    for (const target of Object.values(round.votes)) counts[target] = (counts[target] ?? 0) + 1;
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const totalVotes = Object.values(counts).reduce((s, n) => s + n, 0);
  return [
    { label: "Rounds played", value: String(state.history.length) },
    { label: "Votes cast", value: String(totalVotes) },
    {
      label: "Most voted player",
      value: sorted.length ? `${names[sorted[0][0]] ?? "Player"} (${sorted[0][1]})` : "—",
    },
    {
      label: "Tied rounds",
      value: String(state.history.filter((r) => r.topIds.length > 1).length),
    },
  ];
}

/** Demo participant vote — deterministic per round/player, never self, never invented points. */
export function simulateVotesAction(state: TableVotesState, actorId: string, now: number): GameAction | null {
  if (state.revealed) return null;
  const options = state.order.filter((id) => id !== actorId && !state.votes[actorId]);
  if (!options.length) return null;
  const seed = hashSeed(`${state.questionIds[state.roundIndex]}:${actorId}:${state.votedIds.length}`);
  const target = options[Math.floor(mulberry32(seed)() * options.length)];
  return { type: "VOTE", playerId: actorId, targetId: target };
}
