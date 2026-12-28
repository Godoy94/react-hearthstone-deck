export interface Card {
  id: string;
  dbfId: number;
  name: string;
  cost: number;
  attack: number | null;
  health: number | null;
  durability: number | null;
  cardClass: string;
  classes: string[];
  type: string;
  rarity: string;
  set: string;
  text: string;
  flavor: string;
  races: string[];
  mechanics: string[];
}

export interface DeckEntry {
  id: string;
  count: number;
}

export interface Deck {
  heroClass: string;
  name: string;
  entries: DeckEntry[];
}

export interface CardFilters {
  query: string;
  heroClass: string;
  cost: string;
  type: string;
  rarity: string;
  set: string;
  sort: "custo" | "nome";
}
