import type { Card, CardFilters, Deck, DeckEntry } from "../types/hearthstone";

export const DECK_SIZE = 30;

export const CLASS_LABELS: Record<string, string> = {
  NEUTRAL: "Neutra",
  DEATHKNIGHT: "Cavaleiro da Morte",
  DEMONHUNTER: "Caçador de Demônios",
  DRUID: "Druida",
  HUNTER: "Caçador",
  MAGE: "Mago",
  PALADIN: "Paladino",
  PRIEST: "Sacerdote",
  ROGUE: "Ladino",
  SHAMAN: "Xamã",
  WARLOCK: "Bruxo",
  WARRIOR: "Guerreiro",
};

export const HERO_CLASSES = Object.keys(CLASS_LABELS).filter((c) => c !== "NEUTRAL");

export const TYPE_LABELS: Record<string, string> = {
  MINION: "Lacaio",
  SPELL: "Feitiço",
  WEAPON: "Arma",
  LOCATION: "Local",
  HERO: "Herói",
};

export const RARITY_LABELS: Record<string, string> = {
  FREE: "Grátis",
  COMMON: "Comum",
  RARE: "Rara",
  EPIC: "Épica",
  LEGENDARY: "Lendária",
};

export const SET_LABELS: Record<string, string> = {
  CORE: "Essencial",
  CORE_HIDDEN: "Essencial (oculto)",
  EXPERT1: "Clássico",
  LEGACY: "Legado",
  VANILLA: "Clássico original",
};

export const classLabel = (value: string) => CLASS_LABELS[value] ?? value;
export const typeLabel = (value: string) => TYPE_LABELS[value] ?? value;
export const rarityLabel = (value: string) => RARITY_LABELS[value] ?? value;
export const setLabel = (value: string) =>
  SET_LABELS[value] ??
  value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function cardClasses(card: Card): string[] {
  return card.classes.length > 0 ? card.classes : [card.cardClass];
}

/** Uma carta pertence à classe se for da classe, multiclasse com ela ou neutra. */
export function belongsToClass(card: Card, heroClass: string): boolean {
  if (!heroClass) return true;
  const classes = cardClasses(card);
  return classes.includes(heroClass) || classes.includes("NEUTRAL");
}

export function matchesCost(card: Card, cost: string): boolean {
  if (!cost) return true;
  if (cost === "7+") return card.cost >= 7;
  return card.cost === Number(cost);
}

export function filterCards(cards: Card[], filters: CardFilters): Card[] {
  const query = normalize(filters.query);
  const result = cards.filter((card) => {
    if (!belongsToClass(card, filters.heroClass)) return false;
    if (!matchesCost(card, filters.cost)) return false;
    if (filters.type && card.type !== filters.type) return false;
    if (filters.rarity && card.rarity !== filters.rarity) return false;
    if (filters.set && card.set !== filters.set) return false;
    if (query && !normalize(`${card.name} ${card.text}`).includes(query)) return false;
    return true;
  });
  return result.sort((a, b) =>
    filters.sort === "nome" ? a.name.localeCompare(b.name, "pt-BR") : a.cost - b.cost || a.name.localeCompare(b.name, "pt-BR"),
  );
}

export function listSets(cards: Card[]): string[] {
  return [...new Set(cards.map((c) => c.set).filter(Boolean))].sort((a, b) => setLabel(a).localeCompare(setLabel(b), "pt-BR"));
}

export function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize;
  return items.slice(start, start + pageSize);
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function deckTotal(deck: Deck): number {
  return deck.entries.reduce((sum, entry) => sum + entry.count, 0);
}

export function maxCopies(card: Card): number {
  return card.rarity === "LEGENDARY" ? 1 : 2;
}

export function countInDeck(deck: Deck, id: string): number {
  return deck.entries.find((entry) => entry.id === id)?.count ?? 0;
}

export type AddResult = { ok: true; deck: Deck } | { ok: false; reason: string };

export function canAddCard(deck: Deck, card: Card): string | null {
  if (deckTotal(deck) >= DECK_SIZE) return "O baralho já tem 30 cartas.";
  if (deck.heroClass && !belongsToClass(card, deck.heroClass)) return `${card.name} não pertence à classe ${classLabel(deck.heroClass)}.`;
  if (countInDeck(deck, card.id) >= maxCopies(card)) {
    return card.rarity === "LEGENDARY" ? "Cartas lendárias só podem ter 1 cópia." : "Máximo de 2 cópias por carta.";
  }
  return null;
}

export function addCard(deck: Deck, card: Card): AddResult {
  const reason = canAddCard(deck, card);
  if (reason) return { ok: false, reason };
  const existing = deck.entries.find((entry) => entry.id === card.id);
  const entries = existing
    ? deck.entries.map((entry) => (entry.id === card.id ? { ...entry, count: entry.count + 1 } : entry))
    : [...deck.entries, { id: card.id, count: 1 }];
  return { ok: true, deck: { ...deck, entries } };
}

export function removeCard(deck: Deck, id: string): Deck {
  const entries = deck.entries
    .map((entry) => (entry.id === id ? { ...entry, count: entry.count - 1 } : entry))
    .filter((entry) => entry.count > 0);
  return { ...deck, entries };
}

export interface DeckCard extends DeckEntry {
  card: Card;
}

export function resolveDeck(deck: Deck, cardsById: Map<string, Card>): DeckCard[] {
  return deck.entries
    .map((entry) => {
      const card = cardsById.get(entry.id);
      return card ? { ...entry, card } : null;
    })
    .filter((entry): entry is DeckCard => entry !== null)
    .sort((a, b) => a.card.cost - b.card.cost || a.card.name.localeCompare(b.card.name, "pt-BR"));
}

export const CURVE_BUCKETS = ["0", "1", "2", "3", "4", "5", "6", "7+"] as const;

export function manaCurve(entries: DeckCard[]): number[] {
  const buckets = CURVE_BUCKETS.map(() => 0);
  for (const { card, count } of entries) {
    const index = Math.min(card.cost, 7);
    buckets[Math.max(0, index)] += count;
  }
  return buckets;
}

export function deckStats(entries: DeckCard[]): { minions: number; spells: number; weapons: number; averageCost: number } {
  let total = 0;
  let costSum = 0;
  let minions = 0;
  let spells = 0;
  let weapons = 0;
  for (const { card, count } of entries) {
    total += count;
    costSum += card.cost * count;
    if (card.type === "MINION") minions += count;
    if (card.type === "SPELL") spells += count;
    if (card.type === "WEAPON") weapons += count;
  }
  return { minions, spells, weapons, averageCost: total === 0 ? 0 : costSum / total };
}

/** Ao trocar a classe, remove cartas que não pertencem à nova classe. */
export function changeDeckClass(deck: Deck, heroClass: string, cardsById: Map<string, Card>): { deck: Deck; removed: number } {
  if (!heroClass) return { deck: { ...deck, heroClass }, removed: 0 };
  let removed = 0;
  const entries = deck.entries.filter((entry) => {
    const card = cardsById.get(entry.id);
    const keep = !card || belongsToClass(card, heroClass);
    if (!keep) removed += entry.count;
    return keep;
  });
  return { deck: { ...deck, heroClass, entries }, removed };
}

export function isDeck(value: unknown): value is Deck {
  if (typeof value !== "object" || value === null) return false;
  const deck = value as Deck;
  return (
    typeof deck.heroClass === "string" &&
    typeof deck.name === "string" &&
    Array.isArray(deck.entries) &&
    deck.entries.every((e) => typeof e?.id === "string" && typeof e?.count === "number" && e.count > 0)
  );
}

export const EMPTY_DECK: Deck = { heroClass: "", name: "Meu baralho", entries: [] };
