import { useEffect, useState } from "react";
import { ArrowRight, Check, Lightbulb, Timer, X } from "lucide-react";
import type { GameAction, GameDefinition, GameRoom, GuessTheDishState } from "../../types";
import { DISH_QUESTIONS } from "../../data/dishQuestions";
import { GameTimer } from "../../components/GameTimer";
import { ScoreRail } from "../../components/ScoreRail";

const HUE: Record<string, string> = {
  green: "bg-gradient-to-br from-mint-50 to-mint-100",
  blue: "bg-gradient-to-br from-blue-50 to-blue-100",
  amber: "bg-gradient-to-br from-amber-50 to-amber-100",
  purple: "bg-gradient-to-br from-violet-50 to-violet-100",
  red: "bg-gradient-to-br from-coral-50 to-coral-100",
  orange: "bg-gradient-to-br from-brand-50 to-brand-100",
};

const FORMAT_LABEL: Record<string, string> = {
  photo: "Photo clue",
  ingredients: "Ingredients",
  closeup: "Close-up",
  preparation: "How it's made",
  menu: "From the menu",
};

export function GuessTheDishGame({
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
  const state = room.state as GuessTheDishState | null;
  const [picked, setPicked] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const roundKey = state ? `${state.roundIndex}:${state.turnIndex}:${state.revealed}` : "";

  useEffect(() => {
    setPicked(null);
    setConfirming(false);
  }, [roundKey]);

  if (!state) return null;
  const question = DISH_QUESTIONS.find((q) => q.id === state.questionIds[state.roundIndex]);
  if (!question) return null;

  const currentTurnId = state.mode === "pass" ? state.order[state.turnIndex] : undefined;
  const myAnswer = state.answers[state.mode === "pass" ? currentTurnId ?? "" : myPlayerId];
  const currentPlayer = room.players.find((p) => p.id === currentTurnId);
  const alreadyAnswered = state.mode === "pass" ? Boolean(myAnswer) : Boolean(state.answers[myPlayerId]);
  const lastRound = state.roundIndex + 1 >= state.totalRounds;
  const canAnswer = !state.revealed && !alreadyAnswered;
  const activeAnswerId = state.mode === "pass" ? currentTurnId : myPlayerId;

  const submit = (option: number) => {
    if (!canAnswer) return;
    dispatch({ type: "DISH_ANSWER", playerId: activeAnswerId ?? myPlayerId, option });
    setConfirming(false);
    setPicked(null);
  };

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-ink-700 ring-1 ring-line">
          Dish {Math.min(state.roundIndex + 1, state.totalRounds)} of {state.totalRounds}
        </span>
        <GameTimer deadline={state.deadline} now={now} totalMs={state.windowMs} label="Answer" />
      </div>

      <ScoreRail players={room.players} activeId={activeAnswerId ?? null} />

      <div className={`relative overflow-hidden rounded-3xl ${HUE[question.hue]} p-5`}>
        <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/40" />
        <div className="relative">
          <div className="flex items-start justify-between">
            <span className="rounded-full bg-white/70 px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em] text-ink-600">
              {FORMAT_LABEL[question.format]}
            </span>
            <span className="text-5xl" aria-hidden>{question.emoji}</span>
          </div>
          <p className="mt-4 max-w-[290px] text-[13px] font-semibold leading-relaxed text-ink-800">{question.clue}</p>
        </div>
      </div>

      <div>
        <h2 className="text-[17px] font-extrabold tracking-[-0.01em]">{question.prompt}</h2>
        {state.mode === "pass" && !state.revealed && currentPlayer && (
          <p className="mt-0.5 text-[11px] font-semibold text-ink-500">
            {currentPlayer.name}'s answer — pass the phone after choosing.
          </p>
        )}
        {state.mode === "room" && !state.revealed && (
          <p className="mt-0.5 text-[11px] text-ink-500">
            Everyone answers on their own screen. {state.answeredIds.length}/{room.players.length} answered.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2">
        {question.options.map((option, index) => {
          const isCorrect = state.revealed && index === question.answer;
          const isWrongPick = state.revealed && myAnswer?.option === index && index !== question.answer;
          const isPicked = picked === index;
          return (
            <button
              key={option}
              type="button"
              disabled={state.revealed}
              onClick={() => {
                setPicked(index);
                if (state.mode === "room") setConfirming(true);
                else submit(index);
              }}
              className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${
                isCorrect
                  ? "border-mint-500 bg-mint-50"
                  : isWrongPick
                  ? "border-coral-400 bg-coral-50"
                  : isPicked
                  ? "border-brand-500 bg-brand-50"
                  : "border-line bg-white hover:bg-cream-50"
              } ${!canAnswer ? "opacity-70" : ""}`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${
                  isCorrect
                    ? "bg-mint-500 text-white"
                    : isWrongPick
                    ? "bg-coral-500 text-white"
                    : "bg-cream-100 text-ink-500"
                }`}
              >
                {isCorrect ? <Check className="h-3.5 w-3.5" /> : isWrongPick ? <X className="h-3.5 w-3.5" /> : String.fromCharCode(65 + index)}
              </span>
              <span className="min-w-0 flex-1 text-[13px] font-bold leading-snug">{option}</span>
              {isPicked && !state.revealed && <span className="h-2 w-2 rounded-full bg-brand-500" />}
            </button>
          );
        })}
      </div>

      {confirming && picked !== null && !state.revealed && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50 p-3.5">
          <p className="text-[12px] font-semibold text-brand-800">Lock in “{question.options[picked]}”?</p>
          <div className="mt-2 flex gap-2">
            <button type="button" className="btn-primary flex-1 py-2.5 text-[13px]" onClick={() => submit(picked)}>
              Lock answer
            </button>
            <button
              type="button"
              className="btn-outline py-2.5 text-[13px]"
              onClick={() => {
                setPicked(null);
                setConfirming(false);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {!state.revealed && myAnswer && state.mode === "room" && (
        <div className="rounded-2xl bg-white p-4 text-center ring-1 ring-line/70">
          <div className="text-sm font-extrabold">Answer locked</div>
          <p className="mt-1 text-[11px] text-ink-500">
            Waiting for the table ({state.answeredIds.length}/{room.players.length}). Answers reveal together.
          </p>
          <div className="mt-2 flex justify-center gap-1.5">
            {room.players.map((p) => (
              <span
                key={p.id}
                className={`h-2 w-2 rounded-full ${state.answeredIds.includes(p.id) ? "bg-mint-500" : "bg-cream-300"}`}
                title={p.name}
              />
            ))}
          </div>
        </div>
      )}

      {!state.revealed && state.mode === "pass" && myAnswer && (
        <div className="rounded-2xl bg-white p-3.5 text-center ring-1 ring-line/70">
          <p className="text-[11px] font-semibold text-ink-500">
            Pass the phone to the next player. {state.answeredIds.length}/{room.players.length} answered.
          </p>
        </div>
      )}

      {state.revealed && (
        <>
          <div className="rounded-2xl bg-white p-4 ring-1 ring-line/70">
            <div className="flex items-start gap-2.5">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div>
                <div className="text-[12px] font-extrabold">The answer is {question.options[question.answer]}.</div>
                <p className="mt-1 text-[11px] leading-relaxed text-ink-500">{question.explanation}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {room.players.map((p) => {
                const answer = state.answers[p.id];
                const correct = answer?.option === question.answer;
                return (
                  <span
                    key={p.id}
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold ${
                      correct ? "bg-mint-50 text-mint-700" : answer ? "bg-coral-50 text-coral-600" : "bg-cream-100 text-ink-400"
                    }`}
                  >
                    {p.initials}
                    {correct ? <Check className="h-3 w-3" /> : answer ? <X className="h-3 w-3" /> : <Timer className="h-3 w-3" />}
                  </span>
                );
              })}
            </div>
          </div>

          {isHost ? (
            <button
              type="button"
              className="btn-primary w-full py-3.5 text-[15px]"
              onClick={() => dispatch({ type: "NEXT_DISH_ROUND", playerId: myPlayerId })}
            >
              {lastRound ? "See final results" : "Next dish"} <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <p className="rounded-2xl bg-white p-3 text-center text-[11px] font-semibold text-ink-500 ring-1 ring-line/70">
              Waiting for the host to continue…
            </p>
          )}
        </>
      )}

      <div className="rounded-2xl bg-cream-100 p-3.5 text-[11px] font-medium leading-relaxed text-ink-600">
        <span className="font-extrabold">Scoring: </span>
        {game.scoring}
      </div>

      <p className="flex items-center justify-center gap-1 text-[10px] text-ink-400">
        <Timer className="h-3 w-3" /> One answer per player per dish
      </p>

    </div>
  );
}
