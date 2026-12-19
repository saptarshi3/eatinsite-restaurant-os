import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowRight, CalendarClock, X } from "lucide-react";
import { EmptyState } from "@/components/common/ui";
import { useStore } from "@/store/useStore";
import type { GameMode, GameAction } from "../types";
import { gameById } from "../data/gameRegistry";
import { gameActors, simulateDemoAction } from "../engine";
import { GameShell, OrderReadyNotice } from "../components/GameShell";
import { GameModeSelector } from "../components/GameModeSelector";
import { PlayerSetup } from "../components/PlayerSetup";
import { GameLobby } from "../components/GameLobby";
import { GameResults } from "../components/GameResults";
import { GameExitDialog } from "../components/GameExitDialog";
import { useGameStore } from "../state/gameStore";
import { TableVotesGame } from "../games/table-votes/TableVotesGame";
import { GuessTheDishGame } from "../games/guess-the-dish/GuessTheDishGame";
import { DrawAndGuessGame } from "../games/draw-and-guess/DrawAndGuessGame";
import { FoodWordBattleGame } from "../games/food-word-battle/FoodWordBattleGame";

export default function GameFlowPage() {
  const { tableCode = "T08", gameId } = useParams();
  const nav = useNavigate();
  const definition = gameById(gameId);

  const init = useGameStore((s) => s.init);
  const room = useGameStore((s) => s.room);
  const role = useGameStore((s) => s.role);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const error = useGameStore((s) => s.error);
  const clearError = useGameStore((s) => s.clearError);
  const dispatch = useGameStore((s) => s.dispatch);
  const startPass = useGameStore((s) => s.startPass);
  const createDemoRoom = useGameStore((s) => s.createDemoRoom);
  const playAgain = useGameStore((s) => s.playAgain);
  const leave = useGameStore((s) => s.leave);
  const closeRoom = useGameStore((s) => s.closeRoom);

  const orders = useStore((s) => s.orders);
  const [mode, setMode] = useState<GameMode | null>(null);
  const [exitOpen, setExitOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    clearError();
    return () => clearError();
  }, [clearError, gameId]);

  useEffect(() => {
    const sync = () => setNow(Date.now());
    const id = window.setInterval(sync, 500);
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", sync);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", sync);
    };
  }, []);

  const hasOrder = orders.some((o) => o.tableId === tableCode);
  const isHost = role === "host";
  const live = room && room.gameId === gameId && room.tableCode === tableCode ? room : null;
  const conflictingRoom = room && !live ? room : null;

  /* One authoritative deadline per round. The host ends the round; guests may
     relay an already-expired deadline so a hidden host tab cannot stall play. */
  useEffect(() => {
    if (!live?.state?.deadline) return;
    const deadline = live.state.deadline + (isHost ? 0 : 250);
    const token = live.state.timerToken;
    const expire = () => {
      if (Date.now() < deadline) return;
      const current = useGameStore.getState().room;
      if (!current?.state || current.state.timerToken !== token) return;
      dispatch({ type: "TIME_UP", token, playerId: isHost ? current.hostId : myPlayerId ?? current.hostId });
    };
    const delay = Math.max(0, deadline - Date.now()) + 25;
    const timer = window.setTimeout(expire, delay);
    // Safety net for tabs whose timers were throttled in the background.
    const safety = window.setInterval(expire, 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") expire();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", expire);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(safety);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", expire);
    };
  }, [live?.state?.deadline, live?.state?.timerToken, isHost, dispatch, live, myPlayerId]);

  /* Simulated participants act only on the host tab, one turn at a time. */
  useEffect(() => {
    if (!live || !isHost || live.mode !== "room" || live.phase !== "playing" || !live.state) return;
    const demoActors = gameActors(live.state).filter(
      (id) => live.players.find((p) => p.id === id)?.isDemo
    );
    if (!demoActors.length) return;
    const timers = demoActors.map((actorId, index) =>
      window.setTimeout(
        () => {
          const current = useGameStore.getState().room;
          if (!current || current.phase !== "playing" || !current.state) return;
          if (!gameActors(current.state).includes(actorId)) return;
          const action: GameAction | null = simulateDemoAction(current.state, actorId, Date.now());
          if (action) useGameStore.getState().dispatch(action);
        },
        1500 + index * 750
      )
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [live, isHost]);

  const step = useMemo(() => {
    if (!live) return "Table game";
    if (live.phase === "lobby") return "Lobby";
    if (live.phase === "results") return "Final whistle";
    return live.mode === "pass" ? "Pass the phone" : "Room game";
  }, [live]);

  const goToOrder = () => nav(`/guest/t/${tableCode}/orders`);
  const goToHub = () => nav(`/guest/t/${tableCode}/games`);

  const chooseAnother = () => {
    if (live && isHost) closeRoom();
    else if (live) leave();
    setExitOpen(false);
    goToHub();
  };

  const leaveRoom = () => {
    if (isHost) closeRoom();
    else leave();
    setExitOpen(false);
    goToHub();
  };

  if (!definition) {
    return (
      <div className="mx-auto max-w-[430px] px-5 py-10">
        <EmptyState
          title="Game not found"
          note="That game does not exist. Pick one from the game hub."
          action={
            <Link to={`/guest/t/${tableCode}/games`} className="btn-primary">
              Open the game hub
            </Link>
          }
        />
      </div>
    );
  }

  if (!hasOrder) {
    return (
      <GameShell tableCode={tableCode} definition={definition} onExit={() => nav(`/guest/t/${tableCode}`)}>
        <div className="mt-6">
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="Games unlock after your first order"
            note="Place an order and Table Games appear on the order confirmation screen."
            action={
              <Link to={`/guest/t/${tableCode}`} className="btn-primary">
                Browse the menu
              </Link>
            }
          />
        </div>
      </GameShell>
    );
  }

  if (conflictingRoom) {
    const other = gameById(conflictingRoom.gameId);
    return (
      <GameShell
        tableCode={tableCode}
        definition={definition}
        onExit={() => {
          closeRoom();
          goToHub();
        }}
      >
        <div className="mt-6 rounded-3xl border border-line/80 bg-white p-5 shadow-card">
          <div className="eyebrow">One game at a time</div>
          <h2 className="mt-1 text-xl font-extrabold">
            You're already playing {other?.shortTitle ?? "another table game"}
          </h2>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
            Finish or leave that game before starting a different one. Your order is unaffected.
          </p>
          <button
            type="button"
            className="btn-primary mt-4 w-full py-3"
            onClick={() => nav(`/guest/t/${tableCode}/games/${conflictingRoom.gameId}`)}
          >
            Return to {other?.shortTitle ?? "the game"} <ArrowRight className="h-4 w-4" />
          </button>
          <button type="button" className="btn-ghost mt-2 w-full py-2 text-xs text-coral-600" onClick={leaveRoom}>
            Leave that game
          </button>
        </div>
      </GameShell>
    );
  }

  return (
    <>
      <GameShell
        tableCode={tableCode}
        definition={definition}
        step={step}
        onExit={() => setExitOpen(true)}
        compactHeader={Boolean(live)}
      >
        <OrderReadyNotice tableCode={tableCode} />

        {error && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-coral-50 p-3.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-coral-600" />
            <p className="flex-1 text-[11px] font-semibold leading-relaxed text-coral-600">{error}</p>
            <button type="button" aria-label="Dismiss message" onClick={clearError} className="text-coral-400">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {!live && (
          <div className="mt-3">
            <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
              <h2 className="text-[15px] font-extrabold">{definition.tagline}</h2>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-500">{definition.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold">
                <span className="rounded-full bg-cream-100 px-2 py-1 text-ink-600">
                  {definition.players.min}–{definition.players.max} players
                </span>
                <span className="rounded-full bg-cream-100 px-2 py-1 text-ink-600">{definition.minutes}</span>
                <span className="rounded-full bg-cream-100 px-2 py-1 text-ink-600">{definition.rounds}</span>
              </div>
            </div>

            <h2 className="mt-5 text-base font-extrabold">How do you want to play?</h2>
            <p className="mt-0.5 text-[11px] text-ink-500">You can switch modes next time — your order stays open.</p>
            <div className="mt-3">
              <GameModeSelector game={definition} onChoose={setMode} />
            </div>

            {mode && (
              <div className="mt-4">
                <PlayerSetup
                  game={definition}
                  mode={mode}
                  onBack={() => setMode(null)}
                  onStartPass={(names) => {
                    const ok = startPass(definition.id, tableCode, names);
                    if (ok) setMode(null);
                  }}
                  onCreateRoom={(hostName) => createDemoRoom(definition.id, tableCode, hostName)}
                />
              </div>
            )}

            <div className="mt-5 rounded-2xl bg-cream-100 p-4">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink-400">Scoring</div>
              <p className="mt-1 text-[11px] font-medium leading-relaxed text-ink-600">{definition.scoring}</p>
            </div>
          </div>
        )}

        {live && live.phase === "lobby" && myPlayerId && (
          <div className="mt-3">
            <GameLobby room={live} game={definition} isHost={isHost} myPlayerId={myPlayerId} />
            <button
              type="button"
              onClick={() => {
                setMode(null);
                if (isHost) closeRoom();
                else leave();
              }}
              className="mt-2 w-full py-2 text-[11px] font-bold text-ink-400"
            >
              Cancel and go back
            </button>
          </div>
        )}

        {live && live.phase === "playing" && myPlayerId && live.state && (
          <div className="mt-3">
            {live.state.kind === "table-votes" && (
              <TableVotesGame
                room={live}
                game={definition}
                myPlayerId={myPlayerId}
                isHost={isHost}
                now={now}
                dispatch={dispatch}
              />
            )}
            {live.state.kind === "guess-the-dish" && (
              <GuessTheDishGame
                room={live}
                game={definition}
                myPlayerId={myPlayerId}
                isHost={isHost}
                now={now}
                dispatch={dispatch}
              />
            )}
            {live.state.kind === "draw-and-guess" && (
              <DrawAndGuessGame
                room={live}
                game={definition}
                myPlayerId={myPlayerId}
                isHost={isHost}
                now={now}
                dispatch={dispatch}
              />
            )}
            {live.state.kind === "food-word-battle" && (
              <FoodWordBattleGame
                room={live}
                game={definition}
                myPlayerId={myPlayerId}
                isHost={isHost}
                now={now}
                dispatch={dispatch}
              />
            )}
          </div>
        )}

        {live && live.phase === "results" && (
          <div className="mt-3">
            <GameResults
              room={live}
              game={definition}
              isHost={isHost}
              onPlayAgain={playAgain}
              onChooseGame={chooseAnother}
              onReturnToOrder={goToOrder}
            />
          </div>
        )}
      </GameShell>

      <GameExitDialog
        open={exitOpen}
        onClose={() => setExitOpen(false)}
        onReturnToOrder={() => {
          setExitOpen(false);
          goToOrder();
        }}
        onChangeGame={chooseAnother}
        onLeave={leaveRoom}
        canLeave={Boolean(live)}
      />
    </>
  );
}
