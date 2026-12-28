import { cleanText, fetchCards, mapCard, mapCards } from "./hearthstone";

const raw = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  id,
  dbfId: 1,
  name,
  cost: 3,
  attack: 3,
  health: 4,
  cardClass: "MAGE",
  collectible: true,
  rarity: "COMMON",
  set: "CORE",
  text: "[x]Cause $3 de dano.<br>Compre um card.",
  type: "MINION",
  ...extra,
});

const jsonResponse = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body }) as unknown as Response;

describe("cliente HearthstoneJSON", () => {
  it("limpa marcações do texto das cartas", () => {
    expect(cleanText("[x]Cause $3 de dano.\nCompre <b>um</b> card.")).toBe("Cause $3 de dano. Compre um card.");
  });

  it("mapeia uma carta com campos básicos", () => {
    const card = mapCard(raw("AT_001", "Lança de Fogo"));
    expect(card).toMatchObject({ id: "AT_001", name: "Lança de Fogo", cost: 3, cardClass: "MAGE", type: "MINION", rarity: "COMMON" });
    expect(card?.text).toBe("Cause $3 de dano.<br>Compre um card.".replace("<br>", ""));
  });

  it("exclui visuais de herói e tipos não jogáveis", () => {
    expect(mapCard(raw("skin", "Visual", { set: "HERO_SKINS", type: "HERO" }))).toBeNull();
    expect(mapCard(raw("hp", "Poder", { type: "HERO_POWER" }))).toBeNull();
    expect(mapCard({ id: "x" })).toBeNull();
  });

  it("usa valores padrão para custo e classe ausentes", () => {
    const card = mapCard({ id: "n", name: "Sem custo", type: "SPELL", race: "BEAST" });
    expect(card?.cost).toBe(0);
    expect(card?.cardClass).toBe("NEUTRAL");
    expect(card?.races).toEqual(["BEAST"]);
  });

  it("remove duplicados e mapeia a lista", () => {
    const cards = mapCards([raw("a", "A"), raw("a", "A"), raw("b", "B"), null]);
    expect(cards.map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("rejeita payload que não é lista", () => {
    expect(() => mapCards({})).toThrow("Resposta inválida");
  });

  it("busca as cartas em português", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([raw("a", "A")]));
    vi.stubGlobal("fetch", fetchMock);
    const cards = await fetchCards();
    expect(fetchMock).toHaveBeenCalledWith("https://api.hearthstonejson.com/v1/latest/ptBR/cards.collectible.json", { signal: undefined });
    expect(cards).toHaveLength(1);
  });

  it("propaga erro HTTP", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, false, 500)));
    await expect(fetchCards()).rejects.toThrow("status 500");
  });
});
