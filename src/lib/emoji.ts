const MAX_SUGGESTIONS = 4;

// Cada fila: palabras (singular, sin tildes) y sus emojis; el primero es el exacto y el resto, parecidos.
const DICTIONARY: [words: string[], emojis: string[]][] = [
  // Frutas
  [["banano", "banana", "platano maduro"], ["🍌"]],
  [["platano"], ["🍌"]],
  [["manzana"], ["🍎", "🍏"]],
  [["pera"], ["🍐"]],
  [["naranja", "mandarina"], ["🍊"]],
  [["limon"], ["🍋", "🍋‍🟩"]],
  [["uva"], ["🍇"]],
  [["fresa"], ["🍓"]],
  [["mora", "arandano"], ["🫐", "🍇"]],
  [["sandia"], ["🍉"]],
  [["melon"], ["🍈"]],
  [["pina"], ["🍍"]],
  [["mango"], ["🥭"]],
  [["durazno", "melocoton"], ["🍑"]],
  [["cereza"], ["🍒"]],
  [["kiwi"], ["🥝"]],
  [["coco"], ["🥥"]],
  [["aguacate"], ["🥑"]],
  [["papaya", "maracuya", "guayaba", "lulo", "granadilla"], ["🍈", "🥭"]],
  // Verduras
  [["tomate"], ["🍅"]],
  [["papa"], ["🥔", "🍟"]],
  [["yuca"], ["🥔", "🍠"]],
  [["batata"], ["🍠", "🥔"]],
  [["zanahoria"], ["🥕"]],
  [["cebolla"], ["🧅", "🧄"]],
  [["ajo"], ["🧄", "🧅"]],
  [["lechuga", "espinaca", "repollo", "acelga", "cilantro", "perejil"], ["🥬", "🌿"]],
  [["brocoli", "coliflor"], ["🥦"]],
  [["pepino"], ["🥒"]],
  [["pimenton", "aji"], ["🫑", "🌶️"]],
  [["maiz", "mazorca"], ["🌽"]],
  [["champinon", "hongo"], ["🍄"]],
  [["berenjena"], ["🍆"]],
  [["arveja", "habichuela", "frijol", "lenteja", "garbanzo"], ["🫛", "🫘"]],
  [["ahuyama", "calabaza", "auyama"], ["🎃"]],
  // Carnes
  [["pollo", "pechuga", "muslo"], ["🍗", "🐔"]],
  [["carne", "res", "bistec", "lomo", "costilla"], ["🥩", "🍖"]],
  [["cerdo", "chuleta"], ["🥩", "🐖"]],
  [["tocino", "tocineta"], ["🥓"]],
  [["pescado", "tilapia", "salmon", "atun", "trucha", "sardina"], ["🐟", "🍣"]],
  [["camaron"], ["🍤", "🦐"]],
  [["salchicha", "chorizo", "butifarra"], ["🌭", "🥩"]],
  [["jamon"], ["🍖", "🥪"]],
  // Nevera
  [["leche"], ["🥛", "🐄"]],
  [["huevo"], ["🥚", "🍳"]],
  [["queso", "cuajada"], ["🧀"]],
  [["mantequilla", "margarina"], ["🧈"]],
  [["yogur", "yogurt", "kumis"], ["🥛", "🍦"]],
  [["helado"], ["🍦", "🍨"]],
  [["crema de leche"], ["🥛"]],
  // Abarrotes
  [["arroz"], ["🍚", "🌾"]],
  [["pasta", "espagueti", "fideo", "macarron"], ["🍝"]],
  [["pan", "tostada"], ["🍞", "🥖"]],
  [["arepa"], ["🫓", "🌽"]],
  [["harina", "avena", "trigo"], ["🌾"]],
  [["cafe"], ["☕", "🫘"]],
  [["te", "aromatica"], ["🍵", "☕"]],
  [["chocolate", "cacao"], ["🍫", "🍪"]],
  [["azucar", "panela", "miel"], ["🍯", "🍬"]],
  [["sal"], ["🧂"]],
  [["aceite"], ["🫒", "🧴"]],
  [["salsa", "vinagre", "mayonesa", "mostaza"], ["🥫", "🍅"]],
  [["atun enlatado", "enlatado", "lata"], ["🥫"]],
  [["galleta"], ["🍪"]],
  [["cereal"], ["🥣", "🌾"]],
  [["nuez", "mani", "almendra", "pistacho"], ["🥜", "🌰"]],
  [["jugo"], ["🧃", "🍊"]],
  [["gaseosa", "refresco"], ["🥤"]],
  [["agua"], ["💧", "🥤"]],
  [["cerveza"], ["🍺"]],
  [["vino"], ["🍷"]],
  // Aseo
  [["jabon"], ["🧼", "🧴"]],
  [["detergente", "suavizante", "blanqueador", "cloro", "limpiador", "desinfectante"], ["🧴", "🧼"]],
  [["shampoo", "champu", "acondicionador", "crema dental", "enjuague", "desodorante"], ["🧴"]],
  [["cepillo"], ["🪥", "🧹"]],
  [["papel higienico", "servilleta", "toalla de cocina"], ["🧻"]],
  [["esponja", "estropajo"], ["🧽", "🧼"]],
  [["escoba", "trapero"], ["🧹"]],
  [["bolsa de basura", "basura"], ["🗑️"]],
  // Bebé
  [["panal"], ["👶", "🍼"]],
  [["tetero", "biberon", "formula"], ["🍼", "👶"]],
  [["toallita humeda", "pañito"], ["👶", "🧻"]],
  [["papilla", "compota"], ["🍼", "🍎"]],
];

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// "bananos" y "limones" también prueban "banano" y "limon".
function singulars(word: string): string[] {
  const forms = [word];
  if (word.endsWith("es")) forms.push(word.slice(0, -2));
  if (word.endsWith("s")) forms.push(word.slice(0, -1));
  return forms;
}

const INDEX = new Map<string, string[]>();
for (const [words, emojis] of DICTIONARY) {
  for (const word of words) {
    const key = normalize(word);
    if (!INDEX.has(key)) INDEX.set(key, emojis);
  }
}

function lookup(text: string): string[] | undefined {
  for (const form of singulars(text)) {
    const found = INDEX.get(form);
    if (found) return found;
  }
  return undefined;
}

export function suggestEmojis(name: string): string[] {
  const text = normalize(name);
  if (!text) return [];
  const result: string[] = [];
  const add = (emojis: string[] | undefined) => {
    for (const emoji of emojis ?? []) if (!result.includes(emoji)) result.push(emoji);
  };
  add(lookup(text));
  for (const word of text.split(" ")) add(lookup(word));
  return result.slice(0, MAX_SUGGESTIONS);
}
