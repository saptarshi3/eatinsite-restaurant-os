import type { GameTone } from "../types";

export interface DishQuestion {
  id: string;
  /** What the player is asked to identify. */
  prompt: string;
  clue: string;
  emoji: string;
  hue: GameTone;
  format: "photo" | "ingredients" | "closeup" | "preparation" | "menu";
  options: [string, string, string, string];
  answer: number;
  explanation: string;
}

/**
 * Restaurant-themed dish questions. The project has no food photography, so each
 * question also ships a gradient + emoji fallback that matches the existing
 * menu placeholder tiles. Keeping the data local means the game works offline.
 */
export const DISH_QUESTIONS: DishQuestion[] = [
  {
    id: "dq-01", prompt: "Which dish is shown?", clue: "Fragrant long-grain rice layered with vegetables and saffron.",
    emoji: "🍚", hue: "green", format: "photo",
    options: ["Chicken biryani", "Veg biryani", "Fried rice", "Veg pulao"], answer: 1,
    explanation: "Veg biryani is layered with vegetables and saffron, then slow-cooked on dum.",
  },
  {
    id: "dq-02", prompt: "Guess the dish from its ingredients", clue: "Cottage cheese, yoghurt, gram flour, bell peppers, charred in a tandoor.",
    emoji: "🧀", hue: "amber", format: "ingredients",
    options: ["Paneer tikka", "Paneer butter masala", "Malai kofta", "Shahi paneer"], answer: 0,
    explanation: "Paneer tikka is marinated cottage cheese, skewered and charred in the tandoor.",
  },
  {
    id: "dq-03", prompt: "Which dish is being prepared?", clue: "Rice batter spread thin on a hot griddle, filled with spiced potato.",
    emoji: "🥞", hue: "amber", format: "preparation",
    options: ["Uttapam", "Masala dosa", "Appam", "Chilla"], answer: 1,
    explanation: "Masala dosa is a crisp rice crepe wrapped around spiced potato.",
  },
  {
    id: "dq-04", prompt: "Which bread is shown?", clue: "Soft, pillowy, brushed with melted butter, baked against the tandoor wall.",
    emoji: "🫓", hue: "blue", format: "photo",
    options: ["Tandoori roti", "Butter naan", "Laccha paratha", "Bhatura"], answer: 1,
    explanation: "Butter naan is stretched, tandoor-baked and finished with butter.",
  },
  {
    id: "dq-05", prompt: "Identify this dessert", clue: "Golden dumplings soaked in cardamom-scented sugar syrup.",
    emoji: "🍮", hue: "orange", format: "photo",
    options: ["Rasgulla", "Gulab jamun", "Jalebi", "Kheer"], answer: 1,
    explanation: "Gulab jamun are fried milk-solid dumplings served warm in syrup.",
  },
  {
    id: "dq-06", prompt: "What is this drink?", clue: "Chilled, spiced buttermilk with roasted cumin and curry leaves.",
    emoji: "🥛", hue: "purple", format: "menu",
    options: ["Lassi", "Masala chaas", "Buttermilk soda", "Coconut water"], answer: 1,
    explanation: "Masala chaas is spiced buttermilk — cooling and lightly salted.",
  },
  {
    id: "dq-07", prompt: "Guess the dish from the close-up", clue: "Black lentils, slow-simmered overnight with butter and cream.",
    emoji: "🍲", hue: "purple", format: "closeup",
    options: ["Dal makhani", "Dal tadka", "Rajma", "Chana masala"], answer: 0,
    explanation: "Dal makhani gets its depth from a long, slow simmer and a butter finish.",
  },
  {
    id: "dq-08", prompt: "Which dish uses these?", clue: "Basmati rice, cumin seeds, ghee, whole spices.",
    emoji: "🌾", hue: "orange", format: "ingredients",
    options: ["Jeera rice", "Lemon rice", "Curd rice", "Tamarind rice"], answer: 0,
    explanation: "Jeera rice is basmati tossed with cumin tempered in ghee.",
  },
  {
    id: "dq-09", prompt: "Which dish is shown?", clue: "Rice crepe folded over a spiced potato filling, served with sambar.",
    emoji: "🥘", hue: "amber", format: "photo",
    options: ["Dosa", "Idli", "Vada", "Uttapam"], answer: 0,
    explanation: "Dosa is fermented rice-and-lentil batter cooked thin and crisp.",
  },
  {
    id: "dq-10", prompt: "Identify the snack", clue: "Crisp hollow shells filled with potato, chickpeas, tamarind and mint water.",
    emoji: "🥔", hue: "green", format: "menu",
    options: ["Sev puri", "Pani puri", "Dahi puri", "Bhel puri"], answer: 1,
    explanation: "Pani puri is eaten in one bite, filled with spiced water.",
  },
  {
    id: "dq-11", prompt: "Which curry is this?", clue: "Chickpeas in a dark, tangy onion-tomato gravy, served with fried bread.",
    emoji: "🫘", hue: "red", format: "photo",
    options: ["Chole bhature", "Rajma chawal", "Kadhi pakora", "Misal pav"], answer: 0,
    explanation: "Chole bhature pairs spiced chickpeas with puffed fried bread.",
  },
  {
    id: "dq-12", prompt: "Guess the dish from the preparation", clue: "Batter fermented overnight, steamed in small moulds, served with coconut chutney.",
    emoji: "⚪", hue: "blue", format: "preparation",
    options: ["Idli", "Dhokla", "Appam", "Puttu"], answer: 0,
    explanation: "Idli is a steamed fermented rice-and-lentil cake.",
  },
  {
    id: "dq-13", prompt: "Which dish is shown?", clue: "Minced meat or vegetables wrapped in a flaky paratha, rolled tight.",
    emoji: "🌯", hue: "amber", format: "photo",
    options: ["Kathi roll", "Shawarma", "Burrito", "Frankie"], answer: 0,
    explanation: "The Kolkata kathi roll wraps a filling in a flaky paratha.",
  },
  {
    id: "dq-14", prompt: "Identify the dish from its ingredients", clue: "Spinach purée, garlic, ginger, cream, paneer cubes.",
    emoji: "🥬", hue: "green", format: "ingredients",
    options: ["Palak paneer", "Saag aloo", "Methi malai", "Hara bhara kebab"], answer: 0,
    explanation: "Palak paneer is spinach gravy with cubes of cottage cheese.",
  },
  {
    id: "dq-15", prompt: "Which dessert is this?", clue: "Saffron milk, rice, cardamom, slow-cooked until creamy.",
    emoji: "🍚", hue: "orange", format: "closeup",
    options: ["Kheer", "Phirni", "Rabri", "Payasam"], answer: 0,
    explanation: "Kheer is rice pudding simmered with milk and cardamom.",
  },
  {
    id: "dq-16", prompt: "What is this street food?", clue: "Flattened rice, chopped onion, sev, chutneys, tossed together.",
    emoji: "🥗", hue: "green", format: "menu",
    options: ["Bhel puri", "Poha", "Chivda", "Jhal muri"], answer: 0,
    explanation: "Bhel puri is a light, crunchy mix of puffed rice and chutneys.",
  },
  {
    id: "dq-17", prompt: "Which dish is shown?", clue: "Potato patties stuffed with peas, served with chole and chutneys.",
    emoji: "🥔", hue: "amber", format: "photo",
    options: ["Aloo tikki", "Cutlet", "Vada pav", "Batata vada"], answer: 0,
    explanation: "Aloo tikki chaat tops crisp potato patties with chole and chutney.",
  },
  {
    id: "dq-18", prompt: "Guess the drink", clue: "Strong decoction, hot milk, poured back and forth until frothy.",
    emoji: "☕", hue: "orange", format: "preparation",
    options: ["Filter coffee", "Masala chai", "Espresso", "Cold brew"], answer: 0,
    explanation: "South Indian filter coffee is frothed by pouring between vessels.",
  },
  {
    id: "dq-19", prompt: "Which dish is this?", clue: "Hand-pulled noodles wok-tossed with vegetables and soy.",
    emoji: "🍜", hue: "red", format: "photo",
    options: ["Hakka noodles", "Chow mein", "Pad thai", "Ramen"], answer: 0,
    explanation: "Hakka noodles are Indo-Chinese wok-tossed noodles.",
  },
  {
    id: "dq-20", prompt: "Identify the dish from its ingredients", clue: "Gram flour, yoghurt, turmeric, mustard seeds, steamed and cubed.",
    emoji: "🟡", hue: "amber", format: "ingredients",
    options: ["Dhokla", "Khaman", "Khandvi", "Vada"], answer: 1,
    explanation: "Khaman is a soft, spongy steamed gram-flour cake.",
  },
  {
    id: "dq-21", prompt: "Which dish is shown?", clue: "Clarified butter, semolina, sugar, cardamom, garnished with almonds.",
    emoji: "🍯", hue: "amber", format: "closeup",
    options: ["Sooji halwa", "Gajar halwa", "Besan ladoo", "Mysore pak"], answer: 0,
    explanation: "Sooji halwa is semolina roasted in ghee with sugar syrup.",
  },
  {
    id: "dq-22", prompt: "Which dish is on the menu?", clue: "Rice, lentils, vegetables and ghee, cooked together in one pot.",
    emoji: "🍲", hue: "green", format: "menu",
    options: ["Khichdi", "Pulao", "Biryani", "Pongal"], answer: 0,
    explanation: "Khichdi is the comforting one-pot rice-and-lentil dish.",
  },
  {
    id: "dq-23", prompt: "Guess the dessert from the close-up", clue: "Layered pastry, coffee-soaked sponge, mascarpone cream, cocoa.",
    emoji: "🍰", hue: "amber", format: "closeup",
    options: ["Tiramisu", "Opera cake", "Coffee mousse", "Trifle"], answer: 0,
    explanation: "Tiramisu layers coffee-soaked sponge with mascarpone cream.",
  },
  {
    id: "dq-24", prompt: "What is this dish?", clue: "Fermented rice cakes simmered in a spicy coconut curry.",
    emoji: "🥘", hue: "red", format: "photo",
    options: ["Appam stew", "Puttu", "Idiyappam", "Neer dosa"], answer: 0,
    explanation: "Appam with stew is a Kerala favourite — lacy rice hoppers and coconut curry.",
  },
  {
    id: "dq-25", prompt: "Identify the bread", clue: "Layered whole-wheat flatbread, coiled before rolling and pan-fried.",
    emoji: "🫓", hue: "amber", format: "preparation",
    options: ["Laccha paratha", "Rumali roti", "Puri", "Kulcha"], answer: 0,
    explanation: "Laccha paratha is coiled to create flaky layers.",
  },
  {
    id: "dq-26", prompt: "Which dish is shown?", clue: "Rice flattened and pan-fried with peanuts, curry leaves and turmeric.",
    emoji: "🍋", hue: "green", format: "closeup",
    options: ["Poha", "Upma", "Lemon rice", "Sevai"], answer: 0,
    explanation: "Poha is flattened rice, quickly tempered and brightened with lemon.",
  },
  {
    id: "dq-27", prompt: "Guess the dish from the ingredients", clue: "Mushrooms, onions, cream, garlic, thyme.",
    emoji: "🍄", hue: "purple", format: "ingredients",
    options: ["Mushroom stroganoff", "Mushroom curry", "Risotto", "Cream of mushroom soup"], answer: 3,
    explanation: "Cream of mushroom soup blends sautéed mushrooms into a silky base.",
  },
  {
    id: "dq-28", prompt: "Which dish is being prepared?", clue: "Dough stretched by hand, topped with tomato, cheese and basil, baked hot.",
    emoji: "🍕", hue: "red", format: "preparation",
    options: ["Focaccia", "Pizza", "Calzone", "Flatbread"], answer: 1,
    explanation: "Pizza is stretched by hand and baked at high heat.",
  },
  {
    id: "dq-29", prompt: "Which dish is this?", clue: "Chickpea-flour fritters in a tangy yoghurt gravy with rice.",
    emoji: "🥣", hue: "amber", format: "menu",
    options: ["Kadhi pakora", "Dal fry", "Kadhi chawal", "Gatte ki sabzi"], answer: 0,
    explanation: "Kadhi pakora is gram-flour fritters in a yoghurt-based curry.",
  },
  {
    id: "dq-30", prompt: "Identify the drink", clue: "Mango purée blended with yoghurt, cardamom and a little sugar.",
    emoji: "🥭", hue: "orange", format: "photo",
    options: ["Mango lassi", "Mango milkshake", "Aam panna", "Mango smoothie"], answer: 0,
    explanation: "Mango lassi blends ripe mango with whisked yoghurt.",
  },
];

export const dishQuestionById = (id: string): DishQuestion | undefined =>
  DISH_QUESTIONS.find((q) => q.id === id);
