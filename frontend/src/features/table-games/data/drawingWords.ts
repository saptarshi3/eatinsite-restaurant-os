export type WordDifficulty = "easy" | "medium" | "hard";

export interface DrawingWord {
  word: string;
  difficulty: WordDifficulty;
}

/** Food-and-restaurant themed words for Draw & Guess. 60 words. */
export const DRAWING_WORDS: DrawingWord[] = [
  { word: "Biryani", difficulty: "medium" },
  { word: "Pizza", difficulty: "easy" },
  { word: "Burger", difficulty: "easy" },
  { word: "Dosa", difficulty: "easy" },
  { word: "Samosa", difficulty: "easy" },
  { word: "Ice cream", difficulty: "easy" },
  { word: "Chef", difficulty: "easy" },
  { word: "Restaurant", difficulty: "medium" },
  { word: "Noodles", difficulty: "easy" },
  { word: "Cake", difficulty: "easy" },
  { word: "Paratha", difficulty: "medium" },
  { word: "Pani puri", difficulty: "medium" },
  { word: "Tea cup", difficulty: "easy" },
  { word: "Waiter", difficulty: "medium" },
  { word: "Kulfi", difficulty: "medium" },
  { word: "Idli", difficulty: "easy" },
  { word: "Tandoor", difficulty: "hard" },
  { word: "Chopsticks", difficulty: "medium" },
  { word: "Watermelon", difficulty: "easy" },
  { word: "Coffee", difficulty: "easy" },
  { word: "Menu card", difficulty: "medium" },
  { word: "Spoon", difficulty: "easy" },
  { word: "Fork", difficulty: "easy" },
  { word: "Plate", difficulty: "easy" },
  { word: "Chilli", difficulty: "easy" },
  { word: "Pineapple", difficulty: "easy" },
  { word: "Bowl", difficulty: "easy" },
  { word: "Bottle", difficulty: "easy" },
  { word: "Sandwich", difficulty: "easy" },
  { word: "Pancake", difficulty: "medium" },
  { word: "Donut", difficulty: "easy" },
  { word: "Sushi", difficulty: "medium" },
  { word: "Jalebi", difficulty: "hard" },
  { word: "Ladle", difficulty: "medium" },
  { word: "Cheese", difficulty: "easy" },
  { word: "Mango", difficulty: "easy" },
  { word: "Banana", difficulty: "easy" },
  { word: "Coconut", difficulty: "medium" },
  { word: "Birthday cake", difficulty: "medium" },
  { word: "Ice bucket", difficulty: "hard" },
  { word: "Napkin", difficulty: "medium" },
  { word: "Straw", difficulty: "easy" },
  { word: "Apron", difficulty: "medium" },
  { word: "Pressure cooker", difficulty: "hard" },
  { word: "Frying pan", difficulty: "medium" },
  { word: "Rolling pin", difficulty: "hard" },
  { word: "Oven", difficulty: "easy" },
  { word: "Cash counter", difficulty: "hard" },
  { word: "Table lamp", difficulty: "medium" },
  { word: "Dinner table", difficulty: "medium" },
  { word: "Chair", difficulty: "easy" },
  { word: "Salt shaker", difficulty: "hard" },
  { word: "Ketchup bottle", difficulty: "medium" },
  { word: "Tiffin box", difficulty: "hard" },
  { word: "Grill", difficulty: "medium" },
  { word: "Lemonade", difficulty: "medium" },
  { word: "Popcorn", difficulty: "easy" },
  { word: "Chocolate bar", difficulty: "easy" },
  { word: "Fried egg", difficulty: "easy" },
  { word: "Spaghetti", difficulty: "hard" },
];

/** Pick a word for a turn. Deterministic for a given seed so a room can recover. */
export function pickDrawingWord(seed: number, used: string[] = []): string {
  const pool = DRAWING_WORDS.filter((w) => !used.includes(w.word.toLowerCase()));
  const list = pool.length ? pool : DRAWING_WORDS;
  return list[Math.abs(seed) % list.length].word;
}
