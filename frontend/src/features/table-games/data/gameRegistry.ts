import { MessageCircleHeart, Soup, PenLine, WholeWord } from "lucide-react";
import type { GameDefinition, GameId } from "../types";

export const GAMES: GameDefinition[] = [
  {
    id: "table-votes",
    title: "Who Knows The Table Best?",
    shortTitle: "Table Votes",
    tagline: "Anonymous votes, very public verdicts.",
    description: "Answer playful questions about your table. Everyone votes in secret, then the results land.",
    players: { min: 2, max: 8 },
    minutes: "4–6 min",
    tone: "purple",
    modes: ["pass", "room"],
    scoring: "Vote with the table's most popular answer to earn +50 each round. Ties share the win.",
    rounds: "6 questions",
  },
  {
    id: "guess-the-dish",
    title: "Guess the Dish",
    shortTitle: "Guess the Dish",
    tagline: "Clues, close-ups and four choices.",
    description: "Spot the dish from a clue, a close-up or its ingredients. Faster correct answers score more.",
    players: { min: 2, max: 8 },
    minutes: "5–8 min",
    tone: "amber",
    modes: ["pass", "room"],
    scoring: "Correct answer +100, plus up to +50 for answering quickly. Wrong answers earn 0.",
    rounds: "6 rounds",
  },
  {
    id: "draw-and-guess",
    title: "Draw & Guess",
    shortTitle: "Draw & Guess",
    tagline: "Sixty seconds, one very wobbly biryani.",
    description: "One player draws a secret food word, everyone else guesses. The phone becomes the canvas.",
    players: { min: 2, max: 8 },
    minutes: "6–10 min",
    tone: "green",
    modes: ["pass", "room"],
    scoring: "A correct guess is +100 (+ up to 25 for speed). The drawer gets +50 when someone guesses.",
    rounds: "3 turns",
    demoNote: "Demo players can guess, but never take a drawing turn.",
  },
  {
    id: "food-word-battle",
    title: "Food Word Battle",
    shortTitle: "Food Word Battle",
    tagline: "Biryani. Idli. Ice cream. Your move.",
    description: "Take turns naming dishes that start with the last letter of the previous one. Thirty seconds, no repeats.",
    players: { min: 2, max: 6 },
    minutes: "4–7 min",
    tone: "red",
    modes: ["pass", "room"],
    scoring: "+10 per valid dish, +5 extra for a long one. Miss the timer and the turn passes on.",
    rounds: "3 rounds each",
  },
];

export const GAME_ICONS = {
  "table-votes": MessageCircleHeart,
  "guess-the-dish": Soup,
  "draw-and-guess": PenLine,
  "food-word-battle": WholeWord,
} as const;

export function gameById(id: string | undefined): GameDefinition | undefined {
  return GAMES.find((g) => g.id === id);
}

export function isGameId(id: string | undefined): id is GameId {
  return GAMES.some((g) => g.id === id);
}
