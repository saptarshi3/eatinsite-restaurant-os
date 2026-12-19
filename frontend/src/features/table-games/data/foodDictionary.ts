/**
 * Local food dictionary for Food Word Battle. No network or dictionary API is
 * used — validation is entirely offline. Extend the list to add accepted terms.
 */
const TERMS = [
  // A
  "aloo paratha", "aloo tikki", "aloo gobi", "aloo matar", "apple pie", "appam", "avial",
  "american chop suey", "afghani chicken", "arancini", "avocado toast", "aam panna",
  "anchovy toast", "aloo chaat", "andhra chicken curry",
  // B
  "biryani", "butter naan", "butter chicken", "bhindi masala", "bagel", "burrito",
  "brownie", "bruschetta", "baingan bharta", "banana bread", "bhel puri", "burger",
  "buttermilk", "baked beans", "bhajiya", "bisi bele bath", "bhatura", "basundi",
  "bele puri", "bombay sandwich", "butter roti", "banana chips",
  // C
  "chicken curry", "chole bhature", "chaat", "chow mein", "cheesecake", "croissant",
  "cake", "chilli paneer", "cauliflower rice", "corn soup", "custard", "chutney",
  "cookie", "crepe", "chicken tikka", "cabbage roll", "chicken biryani", "chikki",
  "cold coffee", "chicken 65", "curd rice", "cutlet",
  // D
  "dal makhani", "dosa", "dum aloo", "dahi vada", "dhokla", "donut", "dumplings",
  "date pudding", "dal tadka", "dak bungalow chicken", "dal fry", "dahi puri",
  "dry fruit ladoo", "double ka meetha",
  // E
  "egg curry", "egg roll", "enchilada", "espresso", "eclair", "egg biryani",
  "edamame", "elaichi chai", "egg noodles", "empanada", "egg bhurji",
  // F
  "fish curry", "fried rice", "falafel", "fajita", "focaccia", "french fries",
  "fruit salad", "fish finger", "fudge", "filter coffee", "foxtail millet upma",
  "fried chicken", "fruit custard", "frankie",
  // G
  "gulab jamun", "garlic naan", "ghee rice", "gobi manchurian", "gnocchi",
  "greek salad", "gajar halwa", "granola", "green curry", "guacamole",
  "ginger tea", "gatte ki sabzi", "ghee podi idli",
  // H
  "haleem", "hummus", "hakka noodles", "honey chilli potato", "hot chocolate",
  "halwa", "hash brown", "herbal tea", "hyderabadi biryani", "honey toast",
  "hariyali chicken",
  // I
  "idli", "ice cream", "italian pasta", "iced tea", "idiyappam", "imarti",
  "irani chai", "ice popsicle", "italian sandwich",
  // J
  "jeera rice", "jalebi", "jambalaya", "jackfruit curry", "jalapeno poppers",
  "japanese ramen", "juice", "jowar roti", "jungli chicken",
  // K
  "kadhi", "kebab", "kheer", "khichdi", "kulfi", "kathi roll", "kofta curry",
  "kimchi", "kachori", "kashmiri pulao", "korma", "kidney bean curry",
  "kadhi pakora", "khaman", "khandvi", "kulcha", "kesar kulfi",
  // L
  "lemon rice", "lassi", "lasagna", "ladoo", "lemonade", "lettuce wrap",
  "lamb chops", "laccha paratha", "lime soda", "lemon cake", "lucknowi biryani",
  // M
  "masala dosa", "mutton biryani", "masala chaas", "manchurian", "momos",
  "muffin", "milkshake", "mushroom curry", "matar paneer", "misal pav",
  "mango lassi", "mojito", "moong dal", "mac and cheese", "masala chai",
  "malai kofta", "methi paratha", "mango kulfi", "mutton curry",
  // N
  "naan", "noodles", "nihari", "nachos", "nutella toast", "nankhatai",
  "navratan korma", "neer dosa", "noodle soup", "navratan pulao",
  // O
  "onion pakora", "omelette", "orange juice", "olan", "okra fry", "onion rings",
  "oats porridge", "oreo shake", "onion uttapam",
  // P
  "paneer tikka", "paneer roll", "pulao", "pizza", "pasta", "pani puri",
  "paratha", "pav bhaji", "poha", "puri", "pancake", "pesto pasta",
  "pineapple cake", "patties", "pumpkin soup", "papdi chaat", "palak paneer",
  "paneer butter masala", "pav", "pongal", "prawn curry", "papaya salad",
  // Q
  "quesadilla", "quinoa salad", "qorma", "qubani ka meetha", "quick noodles",
  "quinoa khichdi",
  // R
  "rasgulla", "rajma", "roti", "rasam", "raita", "ramen", "ravioli", "risotto",
  "rice kheer", "red velvet cake", "rabri", "rumali roti", "rajma chawal",
  "rum cake", "rasmalai",
  // S
  "samosa", "sushi", "sandwich", "soup", "salad", "sarson ka saag", "sev puri",
  "spring roll", "spaghetti", "shawarma", "smoothie", "sweet potato fries",
  "sago khichdi", "sundal", "shahi paneer", "sambar", "sevai", "sooji halwa",
  "strawberry shake", "sprouts salad",
  // T
  "tandoori roti", "tandoori chicken", "tacos", "tiramisu", "tomato soup",
  "tea", "thali", "tikka", "toast", "tofu stir fry", "tamarind rice",
  "truffle pasta", "thukpa", "tehri", "tawa pulao",
  // U
  "upma", "uttapam", "udon noodles", "ulundu vadai", "ugadi pachadi",
  "usal pav",
  // V
  "veg biryani", "veg pulao", "vada pav", "vermicelli upma", "vanilla milkshake",
  "vegetable soup", "vindaloo", "veg cutlet", "vada", "veg sandwich",
  // W
  "watermelon juice", "waffle", "white sauce pasta", "walnut brownie",
  "wheat halwa", "wrap", "wedding cake", "walnut cake",
  // X
  "xacuti", "xmas cake", "xiao long bao",
  // Y
  "yogurt", "yoghurt parfait", "yam fry", "yellow dal", "yorkshire pudding",
  "yakhni pulao", "yogurt rice",
  // Z
  "zucchini noodles", "zafrani pulao", "zarda rice", "zucchini fritters",
  "zeera rice", "zesty lemon rice",
];

/** Normalised lookup: lowercase, punctuation removed, whitespace collapsed. */
export function normalizeFoodTerm(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const FOOD_DICTIONARY: string[] = Array.from(
  new Set(TERMS.map(normalizeFoodTerm).filter(Boolean))
).sort();

const FOOD_LOOKUP = new Set(FOOD_DICTIONARY);

export function isKnownFood(raw: string): boolean {
  return FOOD_LOOKUP.has(normalizeFoodTerm(raw));
}

/** Last letter used for the chain (spaces and punctuation ignored). */
export function chainLetter(raw: string): string {
  const clean = normalizeFoodTerm(raw).replace(/\s/g, "");
  return clean ? clean[clean.length - 1].toUpperCase() : "";
}

export function termsStartingWith(letter: string): string[] {
  const l = letter.toLowerCase();
  return FOOD_DICTIONARY.filter((t) => t.startsWith(l));
}

/**
 * Choose a letter that still has unused words. Deterministic given the used list.
 */
export function pickPlayableLetter(used: string[], preferred?: string): string {
  if (preferred) {
    const l = preferred.toUpperCase();
    if (termsStartingWith(l).some((t) => !used.includes(t))) return l;
  }
  for (let c = 65; c <= 90; c++) {
    const l = String.fromCharCode(c);
    if (termsStartingWith(l).some((t) => !used.includes(t))) return l;
  }
  return "A";
}

export const FOOD_TERM_COUNT = FOOD_DICTIONARY.length;
