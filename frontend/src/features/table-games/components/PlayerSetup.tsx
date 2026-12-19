import { useState } from "react";
import { Plus, Trash2, ArrowLeft, Users } from "lucide-react";
import type { GameDefinition, GameMode } from "../types";
import { initialsFor } from "../engine/ids";
import { toneForPlayer } from "./PlayerList";

export function PlayerSetup({
  game,
  mode,
  onBack,
  onStartPass,
  onCreateRoom,
}: {
  game: GameDefinition;
  mode: GameMode;
  onBack: () => void;
  onStartPass: (names: string[]) => void;
  onCreateRoom: (hostName: string) => void;
}) {
  const [names, setNames] = useState<string[]>(["", ""]);
  const [hostName, setHostName] = useState("");
  const [touched, setTouched] = useState(false);

  const filled = names.map((n) => n.trim()).filter(Boolean);
  const tooFew = filled.length < game.players.min;

  if (mode === "room") {
    return (
      <div>
        <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-ink-600">
          <ArrowLeft className="h-3.5 w-3.5" /> Change mode
        </button>
        <div className="rounded-3xl border border-line/80 bg-white p-5 shadow-card">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <Users className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-lg font-extrabold">Create a room</h2>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
            You will get a six-character code. Everyone else joins from their own tab on this device.
          </p>
          <label className="mt-4 block field-label" htmlFor="host-name">
            Your name
          </label>
          <input
            id="host-name"
            className="input mt-1.5"
            placeholder="e.g. Riya"
            value={hostName}
            maxLength={20}
            onChange={(e) => setHostName(e.target.value)}
          />
          <button
            type="button"
            className="btn-primary mt-4 w-full py-3.5 text-[15px]"
            disabled={!hostName.trim()}
            onClick={() => onCreateRoom(hostName.trim())}
          >
            Create room & invite
          </button>
        </div>
        <p className="mt-3 text-center text-[10px] leading-relaxed text-ink-400">
          Multiplayer preview: players join through separate tabs on this device. Real cross-device play needs the realtime backend.
        </p>
      </div>
    );
  }

  return (
    <div>
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-ink-600">
        <ArrowLeft className="h-3.5 w-3.5" /> Change mode
      </button>

      <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">Who's playing?</h2>
          <span className="text-[11px] font-bold text-ink-400">
            {filled.length}/{game.players.max}
          </span>
        </div>
        <p className="mt-0.5 text-[11px] text-ink-500">Add {game.players.min}–{game.players.max} players, then pass one phone around.</p>

        <div className="mt-4 flex flex-col gap-2.5">
          {names.map((name, index) => {
            const initials = name.trim() ? initialsFor(name) : String(index + 1);
            return (
              <div key={index} className="flex items-center gap-2.5">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                    name.trim() ? toneForPlayer(name) : "bg-cream-100 text-ink-400"
                  }`}
                >
                  {initials}
                </span>
                <input
                  className="input flex-1 py-2.5"
                  placeholder={`Player ${index + 1}`}
                  value={name}
                  maxLength={20}
                  aria-label={`Player ${index + 1} name`}
                  onChange={(e) => {
                    const next = names.slice();
                    next[index] = e.target.value;
                    setNames(next);
                    setTouched(true);
                  }}
                />
                <button
                  type="button"
                  aria-label={`Remove player ${index + 1}`}
                  disabled={names.length <= 2}
                  onClick={() => setNames(names.filter((_, i) => i !== index))}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-ink-400 transition hover:bg-coral-50 hover:text-coral-600 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={names.length >= game.players.max}
          onClick={() => setNames([...names, ""])}
          className="btn-outline mt-3 w-full py-2.5 text-[13px] disabled:opacity-40"
        >
          <Plus className="h-4 w-4" /> Add player
        </button>

        {touched && tooFew && (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700">
            Add at least {game.players.min} names to start.
          </p>
        )}

        <button
          type="button"
          className="btn-primary mt-4 w-full py-3.5 text-[15px]"
          onClick={() => {
            setTouched(true);
            if (!tooFew) onStartPass(filled.slice(0, game.players.max));
          }}
        >
          Start game
        </button>
      </div>

      <div className="mt-3 rounded-2xl bg-cream-100 p-3.5 text-[11px] font-medium leading-relaxed text-ink-600">
        <span className="font-extrabold">How scoring works: </span>
        {game.scoring}
      </div>
    </div>
  );
}
