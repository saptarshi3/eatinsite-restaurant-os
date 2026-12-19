export interface VoteQuestion {
  id: string;
  text: string;
  emoji: string;
  tone: "green" | "blue" | "amber" | "purple" | "red" | "orange";
}

/**
 * Lighthearted, family-friendly table questions. No sensitive or embarrassing
 * prompts — these are meant to be read aloud across a dinner table.
 */
export const VOTE_QUESTIONS: VoteQuestion[] = [
  { id: "vq-01", text: "Who takes the longest to decide what to eat?", emoji: "🤔", tone: "amber" },
  { id: "vq-02", text: "Who is most likely to order dessert first?", emoji: "🍨", tone: "purple" },
  { id: "vq-03", text: "Who would order the spiciest dish on the menu?", emoji: "🌶️", tone: "red" },
  { id: "vq-04", text: "Who finishes their food first?", emoji: "⚡", tone: "orange" },
  { id: "vq-05", text: "Who is most likely to ask for one more serving?", emoji: "🍛", tone: "green" },
  { id: "vq-06", text: "Who changes their mind right after ordering?", emoji: "🔁", tone: "blue" },
  { id: "vq-07", text: "Who would share their food with everyone?", emoji: "🤝", tone: "green" },
  { id: "vq-08", text: "Who knows this restaurant's menu best?", emoji: "📖", tone: "amber" },
  { id: "vq-09", text: "Who always wants extra chutney?", emoji: "🥣", tone: "green" },
  { id: "vq-10", text: "Who is most likely to photograph the food?", emoji: "📸", tone: "purple" },
  { id: "vq-11", text: "Who asks the waiter the most questions?", emoji: "🙋", tone: "blue" },
  { id: "vq-12", text: "Who would try a dish they cannot pronounce?", emoji: "🗣️", tone: "orange" },
  { id: "vq-13", text: "Who orders the same thing every single time?", emoji: "🔂", tone: "amber" },
  { id: "vq-14", text: "Who is most likely to suggest ordering 'just one more' starter?", emoji: "🥟", tone: "red" },
  { id: "vq-15", text: "Who would notice if a dish was missing an ingredient?", emoji: "🔍", tone: "blue" },
  { id: "vq-16", text: "Who is the best at splitting the bill fairly?", emoji: "🧾", tone: "green" },
  { id: "vq-17", text: "Who would order a drink before even looking at the menu?", emoji: "🥤", tone: "purple" },
  { id: "vq-18", text: "Who is most likely to become friends with the waiter?", emoji: "😄", tone: "orange" },
  { id: "vq-19", text: "Who always asks for the corner table?", emoji: "🪑", tone: "amber" },
  { id: "vq-20", text: "Who would happily eat the last piece on the plate?", emoji: "🍽️", tone: "red" },
  { id: "vq-21", text: "Who is most likely to recommend this place to a friend?", emoji: "💬", tone: "blue" },
  { id: "vq-22", text: "Who would join a food-eating contest for fun?", emoji: "🏆", tone: "orange" },
  { id: "vq-23", text: "Who is most likely to order for the whole table?", emoji: "✍️", tone: "purple" },
  { id: "vq-24", text: "Who would still be hungry after a full thali?", emoji: "😋", tone: "green" },
  { id: "vq-25", text: "Who makes the best 'what should we order' argument?", emoji: "🎤", tone: "amber" },
];

export const voteQuestionById = (id: string): VoteQuestion | undefined =>
  VOTE_QUESTIONS.find((q) => q.id === id);
