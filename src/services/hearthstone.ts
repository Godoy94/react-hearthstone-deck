import type { Card } from "../types/hearthstone";

export const HEARTHSTONE_CARDS_URL = "https://api.hearthstonejson.com/v1/latest/ptBR/cards.collectible.json";
export const cardImageUrl = (id: string) => `https://art.hearthstonejson.com/v1/render/latest/ptBR/256x/${encodeURIComponent(id)}.png`;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Dict = Record<string, unknown>;
export const isDict = (v: unknown): v is Dict => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const numOrNull = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** Remove marcações do Hearthstone como [x], tags HTML e o marcador de quebra de linha. */
export function cleanText(text: string): string {
  return text
    .replace(/\[x\]/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const EXCLUDED_SETS = new Set(["HERO_SKINS"]);
const ALLOWED_TYPES = new Set(["MINION", "SPELL", "WEAPON", "LOCATION", "HERO"]);

export function mapCard(raw: unknown): Card | null {
  if (!isDict(raw)) return null;
  const id = str(raw.id);
  const name = str(raw.name);
  if (!id || !name) return null;
  const set = str(raw.set);
  const type = str(raw.type);
  if (EXCLUDED_SETS.has(set) || !ALLOWED_TYPES.has(type)) return null;
  return {
    id,
    dbfId: numOrNull(raw.dbfId) ?? 0,
    name,
    cost: numOrNull(raw.cost) ?? 0,
    attack: numOrNull(raw.attack),
    health: numOrNull(raw.health),
    durability: numOrNull(raw.durability),
    cardClass: str(raw.cardClass) || "NEUTRAL",
    classes: strArr(raw.classes),
    type,
    rarity: str(raw.rarity) || "FREE",
    set,
    text: cleanText(str(raw.text)),
    flavor: cleanText(str(raw.flavor)),
    races: strArr(raw.races).length > 0 ? strArr(raw.races) : str(raw.race) ? [str(raw.race)] : [],
    mechanics: strArr(raw.mechanics),
  };
}

export function mapCards(payload: unknown): Card[] {
  if (!Array.isArray(payload)) throw new ApiError("Resposta inválida do HearthstoneJSON.", 0);
  const seen = new Set<string>();
  const cards: Card[] = [];
  for (const raw of payload) {
    const card = mapCard(raw);
    if (!card || seen.has(card.id)) continue;
    seen.add(card.id);
    cards.push(card);
  }
  return cards;
}

export async function fetchCards(signal?: AbortSignal): Promise<Card[]> {
  const response = await fetch(HEARTHSTONE_CARDS_URL, { signal });
  if (!response.ok) throw new ApiError(`O HearthstoneJSON respondeu com o status ${response.status}.`, response.status);
  return mapCards((await response.json()) as unknown);
}
