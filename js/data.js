// Shown in tiny print on the bakery screen so a parent can see which release is installed. Add 1 for every release that goes live
// (1.0.1 = first launch, 1.0.2 = the rename, 1.0.3 = the big update; add 1 to the last number each time). sw.js VERSION is a separate cache name that changes with every edit.
const APP_VERSION = '1.0.3';
// Content lists for Harper's Happy Bakes. Everything here is original. Add more recipes/ingredients here.
const SKINS = ['#fbe1cc', '#f3c9a6', '#e3a97f', '#c98a57', '#9c643b', '#6f442a'];
const HAIR_COLORS = ['#2b1d16', '#4a2c1a', '#7a4a26', '#a2442a', '#d9692b', '#c8102e', '#f2c75c', '#e9e2d0', '#f59ac0', '#6cb6f0', '#9b6cd8', '#5fcfa8'];
const HAIR_STYLES = [
  { id: 'short', name: 'Short' }, { id: 'long', name: 'Long' }, { id: 'bob', name: 'Bob' }, { id: 'pony', name: 'Ponytail' },
  { id: 'bun', name: 'Bun' }, { id: 'braids', name: 'Braids' }, { id: 'curly', name: 'Curls' }, { id: 'spiky', name: 'Spiky' }
];
const HATS = [{ id: 'chef', name: 'Chef Hat' }, { id: 'beret', name: 'Beret' }, { id: 'bandana', name: 'Bandana' }, { id: 'cap', name: 'Cap' }, { id: 'none', name: 'No Hat' }];
const PALETTE = ['#ffffff', '#ff6f91', '#ff9671', '#ffc75f', '#a8e063', '#4fc3a1', '#4aa8e8', '#7b68ee', '#c06cd8', '#8d6e63', '#37474f', '#e53935'];
const EYES = ['#3b2a20', '#2e6fb3', '#3c8d5a', '#8a5a2b'];
const EXTRAS = [{ id: 'none', name: 'Plain' }, { id: 'glasses', name: 'Glasses' }, { id: 'freckles', name: 'Freckles' }, { id: 'mustache', name: 'Mustache' }, { id: 'blush', name: 'Rosy' }];
const DEFAULT_BAKER = { name: 'Baker', skin: 1, hair: 'short', hairColor: 2, hat: 'chef', hatColor: 0, apron: 1, shirt: 6, eyes: 0, extra: 'none' };

// Things that are sprinkled (counted as "a little / some / lots") instead of counted one by one.
const DUST = new Set(['whip', 'cheese', 'cheddar', 'cheeseblend', 'sprinkles', 'parmesan', 'chip']);
// How many pieces count as "a little / some / lots". Sprinkles and friends are tiny, so they take many pieces
// (enough to really cover a cake or cookie); cheese and whipped cream go on in bigger clusters.
const DUST_RANGES = { 1: [12, 24], 2: [30, 48], 3: [55, 85] };
const CLUSTER_RANGES = { 1: [2, 6], 2: [7, 12], 3: [13, 24] };
const isCluster = id => /^chee|^cheddar|^whip/.test(id);
const rangeFor = (id, t) => (isCluster(id) ? CLUSTER_RANGES : DUST_RANGES)[t];
const amtMaxFor = id => isCluster(id) ? 30 : 100;
const DUST_WORD = { 1: 'a little', 2: 'some', 3: 'lots' };

const TOPPING_NAMES = {
  pepperoni: 'Pepperoni', mushroom: 'Mushroom', olive: 'Olive', basil: 'Basil', pepper: 'Pepper', cheese: 'White Cheese', cheddar: 'Yellow Cheese', cheeseblend: 'Mixed Cheese', mozzslice: 'Mozzarella', tomato: 'Tomato',
  ham: 'Ham', turkey: 'Turkey', salami: 'Salami', chicken: 'Chicken', bacon: 'Bacon', butter: 'Butter', doughleaf: 'Dough Leaf', doughheart: 'Dough Heart', doughstar: 'Dough Star', whip: 'Whipped Cream', banana: 'Banana', cheeseslice: 'Cheese Slice', lettuce: 'Lettuce', cucumber: 'Cucumber', salmon: 'Salmon', avocado: 'Avocado', shrimp: 'Shrimp',
  egg: 'Egg', meatball: 'Meatball', parmesan: 'Parmesan', strawberry: 'Strawberry', blueberry: 'Blueberry', cherry: 'Cherry',
  chip: 'Choc Chips', sprinkles: 'Sprinkles', star: 'Star Candy', mint: 'Mint'
};

const LAYERS = {
  pink: { name: 'Pink', color: '#ff9ec4' }, white: { name: 'Vanilla', color: '#fffaf0' }, blue: { name: 'Blue', color: '#8fd0ff' },
  choc: { name: 'Chocolate', color: '#6b3f26' }, mint: { name: 'Mint', color: '#9fe3c3' }, yellow: { name: 'Lemon', color: '#ffe27a' },
  tomato: { name: 'Tomato', color: '#d93b2b' }, cream: { name: 'Cream', color: '#fff1d0' }, pesto: { name: 'Pesto', color: '#6bb34a' },
  mustard: { name: 'Mustard', color: '#f2c200' }, mayo: { name: 'Mayo', color: '#fffdf4' }, ketchup: { name: 'Ketchup', color: '#d93b2b' },
  apple: { name: 'Apple', color: '#e8b24a' }, berry: { name: 'Berry', color: '#9a3c7a' }, cherryfill: { name: 'Cherry', color: '#c8283a' },
  caramel: { name: 'Caramel', color: '#d9923a' }, maple: { name: 'Maple', color: '#b8651f' }, strawb: { name: 'Strawberry', color: '#e0405f' }
};
const FROST = ['pink', 'white', 'blue', 'choc', 'mint', 'yellow'];
const SAUCE = ['tomato', 'cream', 'pesto'];

// shape: round | ring | square | bowl | roll.  cook.mode: req (always needed) | opt (sometimes)
const RECIPES = [
  { id: 'cookie', name: 'Cookie', cat: 'Bakery', icon: '🍪', shape: 'round', deco: 'cookie', cuts: ['round', 'star', 'heart', 'flower'], unlock: 0, layerName: 'Frosting', layers: FROST, layerChance: 0.8,
    bases: [{ id: 'vanilla', name: 'Vanilla', color: '#f0d6a0' }, { id: 'choc', name: 'Chocolate', color: '#8b5a3c' }],
    tops: ['chip', 'sprinkles', 'star', 'strawberry', 'blueberry'], cook: { label: 'Oven', mode: 'req' } },
  { id: 'cupcake', name: 'Cake', cat: 'Bakery', icon: '🍰', shape: 'round', deco: 'liner', unlock: 0, layerName: 'Frosting', layers: FROST, layerChance: 1,
    bases: [{ id: 'vanilla', name: 'Vanilla', color: '#f6dd9b' }, { id: 'choc', name: 'Chocolate', color: '#8b5a3c' }, { id: 'berry', name: 'Strawberry', color: '#f3a6b5' }],
    tops: ['sprinkles', 'cherry', 'strawberry', 'blueberry', 'star'], cook: { label: 'Oven', mode: 'req' } },
  { id: 'pizza', name: 'Pizza', cat: 'Pizza', icon: '🍕', shape: 'round', deco: 'crust', unlock: 4, layerName: 'Sauce', layers: SAUCE, layerChance: 1,
    bases: [{ id: 'thin', name: 'Thin Crust', color: '#f0cf8e' }, { id: 'thick', name: 'Thick Crust', color: '#e6b86e' }, { id: 'wheat', name: 'Wheat Crust', color: '#c9a26a' }],
    oneOf: ['cheese', 'cheddar', 'cheeseblend'], tops: ['cheese', 'cheddar', 'cheeseblend', 'mozzslice', 'pepperoni', 'mushroom', 'olive', 'basil', 'pepper', 'tomato'], cook: { label: 'Oven', mode: 'req' } },
  { id: 'donut', name: 'Donut', cat: 'Bakery', icon: '🍩', shape: 'ring', unlock: 8, layerName: 'Glaze', layers: FROST, layerChance: 1,
    bases: [{ id: 'plain', name: 'Plain', color: '#e9b872' }, { id: 'choc', name: 'Chocolate', color: '#8b5a3c' }],
    tops: ['sprinkles', 'chip', 'star', 'cherry'], cook: { label: 'Oven', mode: 'req' } },
  { id: 'sandwich', name: 'Sandwich', cat: 'Sandwich', icon: '🥪', shape: 'square', deco: 'sub', unlock: 12, layerName: 'Spread', layers: ['mustard', 'mayo', 'ketchup', 'pesto'], layerChance: 0.9,
    bases: [{ id: 'white', name: 'White Bread', color: '#f3deb0' }, { id: 'wheat', name: 'Wheat Bread', color: '#c9a26a' }, { id: 'rye', name: 'Rye Bread', color: '#8a6a4a' }],
    tops: ['ham', 'turkey', 'salami', 'chicken', 'bacon', 'cheeseslice', 'lettuce', 'tomato', 'cucumber', 'olive'], cook: { label: 'Toaster', mode: 'opt' } },
  { id: 'sundae', name: 'Sundae', cat: 'Ice Cream', icon: '🍨', shape: 'round', deco: 'sundae', unlock: 17, layerName: 'Syrup', layers: ['choc', 'caramel', 'strawb'], layerChance: 1,
    bases: [{ id: 'vanilla', name: 'Vanilla', color: '#fbeec8' }, { id: 'choc', name: 'Chocolate', color: '#7a4a30' }, { id: 'berry', name: 'Strawberry', color: '#f6a5bd' }, { id: 'mint', name: 'Mint', color: '#a5e3c7' }],
    tops: ['sprinkles', 'cherry', 'strawberry', 'blueberry', 'chip', 'star'], cook: null },
  { id: 'pasta', name: 'Pasta', cat: 'Pasta', icon: '🍝', shape: 'bowl', unlock: 22, layerName: 'Sauce', layers: SAUCE, layerChance: 1,
    bases: [{ id: 'gold', name: 'Spaghetti', color: '#f4d27a' }, { id: 'egg', name: 'Egg Noodles', color: '#e8c15a' }, { id: 'green', name: 'Spinach Noodles', color: '#9ccc65' }],
    tops: ['meatball', 'parmesan', 'basil', 'mushroom', 'olive', 'tomato'], cook: { label: 'Pot', mode: 'req' } },
  { id: 'waffle', name: 'Waffle', cat: 'Breakfast', icon: '🧇', shape: 'square', deco: 'waffle', unlock: 25, layerName: 'Syrup', layers: ['maple', 'choc', 'strawb', 'caramel'], layerChance: 0.9,
    bases: [{ id: 'plain', name: 'Plain', color: '#f0c878' }, { id: 'choc', name: 'Chocolate', color: '#8b5a3c' }, { id: 'berry', name: 'Strawberry', color: '#f3a6b5' }],
    tops: ['butter', 'strawberry', 'blueberry', 'banana', 'chip'], cook: { label: 'Waffle Iron', verb: 'Cook', done: 'cooked', icon: '🧇', mode: 'req' } },
  { id: 'sushi', name: 'Sushi', cat: 'Sushi', icon: '🍣', shape: 'roll', unlock: 28, layerName: null, layers: null, layerChance: 0,
    bases: [{ id: 'white', name: 'White Rice', color: '#fbf7ee' }, { id: 'pink', name: 'Pink Rice', color: '#f8d3df' }, { id: 'brown', name: 'Brown Rice', color: '#d7c3a1' }],
    tops: ['salmon', 'cucumber', 'avocado', 'shrimp', 'egg'], cook: null },
  { id: 'pie', name: 'Pie', cat: 'Bakery', icon: '🥧', shape: 'round', deco: 'crust', lids: ['open', 'burst', 'slits', 'stars', 'hearts', 'polka', 'lattice'], unlock: 34, layerName: 'Filling', layers: ['apple', 'berry', 'cherryfill'], layerChance: 1,
    bases: [{ id: 'crust', name: 'Golden Crust', color: '#e2b36a' }, { id: 'choc', name: 'Cocoa Crust', color: '#8b5a3c' }],
    tops: ['doughleaf', 'doughheart', 'doughstar', 'whip', 'cherry', 'blueberry'], cook: { label: 'Oven', mode: 'req' } }
];
const LID_NAMES = { open: 'Open', slits: 'Slits', burst: 'Burst', stars: 'Stars', hearts: 'Hearts', polka: 'Polka Dots', lattice: 'Lattice' };
const LID_SAY = { open: 'no top crust', slits: 'a top crust with slits', burst: 'a top crust with a burst of vents', stars: 'a top crust with star holes', hearts: 'a top crust with heart holes', polka: 'a top crust with polka dots', lattice: 'a lattice top' };
const CUT_NAMES = { round: 'Circle', star: 'Star', heart: 'Heart', flower: 'Flower' };
const recipeById = id => RECIPES.find(r => r.id === id) || RECIPES[0];

const CUSTOMER_KINDS = ['bear', 'cat', 'bunny'];
const CUSTOMER_COLORS = ['#e8b98a', '#f4c2d7', '#b8d8f0', '#cdb4e8', '#f7d794', '#b5e0c0', '#f0a58f', '#d9d9d9'];
const CUSTOMER_NAMES = ['Biscuit', 'Maple', 'Pip', 'Nori', 'Clover', 'Tilly', 'Bean', 'Mochi', 'Peaches', 'Nutmeg', 'Dot', 'Sprout', 'Honey', 'Pebble'];
