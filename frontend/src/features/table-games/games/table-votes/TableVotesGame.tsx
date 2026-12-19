import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Eye, Lock, Sparkles, Vote } from "lucide-react";
import type { GameAction, GameDefinition, GameRoom, TableVotesState } from "../../types";
import { voteQuestionById } from "../../data/voteQuestions";
import { topVoted, voteTally } from "./engine";
import { GameTimer } from "../../components/GameTimer";
import { PlayerAvatar } from "../../components/PlayerList";
import { ScoreRail } from "../../components/ScoreRail";
import { VOTE_MATCH_POINTS } from "../../engine/scoring";

const TONES: Record<string, string> = {
  green: "bg-mint-100 text-mint-700",
  blue: "bg-blue-50 text-blue-700",
  amber: "bg-amber-50 text-amber-700",
  purple: "bg-violet-50 text-violet-700",
  red: "bg-coral-100 text-coral-600",
  orange: "bg-brand-100 text-brand-700",
};

export function TableVotesGame({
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
  const state = room.state as TableVotesState | null;
  const [handoff, setHandoff] = useState<string | null>(null);
  const [target, setTarget] = useState<string | null>(null);

  const roundKey = state ? `${state.roundIndex}:${state.turnIndex}` : "";

  useEffect(() => {
    setTarget(null);
  }, [roundKey, state?.revealed]);

  const question = useMemo(
    () => (state ? voteQuestionById(state.questionIds[state.roundIndex]) : undefined),
    [state]
  );

  if (!state || !question) return null;

  const players = room.players;
  const myVote = state.votes[myPlayerId];
  const currentTurnId = state.mode === "pass" ? state.order[state.turnIndex] : undefined;
  const currentPlayer = players.find((p) => p.id === currentTurnId);
  const me = players.find((p) => p.id === myPlayerId);
  const counts = voteTally(state);
  const top = topVoted(state);
  const canVote = !state.revealed && (state.mode === "room" ? !myVote : currentTurnId !== undefined);
  const needsHandoff = state.mode === "pass" && !state.revealed && handoff !== roundKey;
  const voterPool = players.filter((p) => p.id !== (state.mode === "pass" ? currentTurnId : myPlayerId));

  const submit = () => {
    if (!target) return;
    dispatch({
      type: "VOTE",
      playerId: state.mode === "pass" ? currentTurnId ?? myPlayerId : myPlayerId,
      targetId: target,
    });
    setTarget(null);
  };

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-ink-700 ring-1 ring-line">
          Question {Math.min(state.roundIndex + 1, state.totalRounds)} of {state.totalRounds}
        </span>
        <GameTimer deadline={state.deadline} now={now} totalMs={45_000} label="Vote" />
      </div>

      <ScoreRail players={players} activeId={state.mode === "pass" ? currentTurnId ?? null : null} />

      <div className={`rounded-3xl p-5 ${TONES[question.tone]}`}>
        <div className="flex items-start justify-between gap-3">
          <span className="text-3xl" aria-hidden>{question.emoji}</span>
          <span className="rounded-full bg-white/70 px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.12em]">
            Secret ballot
          </span>
        </div>
        <h2 className="mt-3 font-display text-[24px] font-semibold leading-[1.2] tracking-[-0.01em]">
          {question.text}
        </h2>
      </div>

      {state.revealed ? (
        <RevealPanel
          state={state}
          players={players}
          isHost={isHost}
          onNext={() => dispatch({ type: "NEXT_VOTES_ROUND", playerId: myPlayerId })}
        />
      ) : needsHandoff ? (
        <div className="rounded-3xl border border-line/80 bg-white p-6 text-center shadow-card">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <Vote className="h-6 w-6" />
          </span>
          <div className="eyebrow mt-4">Pass the phone</div>
          <h3 className="mt-1 text-xl font-extrabold">{currentPlayer?.name ?? "Next player"}'s turn</h3>
          <p className="mx-auto mt-1 max-w-[260px] text-[11px] leading-relaxed text-ink-500">
            Hand the phone over, then tap below. Nobody else should see this ballot.
          </p>
          <button type="button" className="btn-primary mt-4 w-full py-3" onClick={() => setHandoff(roundKey)}>
            <Eye className="h-4 w-4" /> Start voting
          </button>
          <p className="mt-2 text-[10px] text-ink-400">
            {state.votedIds.length} of {players.length} ballots locked
          </p>
        </div>
      ) : state.mode === "room" && myVote ? (
        <div className="rounded-3xl border border-line/80 bg-white p-5 text-center shadow-card">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-mint-100 text-mint-700">
            <Lock className="h-5 w-5" />
          </span>
          <h3 className="mt-3 text-base font-extrabold">Vote locked</h3>
          <p className="mt-1 text-[11px] text-ink-500">
            Waiting for the rest of the table ({state.votedIds.length}/{players.length}). Votes stay private until the reveal.
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {players.map((p) => (
              <span
                key={p.id}
                className={`flex h-7 w-7 items-center justify-center rounded-full text-[9px] font-extrabold ${
                  state.votedIds.includes(p.id) ? "bg-ink-900 text-white" : "bg-cream-100 text-ink-400"
                }`}
                title={p.name}
              >
                {p.initials}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">
              {state.mode === "pass" ? `Choose for ${currentPlayer?.name ?? "this player"}` : "Who is it?"}
            </h3>
            <span className="text-[10px] font-bold text-ink-400">No self-votes</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(state.mode === "pass" ? voterPool : players.filter((p) => p.id !== myPlayerId)).map((p) => {
              const selected = target === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setTarget(p.id)}
                  aria-pressed={selected}
                  className={`flex items-center gap-2 rounded-2xl border-2 p-3 text-left transition ${
                    selected ? "border-brand-500 bg-brand-50" : "border-line bg-white hover:bg-cream-50"
                  }`}
                >
                  <PlayerAvatar player={p} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{p.name.split(" ")[0]}</span>
                  {selected && <span className="h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="btn-primary mt-3 w-full py-3"
            disabled={!target || !canVote}
            onClick={submit}
          >
            <Lock className="h-4 w-4" /> Lock in my vote
          </button>
          {state.mode === "room" && me && (
            <p className="mt-2 text-center text-[10px] text-ink-400">
              You cannot vote for yourself. Votes reveal together.
            </p>
          )}
        </div>
      )}

      <div className="rounded-2xl bg-cream-100 p-3.5 text-[11px] font-medium leading-relaxed text-ink-600">
        <span className="font-extrabold">Scoring: </span>
        {game.scoring} (+{VOTE_MATCH_POINTS} per match)
      </div>
    </div>
  );
}

function RevealPanel({
  state,
  players,
  isHost,
  onNext,
}: {
  state: TableVotesState;
  players: GameRoom["players"];
  isHost: boolean;
  onNext: () => void;
}) {
  const counts = voteTally(state);
  const top = topVoted(state);
  const record = state.history[state.history.length - 1];
  const lastRound = state.roundIndex + 1 >= state.totalRounds;

  const ordered = [...players].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold">The table has spoken</h3>
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-brand-700">
            <Sparkles className="h-3 w-3" /> Revealed
          </span>
        </div>

        <div className="mt-3 flex flex-col gap-2">
          {ordered.map((p) => {
            const count = counts[p.id] ?? 0;
            const isTop = top.ids.includes(p.id);
            const pct = players.length > 1 ? Math.round((count / Math.max(1, Object.keys(state.votes).length)) * 100) : 0;
            return (
              <div key={p.id} className={`rounded-2xl p-2.5 ${isTop ? "bg-brand-50 ring-1 ring-brand-200" : "bg-cream-50"}`}>
                <div className="flex items-center gap-2">
                  <PlayerAvatar player={p} size="sm" />
                  <span className="flex-1 truncate text-[12px] font-bold">{p.name}</span>
                  <span className={`text-[11px] font-extrabold tabular-nums ${isTop ? "text-brand-700" : "text-ink-500"}`}>
                    {count} vote{count === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
                  <div
                    className={`h-full rounded-full ${isTop ? "bg-brand-500" : "bg-ink-300"}`}
                    style={{ width: `${Math.max(pct, count ? 6 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {record && record.matchedIds.length > 0 && (
          <div className="mt-3 rounded-2xl bg-mint-50 p-3">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-mint-700">
              Voted with the table
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {record.matchedIds.map((id) => {
                const p = players.find((x) => x.id === id);
                return (
                  <span key={id} className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-mint-700">
                    {p?.name.split(" ")[0] ?? "Player"} +{VOTE_MATCH_POINTS}
                  </span>
                );
              })}
            </div>
          </div>
        )}
        {top.ids.length > 1 && (
          <p className="mt-2 text-[10px] font-semibold text-ink-400">Tie this round — every top answer counts.</p>
        )}
      </div>

      {isHost ? (
        <button type="button" className="btn-primary w-full py-3.5 text-[15px]" onClick={onNext}>
          {lastRound ? "See final results" : "Next question"} <ArrowRight className="h-4 w-4" />
        </button>
      ) : (
        <p className="rounded-2xl bg-white p-3 text-center text-[11px] font-semibold text-ink-500 ring-1 ring-line/70">
          Waiting for the host to continue…
        </p>
      )}
    </div>
  );
}
