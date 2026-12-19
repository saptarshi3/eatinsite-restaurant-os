import { useMemo } from "react";
import { gameById } from "../data/gameRegistry";
import { gameActors } from "../engine";
import { rankPlayers } from "../engine/scoring";
import { useGameStore } from "./gameStore";

export function useMyPlayer() {
  const room = useGameStore((s) => s.room);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  return room && myPlayerId ? room.players.find((p) => p.id === myPlayerId) ?? null : null;
}

export function useIsHost() {
  return useGameStore((s) => s.role === "host");
}

export function useActiveGame() {
  const gameId = useGameStore((s) => s.activeGameId);
  return gameId ? gameById(gameId) ?? null : null;
}

export function useLiveScores() {
  const players = useGameStore((s) => s.room?.players);
  return useMemo(() => (players ? rankPlayers(players) : []), [players]);
}

export function useActors() {
  const state = useGameStore((s) => s.room?.state);
  return useMemo(() => (state ? gameActors(state) : []), [state]);
}

export function useIsMyTurn() {
  const actors = useActors();
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  return Boolean(myPlayerId && actors.includes(myPlayerId));
}
