import type { Card, CardFilters, Deck } from "../types/hearthstone";
import {
  addCard,
  belongsToClass,
  canAddCard,
  changeDeckClass,
  deckStats,
  deckTotal,
  filterCards,
  isDeck,
  listSets,
  manaCurve,
  pageCount,
  paginate,
  removeCard,
  resolveDeck,
  setLabel,
} from "./hearthstone";

const card = (id: string, name: string, cost: number, cardClass: string, extra: Partial<Card> = {}): Card => ({
  id,
  dbfId: 0,
  name,
  cost,
  attack: null,
  health: null,
  durability: null,
  cardClass,
  classes: [],
  type: "MINION",
  rarity: "COMMON",
  set: "CORE",
  text: "",
  flavor: "",
  races: [],
  mechanics: [],
  ...extra,
});

const cards = [
  card("m1", "Bola de Fogo", 4, "MAGE", { type: "SPELL", text: "Cause 6 de dano" }),
  card("m2", "Aprendiz", 1, "MAGE"),
  card("n1", "Yeti", 4, "NEUTRAL", { rarity: "RARE" }),
  card("w1", "Machado", 2, "WARRIOR", { type: "WEAPON", set: "EXPERT1" }),
  card("l1", "Alexstrasza", 9, "NEUTRAL", { rarity: "LEGENDARY" }),
  card("mc1", "Multiclasse", 3, "DRUID", { classes: ["DRUID", "MAGE"] }),
];
const byId = new Map(cards.map((c) => [c.id, c]));
const base: CardFilters = { query: "", heroClass: "", cost: "", type: "", rarity: "", set: "", sort: "custo" };
const deck = (entries: Deck["entries"] = [], heroClass = ""): Deck => ({ heroClass, name: "Teste", entries });

describe("utilitários do Hearthstone Deck", () => {
  it("considera cartas da classe, neutras e multiclasse", () => {
    expect(belongsToClass(cards[0], "MAGE")).toBe(true);
    expect(belongsToClass(cards[2], "MAGE")).toBe(true);
    expect(belongsToClass(cards[3], "MAGE")).toBe(false);
    expect(belongsToClass(cards[5], "MAGE")).toBe(true);
  });

  it("filtra por classe incluindo neutras", () => {
    expect(filterCards(cards, { ...base, heroClass: "MAGE" }).map((c) => c.id).sort()).toEqual(["l1", "m1", "m2", "mc1", "n1"]);
  });

  it("filtra somente neutras", () => {
    expect(filterCards(cards, { ...base, heroClass: "NEUTRAL" }).map((c) => c.id).sort()).toEqual(["l1", "n1"]);
  });

  it("filtra por custo, 7+ e tipo", () => {
    expect(filterCards(cards, { ...base, cost: "4" })).toHaveLength(2);
    expect(filterCards(cards, { ...base, cost: "7+" }).map((c) => c.id)).toEqual(["l1"]);
    expect(filterCards(cards, { ...base, type: "WEAPON" }).map((c) => c.id)).toEqual(["w1"]);
  });

  it("filtra por raridade, coleção e busca sem acento", () => {
    expect(filterCards(cards, { ...base, rarity: "LEGENDARY" })).toHaveLength(1);
    expect(filterCards(cards, { ...base, set: "EXPERT1" })).toHaveLength(1);
    expect(filterCards(cards, { ...base, query: "bola de fogo" })).toHaveLength(1);
    expect(filterCards(cards, { ...base, query: "dano" })).toHaveLength(1);
  });

  it("ordena por custo e por nome", () => {
    expect(filterCards(cards, base).map((c) => c.cost)).toEqual([1, 2, 3, 4, 4, 9]);
    expect(filterCards(cards, { ...base, sort: "nome" })[0].name).toBe("Alexstrasza");
  });

  it("lista coleções e traduz nomes", () => {
    expect(listSets(cards)).toEqual(["EXPERT1", "CORE"]);
    expect(setLabel("THE_LOST_CITY")).toBe("The Lost City");
  });

  it("pagina resultados", () => {
    expect(paginate(cards, 2, 4)).toHaveLength(2);
    expect(pageCount(6, 4)).toBe(2);
  });

  it("adiciona cartas respeitando limite de cópias", () => {
    let d = deck();
    const first = addCard(d, cards[0]);
    if (first.ok) d = first.deck;
    const second = addCard(d, cards[0]);
    if (second.ok) d = second.deck;
    expect(deckTotal(d)).toBe(2);
    expect(addCard(d, cards[0])).toEqual({ ok: false, reason: "Máximo de 2 cópias por carta." });
  });

  it("permite apenas uma cópia de lendária", () => {
    const first = addCard(deck(), cards[4]);
    expect(first.ok).toBe(true);
    if (first.ok) expect(canAddCard(first.deck, cards[4])).toBe("Cartas lendárias só podem ter 1 cópia.");
  });

  it("bloqueia cartas de outra classe e baralho cheio", () => {
    expect(canAddCard(deck([], "MAGE"), cards[3])).toContain("não pertence");
    const full = deck(Array.from({ length: 15 }, (_, i) => ({ id: `c${i}`, count: 2 })));
    expect(canAddCard(full, cards[0])).toBe("O baralho já tem 30 cartas.");
  });

  it("remove cópias e entradas zeradas", () => {
    const d = deck([{ id: "m1", count: 2 }, { id: "n1", count: 1 }]);
    expect(removeCard(d, "m1").entries).toEqual([{ id: "m1", count: 1 }, { id: "n1", count: 1 }]);
    expect(removeCard(d, "n1").entries).toEqual([{ id: "m1", count: 2 }]);
  });

  it("calcula curva de mana e estatísticas", () => {
    const resolved = resolveDeck(deck([{ id: "m2", count: 2 }, { id: "m1", count: 1 }, { id: "l1", count: 1 }, { id: "w1", count: 1 }]), byId);
    expect(resolved.map((e) => e.card.id)).toEqual(["m2", "w1", "m1", "l1"]);
    expect(manaCurve(resolved)).toEqual([0, 2, 1, 0, 1, 0, 0, 1]);
    const stats = deckStats(resolved);
    expect(stats.spells).toBe(1);
    expect(stats.weapons).toBe(1);
    expect(stats.averageCost).toBeCloseTo((1 + 1 + 2 + 4 + 9) / 5);
  });

  it("troca a classe removendo cartas incompatíveis", () => {
    const d = deck([{ id: "m1", count: 2 }, { id: "w1", count: 1 }, { id: "n1", count: 1 }], "MAGE");
    const result = changeDeckClass(d, "WARRIOR", byId);
    expect(result.removed).toBe(2);
    expect(result.deck.entries.map((e) => e.id)).toEqual(["w1", "n1"]);
  });

  it("valida baralho salvo", () => {
    expect(isDeck(deck([{ id: "m1", count: 1 }]))).toBe(true);
    expect(isDeck({ heroClass: "", name: "", entries: [{ id: "m1", count: 0 }] })).toBe(false);
    expect(isDeck(null)).toBe(false);
  });
});
