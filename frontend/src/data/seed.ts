import type {
  DiningTable,
  User,
  MenuItem,
  CustomerOrder,
  OrderItem,
  ServiceRequest,
  Bill,
  Payment,
  Activity,
  WeeklySalesPoint,
} from "@/types";

export const RESTAURANT = {
  name: "The Garden Table",
  slug: "the-garden-table",
  city: "Kolkata",
  branch: "Ballygunge",
  address: "17B Ballygunge Place, Kolkata 700019",
  phone: "+91 33 4000 8800",
  brand: "TableFlow",
  tagline: "Contemporary Indian dining · Kolkata",
  description:
    "A contemporary Indian table in Ballygunge, built around the tandoor, slow-simmered gravies and produce from the morning market. Dinner is unhurried; the welcome is warm.",
  gstRate: 0.05,
  inviteCode: "GARDEN-TBL",
  demoOtp: "1234",
  kitchenOpens: "12:00 PM",
  kitchenCloses: "11:30 PM",
  hours: { openMinutes: 12 * 60, closeMinutes: 23 * 60 + 30 },
};

const now = Date.now();
const min = 60_000;

export function seedTables(): DiningTable[] {
  const statuses: Array<[DiningTable["status"], number | null]> = [
    ["OCCUPIED", 4], ["FREE", null], ["OCCUPIED", 2], ["OCCUPIED", 3],
    ["BROWSING", null], ["PAYMENT_PENDING", 4], ["OCCUPIED", 4], ["OCCUPIED", 3],
    ["OCCUPIED", 2], ["FREE", null], ["OCCUPIED", 2], ["FREE", null],
    ["OCCUPIED", 4], ["BROWSING", null], ["RESERVED", null], ["FREE", null],
    ["OCCUPIED", 3], ["FREE", null], ["OCCUPIED", 4], ["FREE", null],
    ["FREE", null], ["OCCUPIED", 2], ["FREE", null], ["FREE", null],
  ];
  const waiters = ["u-riya", "u-meera", "u-aman", "u-kabir", "u-arjun"];
  return statuses.map((s, i) => ({
    id: `T${String(i + 1).padStart(2, "0")}`,
    seats: 4,
    status: s[0],
    guests: s[1],
    waiterId: s[0] === "FREE" || s[0] === "RESERVED" ? null : waiters[i % waiters.length],
    seatedAt: s[0] === "FREE" || s[0] === "RESERVED" ? null : now - (10 + i * 4) * min,
  }));
}

export function seedUsers(): User[] {
  return [
    { id: "u-owner", name: "Arnav Ghosh", role: "owner", phone: "+91 90000 00001", status: "ACTIVE", shift: "DINNER" },
    { id: "u-riya", name: "Riya Sharma", role: "waiter", phone: "+91 98765 11111", status: "ACTIVE", shift: "DINNER" },
    { id: "u-meera", name: "Meera Nair", role: "waiter", phone: "+91 98765 22222", status: "ACTIVE", shift: "DINNER" },
    { id: "u-aman", name: "Aman Verma", role: "waiter", phone: "+91 98765 33333", status: "ACTIVE", shift: "DINNER" },
    { id: "u-kabir", name: "Kabir Roy", role: "waiter", phone: "+91 98765 44444", status: "ACTIVE", shift: "LUNCH" },
    { id: "u-arjun", name: "Arjun Patel", role: "waiter", phone: "+91 98765 55555", status: "ACTIVE", shift: "DINNER" },
    { id: "u-sara", name: "Sara Khan", role: "manager", phone: "+91 98765 66666", status: "ACTIVE", shift: "DINNER" },
    {
      id: "app-1", name: "Rahul Sen", role: "waiter", phone: "+91 98765 43210",
      email: "rahul.sen@example.com", status: "PENDING", docName: "aadhaar-rahul.pdf",
      appliedAt: now - 18 * min,
    },
    {
      id: "app-2", name: "Priya Mondal", role: "waiter", phone: "+91 98220 45678",
      email: "priya.m@example.com", status: "PENDING", docName: "id-priya.jpg",
      appliedAt: now - 42 * min,
    },
    {
      id: "app-3", name: "Amit Das", role: "waiter", phone: "+91 91230 98765",
      email: "amit.das@example.com", status: "PENDING", docName: "voter-amit.pdf",
      appliedAt: now - 65 * min,
    },
  ];
}

export function seedMenu(): MenuItem[] {
  return [
    {
      id: "m-paneer-tikka",
      name: "Paneer Tikka",
      description: "Charred cottage cheese, hung-curd marinade, smoked chilli and mint chutney.",
      longDescription:
        "Our paneer is pressed in-house each morning, then folded through a hung-curd marinade of Kashmiri chilli, ajwain and mustard oil. It finishes over the open tandoor, with a squeeze of lime at the table.",
      category: "Starters & Tandoor",
      price: 340, diet: "VEG", available: true, spice: 1, prepMinutes: 18,
      allergens: ["Dairy"], mayContain: ["Nuts"], ingredients: ["Paneer", "Hung curd", "Kashmiri chilli", "Ajwain", "Mustard oil", "Mint", "Lime"],
      image: "/images/dishes/paneer-tikka.webp", hue: "amber", popular: true, badge: "bestseller",
      tags: ["tandoor", "vegetarian", "smoked"],
      imageCaption: "Charred, smoked, house-spiced",
      variants: [
        { id: "v-regular", label: "Regular · 6 pieces", priceDelta: 340, isFullPrice: true },
        { id: "v-platter", label: "Sharing platter · 10 pieces", priceDelta: 520, isFullPrice: true },
      ],
      addOns: [
        { id: "a-mint", label: "Extra mint chutney", price: 30, group: "sauces" },
        { id: "a-paneer", label: "Extra paneer", price: 90, group: "extras" },
        { id: "a-onion", label: "Pickled onion", price: 20, group: "sides" },
      ],
      addOnRule: { max: 3 },
      pairingIds: ["m-butter-naan", "m-sweet-lassi", "m-gulab-jamun"],
    },
    {
      id: "m-tandoori-chicken",
      name: "Tandoori Chicken",
      description: "Overnight yoghurt marinade, charcoal tandoor, black salt and lemon.",
      longDescription:
        "A full bird, jointed and marinated overnight in yoghurt, ginger, garlic and a house blend of roasted spices. It is cooked hard and fast in the tandoor so the skin chars while the meat stays juicy. Served with mint chutney and pickled onions.",
      category: "Starters & Tandoor",
      price: 460, diet: "NON_VEG", available: true, spice: 1, prepMinutes: 26,
      allergens: ["Dairy"], mayContain: ["Mustard"], ingredients: ["Chicken", "Yoghurt", "Ginger", "Garlic", "Kashmiri chilli", "Garam masala", "Lemon"],
      image: "/images/dishes/tandoori-chicken.jpg", hue: "red", popular: true, badge: "signature",
      tags: ["tandoor", "signature", "charcoal"],
      imageCaption: "From the charcoal tandoor",
      variants: [
        { id: "v-full", label: "Full · 8 pieces", priceDelta: 460, isFullPrice: true },
        { id: "v-half", label: "Half · 4 pieces", priceDelta: 300, isFullPrice: true },
      ],
      addOns: [
        { id: "a-mint", label: "Extra mint chutney", price: 30, group: "sauces" },
        { id: "a-lemon", label: "Lemon butter", price: 30, group: "sauces" },
      ],
      pairingIds: ["m-butter-naan", "m-sweet-lassi", "m-rogan-josh"],
    },
    {
      id: "m-seekh-kebab",
      name: "Seekh Kebab",
      description: "Hand-minced mutton, green chilli, coriander stem and smoked ghee.",
      longDescription:
        "Mutton is minced by hand with green chilli, coriander stem and a little smoked ghee, then pressed onto skewers and finished over charcoal. Rich, fragrant and best eaten with the laccha paratha.",
      category: "Starters & Tandoor",
      price: 420, diet: "NON_VEG", available: true, spice: 2, prepMinutes: 22,
      allergens: ["Dairy"], mayContain: ["Nuts"], ingredients: ["Mutton", "Green chilli", "Coriander", "Ghee", "Garam masala", "Onion"],
      image: "/images/dishes/seekh-kebab.webp", hue: "red", popular: false, badge: null,
      tags: ["tandoor", "charcoal", "spicy"],
      imageCaption: "Hand-minced, charcoal-seared",
      variants: [
        { id: "v-regular", label: "Regular · 4 skewers", priceDelta: 420, isFullPrice: true },
        { id: "v-platter", label: "Platter · 8 skewers", priceDelta: 760, isFullPrice: true },
      ],
      addOns: [
        { id: "a-mint", label: "Extra mint chutney", price: 30, group: "sauces" },
        { id: "a-onion", label: "Pickled onion", price: 20, group: "sides" },
      ],
      pairingIds: ["m-laccha-paratha", "m-sweet-lassi", "m-rogan-josh"],
    },
    {
      id: "m-samosa-chaat",
      name: "Samosa Chaat",
      description: "Crushed samosa, white peas, tamarind, yoghurt and sev.",
      longDescription:
        "A street-side favourite rebuilt for the table: crisp samosas crushed over slow-cooked white peas, with tamarind, mint, whisked yoghurt and a handful of sev. Sweet, sour and hot in the same spoon.",
      category: "Starters & Tandoor",
      price: 240, diet: "VEG", available: true, spice: 1, prepMinutes: 12,
      allergens: ["Gluten", "Dairy"], mayContain: ["Nuts"], ingredients: ["Samosa", "White peas", "Tamarind", "Yoghurt", "Mint", "Sev", "Onion"],
      image: "/images/dishes/samosa-chaat.webp", hue: "amber", popular: false, badge: null,
      tags: ["chaat", "vegetarian", "street-food"],
      imageCaption: "Sweet, sour, hot",
      variants: [],
      addOns: [
        { id: "a-chutney", label: "Extra tamarind chutney", price: 25, group: "sauces" },
        { id: "a-yoghurt", label: "Extra yoghurt", price: 30, group: "sides" },
        { id: "a-sev", label: "Extra sev", price: 20, group: "sides" },
      ],
      addOnRule: { max: 2 },
      pairingIds: ["m-masala-chai", "m-sweet-lassi", "m-paneer-tikka"],
    },
    {
      id: "m-amritsari-fish-tikka",
      name: "Amritsari Fish Tikka",
      description: "Ajwain-cured river fish, gram flour crust, lemon and tartare.",
      longDescription:
        "River fish is cured briefly in ajwain, lime and salt, then wrapped in a light gram-flour crust and fried until crisp. Finished with chaat masala and served with a cool tartare.",
      category: "Starters & Tandoor",
      price: 480, diet: "NON_VEG", available: true, spice: 1, prepMinutes: 20,
      allergens: ["Fish", "Gluten", "Dairy"], mayContain: ["Mustard"], ingredients: ["River fish", "Ajwain", "Gram flour", "Lime", "Chaat masala", "Yoghurt"],
      image: "/images/dishes/amritsari-fish-tikka.jpg", hue: "blue", popular: false, badge: "chef",
      tags: ["fried", "chef-pick", "coastal"],
      imageCaption: "Crisp, bright, coastal",
      variants: [],
      addOns: [
        { id: "a-tartare", label: "Extra tartare", price: 40, group: "sauces" },
        { id: "a-lemon", label: "Lemon wedge", price: 10, group: "sides" },
      ],
      pairingIds: ["m-sweet-lassi", "m-jeera-rice", "m-rogan-josh"],
    },
    {
      id: "m-butter-chicken",
      name: "Butter Chicken",
      description: "Tandoor-roasted chicken, tomato and cashew gravy, cultured butter.",
      longDescription:
        "Chicken is roasted in the tandoor, then folded into a slow-cooked gravy of tomatoes, cashew and cultured butter. Finished with kasuri methi and a little cream. The house signature, and the dish we are proudest to send out.",
      category: "Main Course",
      price: 420, diet: "NON_VEG", available: true, spice: 1, prepMinutes: 24,
      allergens: ["Dairy", "Nuts"], mayContain: ["Gluten"], ingredients: ["Chicken", "Tomato", "Cashew", "Cultured butter", "Cream", "Kasuri methi", "Kashmiri chilli"],
      image: "/images/dishes/butter-chicken.webp", hue: "red", popular: true, badge: "bestseller",
      tags: ["signature", "curry", "tandoor"],
      imageCaption: "The house signature",
      variants: [
        { id: "v-regular", label: "Regular", priceDelta: 420, isFullPrice: true },
        { id: "v-large", label: "Large · serves 3", priceDelta: 560, isFullPrice: true },
      ],
      addOns: [
        { id: "a-gravy", label: "Extra gravy", price: 60, group: "extras" },
        { id: "a-naan", label: "Butter naan", price: 70, group: "sides" },
        { id: "a-chicken", label: "Extra chicken", price: 90, group: "extras" },
      ],
      addOnRule: { max: 2 },
      pairingIds: ["m-butter-naan", "m-jeera-rice", "m-gulab-jamun"],
    },
    {
      id: "m-paneer-lababdar",
      name: "Paneer Lababdar",
      description: "Cottage cheese in a silken tomato, onion and cashew gravy.",
      longDescription:
        "A gentler companion to the butter chicken: paneer folded through a silken gravy of tomato, onion and cashew, finished with ginger juliennes and a little cream. Rich without being heavy.",
      category: "Main Course",
      price: 360, diet: "VEG", available: true, spice: 1, prepMinutes: 20,
      allergens: ["Dairy", "Nuts"], mayContain: ["Gluten"], ingredients: ["Paneer", "Tomato", "Onion", "Cashew", "Cream", "Ginger", "Garam masala"],
      image: "/images/dishes/paneer-lababdar.jpg", hue: "orange", popular: true, badge: "bestseller",
      tags: ["curry", "vegetarian", "creamy"],
      imageCaption: "Silken, gentle, rich",
      variants: [
        { id: "v-regular", label: "Regular", priceDelta: 360, isFullPrice: true },
        { id: "v-large", label: "Large · serves 3", priceDelta: 480, isFullPrice: true },
      ],
      addOns: [
        { id: "a-paneer", label: "Extra paneer", price: 80, group: "extras" },
        { id: "a-naan", label: "Butter naan", price: 70, group: "sides" },
      ],
      pairingIds: ["m-garlic-naan", "m-jeera-rice", "m-gulab-jamun"],
    },
    {
      id: "m-dal-makhani",
      name: "Dal Makhani",
      description: "Black lentils, slow-simmered overnight with butter and cream.",
      longDescription:
        "Whole black urad is soaked overnight and simmered for hours with tomato, ginger and butter until it turns dark and glossy. We finish it with cream and a little smoke. Order it with the butter naan.",
      category: "Main Course",
      price: 290, diet: "VEG", available: true, spice: 1, prepMinutes: 22,
      allergens: ["Dairy"], mayContain: ["Gluten"], ingredients: ["Black urad", "Tomato", "Ginger", "Butter", "Cream", "Garam masala"],
      image: "/images/dishes/dal-makhani.jpg", hue: "purple", popular: true, badge: "signature",
      tags: ["slow-cooked", "vegetarian", "signature"],
      imageCaption: "Overnight, unhurried",
      variants: [
        { id: "v-regular", label: "Regular", priceDelta: 290, isFullPrice: true },
        { id: "v-large", label: "Large · serves 3", priceDelta: 390, isFullPrice: true },
      ],
      addOns: [
        { id: "a-butter", label: "Extra butter", price: 20, group: "extras" },
        { id: "a-rice", label: "Jeera rice", price: 160, group: "sides" },
      ],
      pairingIds: ["m-butter-naan", "m-jeera-rice", "m-paneer-tikka"],
    },
    {
      id: "m-rogan-josh",
      name: "Rogan Josh",
      description: "Kashmiri mutton, ratanjot, fennel and a slow chilli heat.",
      longDescription:
        "Mutton shoulder is braised slowly with Kashmiri chilli, fennel and ratanjot, the spice that gives this dish its deep red colour. The heat builds gently and the gravy is best mopped up with laccha paratha.",
      category: "Main Course",
      price: 480, diet: "NON_VEG", available: true, spice: 2, prepMinutes: 30,
      allergens: ["Dairy"], mayContain: ["Nuts"], ingredients: ["Mutton", "Kashmiri chilli", "Fennel", "Ratanjot", "Yoghurt", "Ginger", "Ghee"],
      image: "/images/dishes/rogan-josh.jpg", hue: "red", popular: true, badge: "signature",
      tags: ["curry", "signature", "kashmiri"],
      imageCaption: "Deep, slow, Kashmiri",
      variants: [
        { id: "v-regular", label: "Regular", priceDelta: 480, isFullPrice: true },
        { id: "v-large", label: "Large · serves 3", priceDelta: 620, isFullPrice: true },
      ],
      addOns: [
        { id: "a-raita", label: "Cucumber raita", price: 50, group: "sides" },
        { id: "a-naan", label: "Butter naan", price: 70, group: "sides" },
      ],
      pairingIds: ["m-laccha-paratha", "m-jeera-rice", "m-gulab-jamun"],
    },
    {
      id: "m-palak-paneer",
      name: "Palak Paneer",
      description: "Spinach, ginger and paneer, finished with a little ghee.",
      longDescription:
        "Spinach is blanched quickly to keep its colour, then ground with ginger and green chilli and finished with ghee. Paneer is folded in at the end so it stays soft. Clean, green and comforting.",
      category: "Main Course",
      price: 340, diet: "VEG", available: true, spice: 1, prepMinutes: 20,
      allergens: ["Dairy"], mayContain: ["Nuts"], ingredients: ["Spinach", "Paneer", "Ginger", "Green chilli", "Ghee", "Cream"],
      image: "/images/dishes/palak-paneer.jpg", hue: "green", popular: false, badge: null,
      tags: ["curry", "vegetarian", "greens"],
      imageCaption: "Green, clean, comforting",
      variants: [],
      addOns: [
        { id: "a-paneer", label: "Extra paneer", price: 80, group: "extras" },
        { id: "a-roti", label: "Tandoori roti", price: 45, group: "sides" },
      ],
      pairingIds: ["m-butter-naan", "m-jeera-rice", "m-masala-chai"],
    },
    {
      id: "m-malai-kofta",
      name: "Malai Kofta",
      description: "Paneer and potato dumplings in a mild saffron cream.",
      longDescription:
        "Soft paneer and potato dumplings, lightly fried and served in a mild saffron and cashew cream. A gentle, aromatic dish for the middle of the table.",
      category: "Main Course",
      price: 360, diet: "VEG", available: true, spice: 0, prepMinutes: 22,
      allergens: ["Dairy", "Nuts", "Gluten"], mayContain: ["Sesame"], ingredients: ["Paneer", "Potato", "Cashew", "Cream", "Saffron", "Cardamom"],
      image: "/images/dishes/malai-kofta.webp", hue: "amber", popular: false, badge: "chef",
      tags: ["curry", "vegetarian", "mild", "chef-pick"],
      imageCaption: "Soft, saffron, gentle",
      variants: [],
      addOns: [
        { id: "a-kofta", label: "Extra kofta", price: 90, group: "extras" },
        { id: "a-naan", label: "Butter naan", price: 70, group: "sides" },
      ],
      pairingIds: ["m-laccha-paratha", "m-jeera-rice", "m-rasmalai"],
    },
    {
      id: "m-chicken-biryani",
      name: "Hyderabadi Chicken Biryani",
      description: "Dum-cooked basmati, saffron, fried onion and chicken.",
      longDescription:
        "Long-grain basmati is layered with marinated chicken, saffron milk and fried onion, then sealed and cooked on dum. The lid comes off at the table. Served with raita and mirchi ka salan.",
      category: "Biryani & Rice",
      price: 460, diet: "NON_VEG", available: true, spice: 2, prepMinutes: 32,
      allergens: ["Dairy"], mayContain: ["Nuts"], ingredients: ["Basmati rice", "Chicken", "Saffron", "Fried onion", "Yoghurt", "Green chilli", "Mint"],
      image: "/images/dishes/chicken-biryani.webp", hue: "amber", popular: true, badge: "bestseller",
      tags: ["dum", "signature", "rice"],
      imageCaption: "Sealed on dum, opened at the table",
      variants: [
        { id: "v-regular", label: "Regular · serves 1–2", priceDelta: 460, isFullPrice: true },
        { id: "v-large", label: "Large · serves 3", priceDelta: 640, isFullPrice: true },
      ],
      addOns: [
        { id: "a-raita", label: "Cucumber raita", price: 50, group: "sides" },
        { id: "a-salan", label: "Mirchi ka salan", price: 40, group: "sides" },
        { id: "a-gravy", label: "Extra gravy", price: 40, group: "extras" },
      ],
      addOnRule: { max: 3 },
      pairingIds: ["m-sweet-lassi", "m-gulab-jamun", "m-paneer-tikka"],
    },
    {
      id: "m-prawn-biryani",
      name: "Prawn Biryani",
      description: "Coastal prawns, curry leaf, coconut and short-grain rice.",
      longDescription:
        "A coastal counterpoint to the chicken biryani: prawns folded through rice with curry leaf, coconut and a little green chilli. Bright, fragrant and not too heavy.",
      category: "Biryani & Rice",
      price: 540, diet: "NON_VEG", available: true, spice: 2, prepMinutes: 34,
      allergens: ["Shellfish", "Dairy"], mayContain: ["Nuts"], ingredients: ["Prawns", "Rice", "Curry leaf", "Coconut", "Green chilli", "Yoghurt"],
      image: "/images/dishes/prawn-biryani.jpg", hue: "orange", popular: false, badge: null,
      tags: ["coastal", "rice", "seafood"],
      imageCaption: "Coastal, bright, fragrant",
      variants: [],
      addOns: [
        { id: "a-raita", label: "Cucumber raita", price: 50, group: "sides" },
        { id: "a-salan", label: "Mirchi ka salan", price: 40, group: "sides" },
      ],
      pairingIds: ["m-sweet-lassi", "m-rasmalai", "m-palak-paneer"],
    },
    {
      id: "m-jeera-rice",
      name: "Jeera Rice",
      description: "Basmati rice tempered with cumin and ghee.",
      longDescription:
        "Basmati rice cooked until separate and fragrant, then tossed with cumin tempered in ghee. The quiet companion to every gravy on the table.",
      category: "Biryani & Rice",
      price: 160, diet: "VEG", available: true, spice: 0, prepMinutes: 12,
      allergens: ["Dairy"], mayContain: [], ingredients: ["Basmati rice", "Cumin", "Ghee", "Bay leaf"],
      image: "/images/dishes/jeera-rice.jpg", hue: "orange", popular: false, badge: null,
      tags: ["rice", "vegetarian", "mild"],
      imageCaption: "Cumin, ghee, basmati",
      variants: [],
      addOns: [{ id: "a-raita", label: "Cucumber raita", price: 50, group: "sides" }],
      pairingIds: ["m-dal-makhani", "m-butter-chicken", "m-rogan-josh"],
    },
    {
      id: "m-butter-naan",
      name: "Butter Naan",
      description: "Tandoor-baked naan, brushed with cultured butter.",
      longDescription:
        "A soft, blistered naan from the tandoor, brushed generously with cultured butter. Best torn and shared while it is still hot.",
      category: "Breads",
      price: 70, diet: "VEG", available: true, spice: 0, prepMinutes: 8,
      allergens: ["Gluten", "Dairy"], mayContain: ["Sesame"], ingredients: ["Flour", "Yoghurt", "Yeast", "Butter", "Salt"],
      image: "/images/dishes/butter-naan.webp", hue: "blue", popular: true, badge: "bestseller",
      tags: ["tandoor", "bread", "vegetarian"],
      imageCaption: "Straight from the tandoor",
      variants: [],
      addOns: [
        { id: "a-butter", label: "Extra butter", price: 20, group: "extras" },
        { id: "a-garlic", label: "Garlic butter", price: 30, group: "sauces" },
      ],
      pairingIds: ["m-butter-chicken", "m-dal-makhani", "m-paneer-lababdar"],
    },
    {
      id: "m-garlic-naan",
      name: "Garlic Naan",
      description: "Naan with roasted garlic, coriander and butter.",
      longDescription:
        "The same soft naan, finished with roasted garlic, coriander and butter. A little more savoury, a little more fragrant.",
      category: "Breads",
      price: 90, diet: "VEG", available: true, spice: 0, prepMinutes: 8,
      allergens: ["Gluten", "Dairy"], mayContain: ["Sesame"], ingredients: ["Flour", "Yoghurt", "Garlic", "Coriander", "Butter"],
      image: "/images/dishes/garlic-naan.jpg", hue: "blue", popular: false, badge: null,
      tags: ["tandoor", "bread", "vegetarian"],
      imageCaption: "Garlic, coriander, butter",
      variants: [],
      addOns: [
        { id: "a-butter", label: "Extra butter", price: 20, group: "extras" },
        { id: "a-cheese", label: "Cheese filling", price: 50, group: "extras" },
      ],
      pairingIds: ["m-paneer-lababdar", "m-dal-makhani", "m-rogan-josh"],
    },
    {
      id: "m-laccha-paratha",
      name: "Laccha Paratha",
      description: "Layered whole-wheat paratha, crisp at the edges.",
      longDescription:
        "Whole-wheat dough layered with ghee, rolled and cooked until crisp at the edges and soft in the middle. Made for mopping up gravy.",
      category: "Breads",
      price: 80, diet: "VEG", available: true, spice: 0, prepMinutes: 10,
      allergens: ["Gluten", "Dairy"], mayContain: ["Sesame"], ingredients: ["Whole-wheat flour", "Ghee", "Salt"],
      image: "/images/dishes/laccha-paratha.jpg", hue: "amber", popular: false, badge: null,
      tags: ["bread", "vegetarian", "tandoor"],
      imageCaption: "Layered, crisp, warm",
      variants: [],
      addOns: [
        { id: "a-butter", label: "Extra butter", price: 20, group: "extras" },
        { id: "a-raita", label: "Cucumber raita", price: 50, group: "sides" },
      ],
      pairingIds: ["m-rogan-josh", "m-palak-paneer", "m-seekh-kebab"],
    },
    {
      id: "m-chilli-garlic-noodles",
      name: "Chilli Garlic Noodles",
      description: "Wok-tossed noodles, roast garlic, chilli and spring onion.",
      longDescription:
        "Noodles tossed hard in a hot wok with roast garlic, dried chilli, soy and spring onion. Smoky, sharp and just enough heat.",
      category: "Chinese",
      price: 280, diet: "VEG", available: true, spice: 2, prepMinutes: 16,
      allergens: ["Gluten", "Soy"], mayContain: ["Sesame"], ingredients: ["Noodles", "Garlic", "Dried chilli", "Soy", "Spring onion", "Sesame oil"],
      image: "/images/dishes/chilli-garlic-noodles.webp", hue: "orange", popular: false, badge: null,
      tags: ["wok", "vegetarian", "spicy"],
      imageCaption: "Smoky wok, sharp garlic",
      variants: [],
      addOns: [
        { id: "a-veg", label: "Extra vegetables", price: 30, group: "extras" },
        { id: "a-garlic", label: "Extra garlic", price: 20, group: "extras" },
      ],
      pairingIds: ["m-chicken-manchurian", "m-masala-chai", "m-paneer-tikka"],
    },
    {
      id: "m-chicken-manchurian",
      name: "Chicken Manchurian",
      description: "Crisp chicken, ginger, soy and a glossy chilli gravy.",
      longDescription:
        "Chicken is lightly battered and fried, then tossed in a glossy gravy of ginger, garlic, soy and green chilli. A little sweet, a little hot, and very good with noodles.",
      category: "Chinese",
      price: 340, diet: "NON_VEG", available: true, spice: 2, prepMinutes: 18,
      allergens: ["Gluten", "Soy"], mayContain: ["Sesame"], ingredients: ["Chicken", "Ginger", "Garlic", "Soy", "Green chilli", "Spring onion"],
      image: "/images/dishes/chicken-manchurian.jpg", hue: "red", popular: false, badge: null,
      tags: ["wok", "spicy"],
      imageCaption: "Glossy, sharp, hot",
      variants: [],
      addOns: [
        { id: "a-gravy", label: "Extra gravy", price: 40, group: "extras" },
        { id: "a-rice", label: "Burnt garlic rice", price: 120, group: "sides" },
      ],
      pairingIds: ["m-chilli-garlic-noodles", "m-masala-chai", "m-samosa-chaat"],
    },
    {
      id: "m-masala-dosa",
      name: "Masala Dosa",
      description: "Crisp rice crepe, potato masala, sambar and coconut chutney.",
      longDescription:
        "A crisp, fermented rice-and-lentil crepe wrapped around soft potato masala, with sambar and coconut chutney on the side. Made to order and best eaten immediately.",
      category: "South Indian",
      price: 240, diet: "VEG", available: true, spice: 1, prepMinutes: 15,
      allergens: [], mayContain: ["Dairy", "Nuts"], ingredients: ["Rice", "Urad dal", "Potato", "Mustard seed", "Curry leaf", "Coconut"],
      image: "/images/dishes/masala-dosa.jpg", hue: "amber", popular: false, badge: null,
      tags: ["south-indian", "vegetarian", "crisp"],
      imageCaption: "Crisp, golden, made to order",
      variants: [],
      addOns: [
        { id: "a-sambar", label: "Extra sambar", price: 30, group: "sides" },
        { id: "a-chutney", label: "Extra coconut chutney", price: 30, group: "sauces" },
        { id: "a-ghee", label: "Extra ghee", price: 20, group: "extras" },
      ],
      addOnRule: { max: 2 },
      pairingIds: ["m-masala-chai", "m-idli-sambar", "m-sweet-lassi"],
    },
    {
      id: "m-idli-sambar",
      name: "Idli Sambar",
      description: "Steamed rice cakes, lentil sambar and coconut chutney.",
      longDescription:
        "Soft, steamed rice cakes served with a warm lentil sambar and fresh coconut chutney. Simple, light and quietly restorative.",
      category: "South Indian",
      price: 180, diet: "VEG", available: true, spice: 1, prepMinutes: 12,
      allergens: [], mayContain: ["Dairy", "Nuts"], ingredients: ["Rice", "Urad dal", "Toor dal", "Tamarind", "Sambar powder", "Coconut"],
      image: "/images/dishes/idli-sambar.webp", hue: "green", popular: false, badge: null,
      tags: ["south-indian", "vegetarian", "steamed"],
      imageCaption: "Steamed, soft, warm",
      variants: [],
      addOns: [
        { id: "a-sambar", label: "Extra sambar", price: 30, group: "sides" },
        { id: "a-chutney", label: "Extra coconut chutney", price: 25, group: "sauces" },
      ],
      pairingIds: ["m-masala-dosa", "m-masala-chai", "m-sweet-lassi"],
    },
    {
      id: "m-gulab-jamun",
      name: "Gulab Jamun",
      description: "Warm milk dumplings, cardamom syrup, pistachio.",
      longDescription:
        "Milk dumplings fried until deep gold and soaked in a warm cardamom syrup. Served two to a plate with pistachio. The kitchen sends them out warm.",
      category: "Desserts",
      price: 160, diet: "VEG", available: true, spice: 0, prepMinutes: 5,
      allergens: ["Dairy", "Gluten"], mayContain: ["Nuts"], ingredients: ["Milk powder", "Flour", "Ghee", "Sugar", "Cardamom", "Pistachio"],
      image: "/images/dishes/gulab-jamun.jpg", hue: "amber", popular: true, badge: "bestseller",
      tags: ["dessert", "vegetarian", "warm"],
      imageCaption: "Warm, syrup-soaked",
      variants: [],
      addOns: [{ id: "a-kulfi", label: "Vanilla kulfi", price: 90, group: "sides" }],
      pairingIds: ["m-masala-chai", "m-kesar-kulfi", "m-butter-chicken"],
    },
    {
      id: "m-kesar-kulfi",
      name: "Kesar Kulfi",
      description: "Slow-reduced milk, saffron and pistachio, served cold.",
      longDescription:
        "Milk is reduced slowly with saffron and cardamom, then frozen in traditional moulds. Dense, cold and gently perfumed.",
      category: "Desserts",
      price: 180, diet: "VEG", available: true, spice: 0, prepMinutes: 5,
      allergens: ["Dairy", "Nuts"], mayContain: ["Gluten"], ingredients: ["Milk", "Saffron", "Cardamom", "Pistachio", "Sugar"],
      image: "/images/dishes/kesar-kulfi.jpg", hue: "amber", popular: false, badge: null,
      tags: ["dessert", "vegetarian", "cold"],
      imageCaption: "Saffron, pistachio, cold",
      variants: [],
      addOns: [{ id: "a-pistachio", label: "Extra pistachio", price: 40, group: "extras" }],
      pairingIds: ["m-gulab-jamun", "m-masala-chai", "m-rasmalai"],
    },
    {
      id: "m-rasmalai",
      name: "Rasmalai",
      description: "Soft paneer discs in saffron milk, chilled.",
      longDescription:
        "Delicate paneer discs poached in sugar syrup, then rested in cold saffron milk with pistachio. Light, floral and cooling.",
      category: "Desserts",
      price: 190, diet: "VEG", available: true, spice: 0, prepMinutes: 5,
      allergens: ["Dairy", "Nuts"], mayContain: ["Gluten"], ingredients: ["Paneer", "Milk", "Saffron", "Cardamom", "Pistachio", "Sugar"],
      image: "/images/dishes/rasmalai.jpg", hue: "blue", popular: false, badge: null,
      tags: ["dessert", "vegetarian", "cold"],
      imageCaption: "Saffron milk, soft paneer",
      variants: [],
      addOns: [{ id: "a-milk", label: "Extra saffron milk", price: 30, group: "extras" }],
      pairingIds: ["m-masala-chai", "m-gulab-jamun", "m-prawn-biryani"],
    },
    {
      id: "m-masala-chai",
      name: "Masala Chai",
      description: "Assam tea, ginger, cardamom and milk.",
      longDescription:
        "A strong Assam blend boiled with ginger, cardamom and milk. Poured hot, the way it is drunk at the stall on the corner.",
      category: "Beverages",
      price: 90, diet: "VEG", available: true, spice: 0, prepMinutes: 6,
      allergens: ["Dairy"], mayContain: ["Nuts"], ingredients: ["Assam tea", "Milk", "Ginger", "Cardamom", "Sugar"],
      image: "/images/dishes/masala-chai.webp", hue: "orange", popular: false, badge: null,
      tags: ["drink", "hot", "vegetarian"],
      imageCaption: "Hot, spiced, strong",
      variants: [],
      addOns: [{ id: "a-ginger", label: "Extra ginger", price: 10, group: "extras" }],
      pairingIds: ["m-samosa-chaat", "m-gulab-jamun", "m-masala-dosa"],
    },
    {
      id: "m-mango-lassi",
      name: "Mango Lassi",
      description: "Alphonso mango, thick yoghurt, cardamom.",
      longDescription:
        "Thick yoghurt blended with Alphonso mango and a little cardamom. Cold, rich and the best answer to a hot curry.",
      category: "Beverages",
      price: 140, diet: "VEG", available: true, spice: 0, prepMinutes: 4,
      allergens: ["Dairy"], mayContain: ["Nuts"], ingredients: ["Mango", "Yoghurt", "Milk", "Cardamom", "Sugar"],
      image: "/images/dishes/mango-lassi.jpg", hue: "amber", popular: false, badge: null,
      tags: ["drink", "cold", "vegetarian"],
      imageCaption: "Alphonso, thick, cold",
      variants: [],
      addOns: [{ id: "a-mango", label: "Extra mango", price: 30, group: "extras" }],
      pairingIds: ["m-chicken-biryani", "m-butter-chicken", "m-samosa-chaat"],
    },
    {
      id: "m-sweet-lassi",
      name: "Sweet Lassi",
      description: "Cultured yoghurt, sugar, rose water.",
      longDescription:
        "Cultured yoghurt whisked until light, sweetened and finished with a little rose water. Served in a chilled glass.",
      category: "Beverages",
      price: 120, diet: "VEG", available: true, spice: 0, prepMinutes: 4,
      allergens: ["Dairy"], mayContain: ["Nuts"], ingredients: ["Yoghurt", "Milk", "Sugar", "Rose water"],
      image: "/images/dishes/sweet-lassi.jpg", hue: "purple", popular: false, badge: null,
      tags: ["drink", "cold", "vegetarian"],
      imageCaption: "Light, cold, floral",
      variants: [],
      addOns: [{ id: "a-rose", label: "Extra rose water", price: 20, group: "extras" }],
      pairingIds: ["m-paneer-tikka", "m-chicken-biryani", "m-gulab-jamun"],
    },
  ];
}

function mkItem(o: Partial<OrderItem> & { name: string; qty: number; unitPrice: number }): OrderItem {
  return {
    id: o.id ?? Math.random().toString(36).slice(2, 9),
    menuItemId: o.menuItemId ?? "m-x",
    name: o.name,
    qty: o.qty,
    unitPrice: o.unitPrice,
    variantLabel: o.variantLabel,
    spice: o.spice,
    addOnLabels: o.addOnLabels ?? [],
    note: o.note,
    status: o.status ?? "NEW",
  };
}

export function seedOrders(): CustomerOrder[] {
  return [
    {
      id: 1038, tableId: "T03", waiterName: "Meera", status: "PREPARING",
      receivedAt: now - 12 * min, startedAt: now - 8 * min, estMinutes: 12, batch: 1,
      items: [
        mkItem({ menuItemId: "m-chicken-curry", name: "Chicken curry", qty: 2, unitPrice: 320, status: "PREPARING" }),
        mkItem({ menuItemId: "m-tandoori-roti", name: "Tandoori roti", qty: 3, unitPrice: 30, status: "PREPARING" }),
      ],
    },
    {
      id: 1039, tableId: "T11", waiterName: "Kabir", status: "PREPARING",
      receivedAt: now - 9 * min, startedAt: now - 5 * min, estMinutes: 7, batch: 1,
      items: [
        mkItem({ menuItemId: "m-dal-makhani", name: "Dal makhani", qty: 1, unitPrice: 240, status: "PREPARING" }),
        mkItem({ menuItemId: "m-jeera-rice", name: "Jeera rice", qty: 2, unitPrice: 120, status: "PREPARING" }),
      ],
    },
    {
      id: 1035, tableId: "T02", waiterName: "Riya", status: "READY",
      receivedAt: now - 16 * min, startedAt: now - 12 * min, readyAt: now - 1 * min, estMinutes: 15, batch: 1,
      items: [
        mkItem({ menuItemId: "m-masala-dosa", name: "Masala dosa", qty: 1, unitPrice: 190, status: "READY" }),
        mkItem({ menuItemId: "m-filter-coffee", name: "Filter coffee", qty: 2, unitPrice: 60, status: "READY" }),
      ],
    },
    {
      id: 1036, tableId: "T06", waiterName: "Aman", status: "READY",
      receivedAt: now - 18 * min, startedAt: now - 14 * min, readyAt: now - 3 * min, estMinutes: 15, batch: 1,
      items: [mkItem({ menuItemId: "m-paneer-roll", name: "Paneer roll", qty: 2, unitPrice: 180, status: "READY" })],
    },
    {
      id: 1041, tableId: "T17", waiterName: "Arjun", status: "SERVED",
      receivedAt: now - 34 * min, servedAt: now - 10 * min, estMinutes: 20, batch: 1,
      items: [mkItem({ menuItemId: "m-gulab-jamun", name: "Gulab jamun", qty: 3, unitPrice: 90, status: "SERVED" })],
    },
  ];
}

export function seedRequests(): ServiceRequest[] {
  return [
    { id: "req-3", tableId: "T11", type: "WATER", message: "Guest asked for water", at: now - 9 * min, status: "ACKNOWLEDGED" },
    { id: "req-4", tableId: "T03", type: "WAITER_CALL", message: "Guest called for help", at: now - 15 * min, status: "RESOLVED" },
  ];
}

export function seedBills(): Bill[] {
  return [
    {
      id: "BILL-1044", tableId: "T12", subtotal: 800, gst: 40, total: 840, status: "PAID",
      method: "Cash", requestedAt: now - 40 * min, paidAt: now - 38 * min,
      lines: [{ name: "Veg biryani", qty: 2, amount: 520 }, { name: "Gulab jamun", qty: 2, amount: 180 }, { name: "Filter coffee", qty: 2, amount: 120 }],
    },
    {
      id: "BILL-1045", tableId: "T19", subtotal: 1190, gst: 60, total: 1250, status: "PAID",
      method: "Card", requestedAt: now - 30 * min, paidAt: now - 28 * min,
      lines: [{ name: "Chicken curry", qty: 2, amount: 640 }, { name: "Butter naan", qty: 4, amount: 180 }, { name: "Paneer tikka", qty: 2, amount: 260 }, { name: "Masala chaas", qty: 2, amount: 100 }],
    },
    {
      id: "BILL-1046", tableId: "T20", subtotal: 514, gst: 26, total: 540, status: "PAID",
      method: "UPI", requestedAt: now - 25 * min, paidAt: now - 23 * min,
      lines: [{ name: "Masala dosa", qty: 2, amount: 380 }, { name: "Filter coffee", qty: 2, amount: 120 }],
    },
  ];
}

export function seedPayments(): Payment[] {
  return [
    { id: "pay-1", billId: "BILL-1044", tableId: "T12", method: "Cash", amount: 840, status: "PAID", at: now - 38 * min },
    { id: "pay-2", billId: "BILL-1045", tableId: "T19", method: "Card", amount: 1250, status: "PAID", at: now - 28 * min },
    { id: "pay-3", billId: "BILL-1046", tableId: "T20", method: "UPI", amount: 540, status: "PAID", at: now - 23 * min },
  ];
}

export function seedActivity(): Activity[] {
  return [
    { id: "act-1", kind: "NEW_ORDER", title: "New order received", detail: "Table 08 · 2 items", at: now - 2 * min },
    { id: "act-2", kind: "BILL_REQUEST", title: "A guest asked for the bill", detail: "Table 12 · ₹840 total", at: now - 3 * min },
    { id: "act-3", kind: "WAITER_CALL", title: "Waiter needed at a table", detail: "Table 04 · Not yet acknowledged", at: now - 5 * min },
    { id: "act-4", kind: "PAYMENT", title: "Payment received", detail: "Table 06 · UPI · ₹1,250", at: now - 8 * min },
  ];
}

export function seedWeeklySales(): WeeklySalesPoint[] {
  return [
    { day: "Tue", value: 21400 },
    { day: "Wed", value: 26800 },
    { day: "Thu", value: 23100 },
    { day: "Fri", value: 30450 },
    { day: "Sat", value: 28900 },
    { day: "Sun", value: 33200 },
    { day: "Mon", value: 20650 },
  ];
}
