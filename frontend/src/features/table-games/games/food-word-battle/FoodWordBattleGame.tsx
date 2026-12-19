import { useEffect, useState } from "react";
import { ArrowRight, Check, CornerDownLeft, Send, Timer, X } from "lucide-react";
import type { FoodWordBattleState, GameAction, GameDefinition, GameRoom } from "../../types";
import { GameTimer } from "../../components/GameTimer";
import { PlayerAvatar } from "../../components/PlayerList";
import { ScoreRail } from "../../components/ScoreRail";
import { WORD_TURN_MS, currentWordPlayer } from "./engine";
import { termsStartingWith } from "../../data/foodDictionary";

export function FoodWordBattleGame({
  room,
  game,
  myPlayerId,
  isHost,
  now,
  dispatch,
}: {
  room: GameRoom;
  game: GameDefinition;
  myPlayerId: string;
  isHost: boolean;
  now: number;
  dispatch: (action: GameAction) => void;
}) {
  const state = room.state as FoodWordBattleState | null;
  const [word, setWord] = useState("");
  const [showHints, setShowHints] = useState(false);

  const currentId = state ? currentWordPlayer(state) ?? undefined : undefined;
  const current = room.players.find((p) => p.id === currentId);
  const isRoom = state?.mode === "room";
  const isMyTurn = Boolean(state && currentId && (isRoom ? currentId === myPlayerId : true));

  useEffect(() => {
    setWord("");
    setShowHints(false);
  }, [state?.turnIndex]);

  if (!state) return null;

  const validEntries = state.entries.filter((e) => e.valid);
  const lastEntry = state.entries[state.entries.length - 1];
  const canAnswer = isMyTurn && state.turnIndex < state.totalTurns;

  const submit = () => {
    if (!word.trim() || !currentId) return;
    dispatch({ type: "WORD", playerId: currentId, text: word.trim() });
    setWord("");
  };

  const examples = termsStartingWith(state.letter).slice(0, 4);

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-ink-700 ring-1 ring-line">
          Turn {Math.min(state.turnIndex + 1, state.totalTurns)} of {state.totalTurns}
        </span>
        <GameTimer deadline={state.deadline} now={now} totalMs={WORD_TURN_MS} label="Answer" />
      </div>

      <ScoreRail players={room.players} activeId={currentId ?? null} />

      <div className="relative overflow-hidden rounded-3xl bg-ink-900 p-5 text-white">
        <div className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-brand-500/25 blur-2xl" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-white/50">Next dish starts with</div>
            <div className="mt-1 font-display text-[64px] font-semibold leading-none tracking-[-0.03em]">
              {state.letter}
            </div>
            <p className="mt-2 max-w-[200px] text-[10px] leading-relaxed text-white/60">
              Name a real food or dish beginning with this letter. The next letter is the last letter of your dish.
            </p>
          </div>
          <div className="text-right">
            {current && (
              <span className="inline-flex flex-col items-end gap-1.5">
                <PlayerAvatar player={current} size="md" active />
                <span className="text-[10px] font-bold text-white/70">
                  {isRoom ? (isMyTurn ? "Your turn" : `${current.name.split(" ")[0]}'s turn`) : `${current.name.split(" ")[0]}'s turn`}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>

      {state.letterNotice && (
        <div className="rounded-2xl bg-amber-50 p-3 text-[11px] font-semibold leading-relaxed text-amber-700">
          {state.letterNotice}
        </div>
      )}

      {lastEntry?.valid && (
        <div className="flex items-center gap-2 rounded-2xl bg-mint-50 p-3 text-[11px] font-semibold text-mint-700">
          <Check className="h-4 w-4 shrink-0" />
          <span className="truncate">
            “{lastEntry.word}” accepted — next letter is {state.letter}.
          </span>
        </div>
      )}
      {lastEntry && !lastEntry.valid && (
        <div className="flex items-center gap-2 rounded-2xl bg-coral-50 p-3 text-[11px] font-semibold text-coral-600">
          <Timer className="h-4 w-4 shrink-0" /> Time ran out — the turn moved on.
        </div>
      )}

      {canAnswer ? (
        <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
          <label className="field-label" htmlFor="word-answer">
            {isRoom ? "Your dish" : `${current?.name ?? "Player"}, your dish`}
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-base font-semibold text-brand-600">
                {state.letter}
              </span>
              <input
                id="word-answer"
                className="input pl-9 pr-3 py-3 text-[15px] font-bold uppercase tracking-wide placeholder:font-medium placeholder:normal-case placeholder:tracking-normal"
                placeholder={`${state.letter.toLowerCase()}…`}
                value={word}
                maxLength={40}
                onChange={(e) => setWord(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submit();
                }}
                autoComplete="off"
              />
            </div>
            <button
              type="button"
              className="btn-primary h-12 w-12 shrink-0 rounded-2xl p-0"
              onClick={submit}
              disabled={!word.trim()}
              aria-label="Submit dish"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowHints((v) => !v)}
              className="text-[10px] font-bold text-brand-700"
            >
              {showHints ? "Hide examples" : "Need an idea?"}
            </button>
            <span className="text-[10px] text-ink-400">Duplicates rejected · 30 seconds</span>
          </div>
          {showHints && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {examples.map((term) => (
                <span key={term} className="rounded-full bg-cream-100 px-2 py-1 text-[10px] font-semibold capitalize text-ink-600">
                  {term}
                </span>
              ))}
            </div>
          )}
          {!isRoom && (
            <p className="mt-2 rounded-xl bg-cream-100 px-3 py-2 text-[10px] font-semibold text-ink-500">
              Pass-the-phone: {current?.name ?? "this player"} answers, then hand the phone on.
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-3xl border border-line/80 bg-white p-5 text-center shadow-card">
          {current && <PlayerAvatar player={current} size="lg" active />}
          <div className="mt-3 text-sm font-extrabold">Waiting for {current?.name.split(" ")[0] ?? "the next player"}</div>
          <p className="mt-1 text-[11px] text-ink-500">
            They need a dish starting with “{state.letter}”. The clock is ticking.
          </p>
        </div>
      )}

      {validEntries.length > 0 && (
        <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">The chain so far</h3>
            <span className="text-[10px] font-bold text-ink-400">{validEntries.length} dishes</span>
          </div>
          <ol className="mt-2.5 flex flex-col gap-1.5">
            {[...validEntries].reverse().slice(0, 12).map((entry, index) => {
              const player = room.players.find((p) => p.id === entry.playerId);
              return (
                <li key={`${entry.normalized}-${entry.at}-${index}`} className="flex items-center gap-2 text-[12px]">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cream-100 text-[8px] font-extrabold text-ink-500">
                    {player?.initials ?? "?"}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-bold">{entry.word}</span>
                  <span className="shrink-0 text-[10px] font-bold text-ink-400">+{entry.points}</span>
                  <CornerDownLeft className="h-3 w-3 shrink-0 text-ink-300" />
                </li>
              );
            })}
          </ol>
          {state.used.length > 12 && (
            <p className="mt-2 text-[10px] text-ink-400">Showing the latest 12 of {state.used.length}.</p>
          )}
        </div>
      )}

      {state.entries.some((e) => !e.valid) && (
        <div className="rounded-2xl bg-white p-3.5 ring-1 ring-line/70">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-400">Missed turns</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {state.entries
              .filter((e) => !e.valid)
              .map((e, i) => {
                const player = room.players.find((p) => p.id === e.playerId);
                return (
                  <span key={`${e.playerId}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-coral-50 px-2 py-1 text-[10px] font-bold text-coral-600">
                    {player?.name.split(" ")[0] ?? "Player"} <X className="h-2.5 w-2.5" />
                  </span>
                );
              })}
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-cream-100 p-3.5 text-[11px] font-medium leading-relaxed text-ink-600">
        <span className="font-extrabold">Scoring: </span>
        {game.scoring}
      </div>

      {isHost && state.turnIndex >= state.totalTurns && (
        <p className="flex items-center justify-center gap-1 text-[11px] font-semibold text-ink-500">
          Final turn complete <ArrowRight className="h-3.5 w-3.5" />
        </p>
      )}
    </div>
  );
}
