import type {
  GameAction,
  GameId,
  GameMode,
  GamePlayer,
  GameState,
  ReduceContext,
  ReduceOutcome,
  ResultStat,
} from "../types";
import {
  createTableVotesState,
  reduceTableVotes,
  simulateVotesAction,
  tableVotesActors,
  tableVotesComplete,
  tableVotesStats,
} from "../games/table-votes/engine";
import {
  createGuessTheDishState,
  guessTheDishActors,
  guessTheDishComplete,
  guessTheDishStats,
  reduceGuessTheDish,
  simulateDishAction,
} from "../games/guess-the-dish/engine";
import {
  createDrawAndGuessState,
  currentDrawer,
  drawAndGuessActors,
  drawAndGuessComplete,
  drawAndGuessStats,
  reduceDrawAndGuess,
  simulateDrawAction,
} from "../games/draw-and-guess/engine";
import {
  createFoodWordBattleState,
  foodWordBattleActors,
  foodWordBattleComplete,
  foodWordBattleStats,
  reduceFoodWordBattle,
  simulateWordAction,
} from "../games/food-word-battle/engine";

export { currentDrawer, drawAndGuessActors };

export function createGameState(input: {
  gameId: GameId;
  mode: GameMode;
  players: Array<{ id: string; isDemo?: boolean }>;
  now: number;
  seed: number;
}): GameState {
  const ids = input.players.map((p) => p.id);
  switch (input.gameId) {
    case "table-votes":
      return createTableVotesState({ playerIds: ids, mode: input.mode, now: input.now, seed: input.seed });
    case "guess-the-dish":
      return createGuessTheDishState({ playerIds: ids, mode: input.mode, now: input.now, seed: input.seed });
    case "draw-and-guess":
      return createDrawAndGuessState({ players: input.players, mode: input.mode, now: input.now, seed: input.seed });
    case "food-word-battle":
      return createFoodWordBattleState({ playerIds: ids, mode: input.mode, now: input.now, seed: input.seed });
  }
}

export function reduceGame(state: GameState, action: GameAction, ctx: ReduceContext): ReduceOutcome {
  switch (state.kind) {
    case "table-votes":
      return reduceTableVotes(state, action, ctx);
    case "guess-the-dish":
      return reduceGuessTheDish(state, action, ctx);
    case "draw-and-guess":
      return reduceDrawAndGuess(state, action, ctx);
    case "food-word-battle":
      return reduceFoodWordBattle(state, action, ctx);
  }
}

export function isGameComplete(state: GameState | null): boolean {
  if (!state) return false;
  switch (state.kind) {
    case "table-votes":
      return tableVotesComplete(state);
    case "guess-the-dish":
      return guessTheDishComplete(state);
    case "draw-and-guess":
      return drawAndGuessComplete(state);
    case "food-word-battle":
      return foodWordBattleComplete(state);
  }
}

export function gameActors(state: GameState | null): string[] {
  if (!state) return [];
  switch (state.kind) {
    case "table-votes":
      return tableVotesActors(state);
    case "guess-the-dish":
      return guessTheDishActors(state);
    case "draw-and-guess":
      return drawAndGuessActors(state);
    case "food-word-battle":
      return foodWordBattleActors(state);
  }
}

export function gameStats(state: GameState, players: GamePlayer[]): ResultStat[] {
  const names = Object.fromEntries(players.map((p) => [p.id, p.name]));
  switch (state.kind) {
    case "table-votes":
      return tableVotesStats(state, names);
    case "guess-the-dish":
      return guessTheDishStats(state);
    case "draw-and-guess":
      return drawAndGuessStats(state);
    case "food-word-battle":
      return foodWordBattleStats(state);
  }
}

/** A deterministic, rules-abiding action for a simulated (demo) participant. */
export function simulateDemoAction(state: GameState, actorId: string, now: number): GameAction | null {
  switch (state.kind) {
    case "table-votes":
      return simulateVotesAction(state, actorId, now);
    case "guess-the-dish":
      return simulateDishAction(state, actorId, now);
    case "draw-and-guess":
      return simulateDrawAction(state, actorId, now);
    case "food-word-battle":
      return simulateWordAction(state, actorId);
  }
}

export function gameRoundCount(state: GameState): number {
  switch (state.kind) {
    case "table-votes":
    case "guess-the-dish":
      return state.roundIndex;
    case "draw-and-guess":
      return Math.min(state.turnIndex, state.totalRounds);
    case "food-word-battle":
      return state.entries.filter((e) => e.valid).length;
  }
}
