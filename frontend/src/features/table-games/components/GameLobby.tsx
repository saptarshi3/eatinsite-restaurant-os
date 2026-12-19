import { Bot, LogOut, Play, Plus, Smartphone, UserPlus } from "lucide-react";
import type { GameDefinition, GameRoom } from "../types";
import { useGameStore } from "../state/gameStore";
import { PlayerList } from "./PlayerList";
import { RoomCode } from "./RoomCode";

export function GameLobby({
  room,
  game,
  isHost,
  myPlayerId,
}: {
  room: GameRoom;
  game: GameDefinition;
  isHost: boolean;
  myPlayerId: string;
}) {
  const addDemoPlayer = useGameStore((s) => s.addDemoPlayer);
  const setReady = useGameStore((s) => s.setReady);
  const startGame = useGameStore((s) => s.startGame);
  const leave = useGameStore((s) => s.leave);
  const closeRoom = useGameStore((s) => s.closeRoom);

  const me = room.players.find((p) => p.id === myPlayerId);
  const enough = room.players.length >= game.players.min;

  return (
    <div className="flex flex-col gap-3.5">
      <RoomCode code={room.code} />

      <div className="rounded-2xl bg-violet-50 p-3.5">
        <div className="flex items-start gap-2.5">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
          <p className="text-[11px] leading-relaxed text-violet-800">
            <span className="font-extrabold">Multiplayer preview:</span> players can join through separate tabs on this
            device. Real cross-device multiplayer will be enabled with the realtime backend.
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold">
            At the table <span className="font-bold text-ink-400">({room.players.length})</span>
          </h2>
          <span className="text-[10px] font-bold text-ink-400">Min {game.players.min} · Max {game.players.max}</span>
        </div>
        <div className="mt-3">
          <PlayerList players={room.players} showReady />
        </div>

        {isHost && (
          <button
            type="button"
            onClick={addDemoPlayer}
            disabled={room.players.length >= game.players.max}
            className="btn-outline mt-3 w-full py-2.5 text-[13px] disabled:opacity-40"
          >
            <Plus className="h-4 w-4" /> Add demo player
          </button>
        )}
        {isHost && (
          <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-400">
            <Bot className="mt-0.5 h-3 w-3 shrink-0" />
            Demo players are simulated on this device and labelled as demo — never shown as connected customers.
            {game.demoNote ? ` ${game.demoNote}` : ""}
          </p>
        )}
      </div>

      <div className="rounded-2xl bg-cream-100 p-3.5 text-[11px] font-medium leading-relaxed text-ink-600">
        <span className="font-extrabold">Scoring: </span>
        {game.scoring}
      </div>

      {isHost ? (
        <div className="flex flex-col gap-2 pb-4">
          <button
            type="button"
            className="btn-primary w-full py-3.5 text-[15px]"
            disabled={!enough}
            onClick={startGame}
          >
            <Play className="h-4 w-4" /> Start game
          </button>
          {!enough && (
            <p className="text-center text-[11px] font-semibold text-ink-500">
              Add {game.players.min - room.players.length} more player{game.players.min - room.players.length === 1 ? "" : "s"} to start.
            </p>
          )}
          <button type="button" className="btn-ghost py-2.5 text-xs text-coral-600" onClick={closeRoom}>
            <LogOut className="h-3.5 w-3.5" /> End room
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 pb-4">
          <button
            type="button"
            className={me?.ready ? "btn-outline w-full py-3" : "btn-primary w-full py-3"}
            onClick={() => setReady(!me?.ready)}
          >
            <UserPlus className="h-4 w-4" /> {me?.ready ? "I'm ready — waiting for the host" : "I'm ready"}
          </button>
          <button type="button" className="btn-ghost py-2.5 text-xs text-coral-600" onClick={leave}>
            <LogOut className="h-3.5 w-3.5" /> Leave room
          </button>
        </div>
      )}
    </div>
  );
}
