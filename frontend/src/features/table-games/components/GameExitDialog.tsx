import { LogOut, RotateCcw, Shuffle } from "lucide-react";
import { Modal } from "@/components/common/ui";

export function GameExitDialog({
  open,
  onClose,
  onReturnToOrder,
  onChangeGame,
  onLeave,
  canLeave,
}: {
  open: boolean;
  onClose: () => void;
  onReturnToOrder: () => void;
  onChangeGame: () => void;
  onLeave: () => void;
  canLeave: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Leave this game?">
      <p className="text-sm leading-relaxed text-ink-500">
        Your order, bill and table session are not affected. Scores stay with this game room until it closes.
      </p>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" className="btn-primary w-full py-3" onClick={onClose}>
          Keep playing
        </button>
        <button type="button" className="btn-outline w-full py-3" onClick={onReturnToOrder}>
          <RotateCcw className="h-4 w-4" /> Back to my order
        </button>
        <button type="button" className="btn-outline w-full py-3" onClick={onChangeGame}>
          <Shuffle className="h-4 w-4" /> Choose another game
        </button>
        {canLeave && (
          <button type="button" className="btn-ghost w-full py-3 text-coral-600" onClick={onLeave}>
            <LogOut className="h-4 w-4" /> Leave the game room
          </button>
        )}
      </div>
    </Modal>
  );
}
