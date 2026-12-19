import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Eraser, Eye, PenLine, Send, Trash2, Undo2 } from "lucide-react";
import type { DrawAndGuessState, GameAction, GameDefinition, GameRoom, Stroke } from "../../types";
import { GameTimer } from "../../components/GameTimer";
import { PlayerAvatar } from "../../components/PlayerList";
import { ScoreRail } from "../../components/ScoreRail";
import { BRUSH_COLORS, BRUSH_SIZES, DrawingCanvas } from "./DrawingCanvas";
import { DRAW_WINDOW_MS, currentDrawer, solvedIds } from "./engine";
import { DRAW_DRAWER_POINTS, DRAW_GUESS_POINTS, DRAW_SPEED_BONUS_MAX } from "../../engine/scoring";

export function DrawAndGuessGame({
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
  const state = room.state as DrawAndGuessState | null;
  const [color, setColor] = useState(BRUSH_COLORS[0]);
  const [brushSize, setBrushSize] = useState(BRUSH_SIZES[1]);
  const [eraser, setEraser] = useState(false);
  const [guess, setGuess] = useState("");

  const drawerId = state ? currentDrawer(state) : null;
  const drawer = room.players.find((p) => p.id === drawerId);
  const solved = useMemo(() => (state ? solvedIds(state) : []), [state]);

  const pass = state?.mode === "pass";
  const phase = state?.phase;
  const passGuesserId = state && pass && phase === "guessing" ? state.guessOrder[state.guessTurnIndex] : undefined;
  const passGuesser = room.players.find((p) => p.id === passGuesserId);

  const isDrawer = Boolean(state && (pass ? phase === "drawing" : drawerId === myPlayerId));
  const drawingOpen = phase === "drawing" && !state?.revealed;
  const canDraw = isDrawer && drawingOpen;
  const deviceGuesses = state ? (pass ? phase === "guessing" : !isDrawer) : false;
  const guesserId = pass ? passGuesserId : myPlayerId;
  const guesserSolved = Boolean(guesserId && solved.includes(guesserId));
  const canGuess = Boolean(
    state &&
      !state.revealed &&
      deviceGuesses &&
      !guesserSolved &&
      (pass ? phase === "guessing" && passGuesserId : phase === "drawing")
  );

  useEffect(() => {
    setGuess("");
    setEraser(false);
  }, [state?.turnIndex, state?.phase, state?.guessTurnIndex]);

  if (!state) return null;

  const lastTurn = state.turnIndex + 1 >= state.totalRounds;
  const wordChars = Array.from({ length: state.wordLength });
  const showWord = state.revealed || (isDrawer && phase === "drawing");
  const actorId = drawerId ?? myPlayerId;

  const submitGuess = () => {
    if (!guess.trim() || !guesserId) return;
    dispatch({ type: "GUESS", playerId: guesserId, text: guess.trim() });
    setGuess("");
  };

  const commitStroke = (stroke: Stroke) => {
    dispatch({ type: "STROKE", playerId: actorId, stroke });
  };

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-ink-700 ring-1 ring-line">
          Turn {Math.min(state.turnIndex + 1, state.totalRounds)} of {state.totalRounds}
        </span>
        <GameTimer deadline={state.deadline} now={now} totalMs={DRAW_WINDOW_MS} label={drawingOpen ? "Draw" : "Time"} />
      </div>

      <ScoreRail players={room.players} activeId={drawerId} />

      <div
        className={`flex items-center gap-2.5 rounded-2xl p-3.5 ${
          canDraw ? "bg-brand-50 ring-1 ring-brand-100" : "bg-white ring-1 ring-line/70"
        }`}
      >
        <PlayerAvatar player={drawer ?? { id: "x", name: "Drawer", initials: "?" }} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-extrabold">
            {state.revealed
              ? "Round over"
              : pass
              ? phase === "drawing"
                ? `${drawer?.name ?? "Someone"} is drawing`
                : `Pass the phone to ${passGuesser?.name ?? "the next guesser"}`
              : canDraw
              ? "You're drawing"
              : `${drawer?.name ?? "Someone"} is drawing`}
          </div>
          <div className="text-[10px] text-ink-500">
            {phase === "guessing" && pass ? "Tap done when the guess is in." : "Food and restaurant words only"}
          </div>
        </div>
        {canDraw && !state.revealed && (
          <span className="max-w-[128px] truncate rounded-full bg-ink-900 px-2.5 py-1 text-[11px] font-extrabold text-white">
            {state.word}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Secret word">
        {showWord ? (
          <span className="font-display text-xl font-semibold text-ink-900">{state.word}</span>
        ) : (
          wordChars.map((_, index) => <span key={index} className="h-7 w-5 rounded-md border-b-2 border-ink-300" />)
        )}
      </div>

      <DrawingCanvas
        strokes={state.strokes}
        canDraw={canDraw}
        color={color}
        size={brushSize}
        eraser={eraser}
        onStroke={commitStroke}
      />

      {canDraw && (
        <div className="rounded-2xl border border-line/80 bg-white p-3">
          <div className="flex flex-wrap items-center gap-2">
            {BRUSH_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Brush colour ${c}`}
                aria-pressed={!eraser && color === c}
                onClick={() => {
                  setColor(c);
                  setEraser(false);
                }}
                className={`h-7 w-7 rounded-full ring-2 transition ${
                  !eraser && color === c ? "ring-ink-900 ring-offset-2" : "ring-transparent"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
            <span className="mx-1 h-5 w-px bg-line" />
            {BRUSH_SIZES.map((s) => (
              <button
                key={s}
                type="button"
                aria-label={`Brush size ${s}`}
                aria-pressed={brushSize === s}
                onClick={() => setBrushSize(s)}
                className={`flex h-7 w-7 items-center justify-center rounded-full transition ${
                  brushSize === s ? "bg-ink-900" : "bg-cream-100 hover:bg-cream-200"
                }`}
              >
                <span
                  className={`rounded-full ${brushSize === s ? "bg-white" : "bg-ink-500"}`}
                  style={{ width: s + 3, height: s + 3 }}
                />
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEraser((v) => !v)}
              aria-pressed={eraser}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                eraser ? "bg-ink-900 text-white" : "bg-cream-100 text-ink-700"
              }`}
            >
              <Eraser className="h-3.5 w-3.5" /> Eraser
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "UNDO_STROKE", playerId: actorId })}
              className="inline-flex items-center gap-1.5 rounded-full bg-cream-100 px-3 py-1.5 text-[11px] font-bold text-ink-700"
            >
              <Undo2 className="h-3.5 w-3.5" /> Undo
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "CLEAR_STROKES", playerId: actorId })}
              className="inline-flex items-center gap-1.5 rounded-full bg-cream-100 px-3 py-1.5 text-[11px] font-bold text-ink-700"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear
            </button>
            {pass && drawingOpen && (
              <button
                type="button"
                className="btn-primary ml-auto py-2 text-[11px]"
                onClick={() => dispatch({ type: "DRAW_DONE", playerId: actorId })}
              >
                Done <Check className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {deviceGuesses && !state.revealed && (
        <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
          {pass && phase === "drawing" ? (
            <p className="text-center text-[11px] leading-relaxed text-ink-500">
              Watch the drawing. When the drawer is done, the phone comes round for guesses.
            </p>
          ) : guesserSolved ? (
            <p className="flex items-center justify-center gap-2 text-center text-[12px] font-bold text-mint-700">
              <Check className="h-4 w-4" /> You guessed it. Waiting for the others…
            </p>
          ) : (
            <>
              <div className="flex items-center gap-2">
                {pass && passGuesser && <PlayerAvatar player={passGuesser} size="sm" />}
                <input
                  className="input py-2.5"
                  placeholder={pass ? `${passGuesser?.name ?? "Your"} guess` : "Type your guess"}
                  value={guess}
                  maxLength={40}
                  onChange={(e) => setGuess(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submitGuess();
                  }}
                  disabled={!canGuess}
                  aria-label="Your guess"
                />
                <button
                  type="button"
                  className="btn-primary py-2.5"
                  onClick={submitGuess}
                  disabled={!guess.trim() || !canGuess}
                  aria-label="Submit guess"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-[10px] text-ink-400">
                {pass ? `One guess each. ${passGuesser?.name ?? "This player"} is guessing.` : "One correct guess per player. Spelling is forgiving."}
              </p>
            </>
          )}

          {state.guesses.length > 0 && (
            <div className="mt-3 flex flex-col gap-1">
              {state.guesses.slice(-4).reverse().map((g) => {
                const p = room.players.find((x) => x.id === g.playerId);
                return (
                  <div key={g.id} className="flex items-center gap-2 text-[11px]">
                    <span className="font-bold text-ink-500">{p?.name.split(" ")[0] ?? "Player"}</span>
                    <span className={g.correct ? "font-bold text-mint-700" : "text-ink-600"}>{g.text}</span>
                    {g.correct && <Check className="h-3 w-3 text-mint-700" />}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {canDraw && !state.revealed && solved.length > 0 && (
        <div className="rounded-2xl bg-mint-50 p-3.5 text-[11px] font-semibold text-mint-700">
          {solved.length} player{solved.length === 1 ? "" : "s"} got it. Keep going until the timer ends.
        </div>
      )}

      {state.revealed && (
        <>
          <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-ink-400" />
              <h3 className="text-sm font-extrabold">The word was “{state.word}”</h3>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {room.players.map((p) => {
                const correct = solved.includes(p.id);
                const isDrawerRow = p.id === drawerId;
                return (
                  <span
                    key={p.id}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
                      correct
                        ? "bg-mint-50 text-mint-700"
                        : isDrawerRow
                        ? "bg-brand-50 text-brand-700"
                        : "bg-cream-100 text-ink-400"
                    }`}
                  >
                    {p.initials}
                    {correct ? <Check className="h-3 w-3" /> : isDrawerRow ? <PenLine className="h-3 w-3" /> : null}
                  </span>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-ink-400">
              Correct guess +{DRAW_GUESS_POINTS} plus up to {DRAW_SPEED_BONUS_MAX} for speed. Drawer +{DRAW_DRAWER_POINTS} when
              someone guesses.
            </p>
          </div>

          {isHost ? (
            <button
              type="button"
              className="btn-primary w-full py-3.5 text-[15px]"
              onClick={() => dispatch({ type: "NEXT_DRAW_TURN", playerId: myPlayerId })}
            >
              {lastTurn ? "See final results" : "Next drawer"} <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <p className="rounded-2xl bg-white p-3 text-center text-[11px] font-semibold text-ink-500 ring-1 ring-line/70">
              Waiting for the host to continue…
            </p>
          )}
        </>
      )}

      {!state.revealed && isHost && !pass && drawingOpen && (
        <button
          type="button"
          className="btn-ghost py-2 text-[11px] text-ink-500"
          onClick={() => dispatch({ type: "REVEAL_DRAWING", playerId: myPlayerId })}
        >
          Reveal the word now
        </button>
      )}

      <div className="rounded-2xl bg-cream-100 p-3.5 text-[11px] font-medium leading-relaxed text-ink-600">
        <span className="font-extrabold">Scoring: </span>
        {game.scoring}
      </div>
    </div>
  );
}
