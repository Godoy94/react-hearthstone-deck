import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "./App";

const raw = (id: string, name: string, cost: number, cardClass: string, extra: Record<string, unknown> = {}) => ({
  id,
  dbfId: 1,
  name,
  cost,
  cardClass,
  collectible: true,
  rarity: "COMMON",
  set: "CORE",
  text: "",
  type: "MINION",
  attack: 2,
  health: 3,
  ...extra,
});

const payload = [
  raw("m1", "Bola de Fogo", 4, "MAGE", { type: "SPELL", text: "Cause $6 de dano." }),
  raw("m2", "Aprendiz Arcano", 1, "MAGE"),
  raw("m3", "Lança de Gelo", 1, "MAGE", { type: "SPELL" }),
  raw("n1", "Yeti Ventogelante", 4, "NEUTRAL", { rarity: "RARE" }),
  raw("w1", "Machado Ígneo", 2, "WARRIOR", { type: "WEAPON", set: "EXPERT1" }),
  raw("l1", "Alexstrasza", 9, "NEUTRAL", { rarity: "LEGENDARY" }),
  raw("p1", "Palavra de Poder", 1, "PRIEST", { type: "SPELL" }),
  raw("skin", "Visual de Herói", 0, "MAGE", { type: "HERO", set: "HERO_SKINS" }),
  ...Array.from({ length: 20 }, (_, i) => raw(`x${i}`, `Carta Extra ${String(i).padStart(2, "0")}`, 2, "NEUTRAL")),
];

const jsonResponse = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body }) as unknown as Response;

function mockApi(fail = false) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(fail ? jsonResponse({}, false, 500) : jsonResponse(payload)));
}

const deckPanel = () => screen.getByRole("region", { name: /Baralho/ });

describe("App Hearthstone Deck", () => {
  it("carrega o catálogo da coleção Essencial sem visuais de herói", async () => {
    mockApi();
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Hearthstone Deck" })).toBeInTheDocument();
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    expect(screen.queryByText("Visual de Herói")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Coleção")).toHaveValue("CORE");
  });

  it("pagina o catálogo", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    expect(screen.getAllByRole("button", { name: /^Ver detalhes de/ })).toHaveLength(24);
    await user.click(screen.getByRole("button", { name: "Próxima ›" }));
    expect(screen.getAllByRole("button", { name: /^Ver detalhes de/ })).toHaveLength(2);
  });

  it("busca cartas por nome", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    await user.type(screen.getByLabelText("Buscar carta"), "yeti");
    expect(screen.getAllByRole("button", { name: /^Ver detalhes de/ })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Ver detalhes de Yeti Ventogelante" })).toBeInTheDocument();
  });

  it("filtra por classe, custo, tipo e raridade", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    await user.selectOptions(screen.getByLabelText("Classe", { selector: "#class" }), "MAGE");
    expect(screen.queryByRole("button", { name: "Ver detalhes de Palavra de Poder" })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Tipo"), "SPELL");
    expect(screen.getAllByRole("button", { name: /^Ver detalhes de/ })).toHaveLength(2);
    await user.selectOptions(screen.getByLabelText("Tipo"), "");
    await user.selectOptions(screen.getByLabelText("Custo de mana"), "1");
    expect(screen.getAllByRole("button", { name: /^Ver detalhes de/ })).toHaveLength(2);
    await user.selectOptions(screen.getByLabelText("Custo de mana"), "");
    await user.selectOptions(screen.getByLabelText("Raridade"), "LEGENDARY");
    expect(screen.getAllByRole("button", { name: /^Ver detalhes de/ })).toHaveLength(1);
  });

  it("mostra todas as coleções", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    await user.selectOptions(screen.getByLabelText("Coleção"), "");
    expect(screen.getByRole("button", { name: "Ver detalhes de Machado Ígneo" })).toBeInTheDocument();
    expect(document.querySelector(".summary")?.textContent).toContain("27 de 27 cartas");
  });

  it("mostra detalhes da carta selecionada", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    await user.click(screen.getByRole("button", { name: "Ver detalhes de Bola de Fogo" }));
    const detail = screen.getByRole("region", { name: "Detalhes da carta" });
    expect(within(detail).getByRole("heading", { name: "Bola de Fogo" })).toBeInTheDocument();
    expect(within(detail).getByText("Cause $6 de dano.")).toBeInTheDocument();
  });

  it("adiciona cartas ao baralho, limita cópias e salva no localStorage", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    const add = screen.getByRole("button", { name: "Adicionar Bola de Fogo ao baralho" });
    await user.click(add);
    await user.click(add);
    expect(within(deckPanel()).getByText("2/30")).toBeInTheDocument();
    expect(within(deckPanel()).getByText("x2")).toBeInTheDocument();
    expect(add).toBeDisabled();
    const saved = JSON.parse(localStorage.getItem("hearthstone-deck:deck") ?? "{}");
    expect(saved.entries).toEqual([{ id: "m1", count: 2 }]);
    expect(screen.getByRole("img", { name: /Curva de mana: .*4: 2/ })).toBeInTheDocument();
  });

  it("remove cópias do baralho", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    await user.type(screen.getByLabelText("Buscar carta"), "yeti");
    await user.click(screen.getByRole("button", { name: "Adicionar Yeti Ventogelante ao baralho" }));
    await user.click(within(deckPanel()).getByRole("button", { name: "Remover uma cópia de Yeti Ventogelante" }));
    expect(within(deckPanel()).getByText("0/30")).toBeInTheDocument();
  });

  it("define a classe do baralho e bloqueia cartas de outras classes", async () => {
    mockApi();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    await user.selectOptions(screen.getByLabelText("Coleção"), "");
    await user.selectOptions(within(deckPanel()).getByLabelText("Classe"), "MAGE");
    expect(screen.getByLabelText("Classe", { selector: "#class" })).toHaveValue("MAGE");
    await user.type(screen.getByLabelText("Buscar carta"), "machado");
    expect(screen.queryByRole("button", { name: "Adicionar Machado Ígneo ao baralho" })).not.toBeInTheDocument();
    await user.clear(screen.getByLabelText("Buscar carta"));
    expect(screen.getByRole("button", { name: "Adicionar Bola de Fogo ao baralho" })).toBeEnabled();
    expect(JSON.parse(localStorage.getItem("hearthstone-deck:deck") ?? "{}").heroClass).toBe("MAGE");
  });

  it("restaura o baralho salvo", async () => {
    localStorage.setItem("hearthstone-deck:deck", JSON.stringify({ heroClass: "MAGE", name: "Mago Aggro", entries: [{ id: "m2", count: 2 }, { id: "l1", count: 1 }] }));
    mockApi();
    render(<App />);
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
    expect(within(deckPanel()).getByText("3/30")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome do baralho")).toHaveValue("Mago Aggro");
    await userEvent.setup().click(within(deckPanel()).getByRole("button", { name: "Limpar" }));
    expect(within(deckPanel()).getByText("0/30")).toBeInTheDocument();
  });

  it("mostra erro e permite tentar novamente", async () => {
    mockApi(true);
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("status 500");
    mockApi();
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await screen.findByRole("button", { name: "Ver detalhes de Bola de Fogo" });
  });
});
