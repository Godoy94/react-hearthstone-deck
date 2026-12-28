import { useDeferredValue, useMemo, useState } from "react";
import { CardDetail } from "./components/CardDetail";
import { CardTile } from "./components/CardTile";
import { DeckBuilder } from "./components/DeckBuilder";
import { EmptyState, ErrorState, LoadingState } from "./components/StatusViews";
import { useAsync } from "./hooks/useAsync";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { fetchCards } from "./services/hearthstone";
import type { Card, CardFilters, Deck } from "./types/hearthstone";
import {
  EMPTY_DECK,
  HERO_CLASSES,
  RARITY_LABELS,
  TYPE_LABELS,
  addCard,
  canAddCard,
  changeDeckClass,
  classLabel,
  countInDeck,
  filterCards,
  isDeck,
  listSets,
  pageCount,
  paginate,
  removeCard,
  resolveDeck,
  setLabel,
} from "./utils/hearthstone";

const PAGE_SIZE = 24;
const COSTS = ["0", "1", "2", "3", "4", "5", "6", "7+"];

export function App() {
  const { state, retry } = useAsync((signal) => fetchCards(signal), "cards", "Erro ao carregar as cartas.");
  const cards = useMemo(() => (state.status === "ready" ? state.data : []), [state]);
  const cardsById = useMemo(() => new Map(cards.map((card) => [card.id, card])), [cards]);
  const sets = useMemo(() => listSets(cards), [cards]);

  const [filters, setFilters] = useState<CardFilters>({ query: "", heroClass: "", cost: "", type: "", rarity: "", set: "CORE", sort: "custo" });
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deck, setDeck] = useLocalStorage<Deck>("hearthstone-deck:deck", EMPTY_DECK, isDeck);
  const [message, setMessage] = useState("");
  const deferredQuery = useDeferredValue(filters.query);

  const visible = useMemo(() => filterCards(cards, { ...filters, query: deferredQuery }), [cards, filters, deferredQuery]);
  const pages = pageCount(visible.length, PAGE_SIZE);
  const currentPage = Math.min(page, pages);
  const pageItems = paginate(visible, currentPage, PAGE_SIZE);
  const selected = (selectedId ? cardsById.get(selectedId) : undefined) ?? pageItems[0] ?? null;
  const deckCards = useMemo(() => resolveDeck(deck, cardsById), [deck, cardsById]);

  const updateFilter = (patch: Partial<CardFilters>) => {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(1);
  };

  const handleAdd = (card: Card) => {
    const result = addCard(deck, card);
    if (result.ok) {
      setDeck(result.deck);
      setMessage(`${card.name} adicionada ao baralho.`);
    } else {
      setMessage(result.reason);
    }
  };

  const handleClassChange = (heroClass: string) => {
    const result = changeDeckClass(deck, heroClass, cardsById);
    setDeck(result.deck);
    setMessage(result.removed > 0 ? `${result.removed} carta(s) de outra classe foram removidas do baralho.` : "");
    if (heroClass) updateFilter({ heroClass });
  };

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">Portfólio · React + HearthstoneJSON</p>
          <h1>Hearthstone Deck</h1>
          <p className="lead">Catálogo de cartas em português com busca e filtros, e construtor de baralho de até 30 cartas com curva de mana.</p>
        </div>
        <a className="hero-link" href="https://hearthstonejson.com/" target="_blank" rel="noreferrer">
          Dados: HearthstoneJSON ↗
        </a>
      </header>

      <section className="panel filters" aria-label="Filtros do catálogo">
        <div className="field field-grow">
          <label htmlFor="query">Buscar carta</label>
          <input id="query" type="search" placeholder="Nome ou texto da carta…" value={filters.query} onChange={(e) => updateFilter({ query: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="class">Classe</label>
          <select id="class" value={filters.heroClass} onChange={(e) => updateFilter({ heroClass: e.target.value })}>
            <option value="">Todas as classes</option>
            {HERO_CLASSES.map((heroClass) => (
              <option key={heroClass} value={heroClass}>
                {classLabel(heroClass)}
              </option>
            ))}
            <option value="NEUTRAL">Somente neutras</option>
          </select>
        </div>
        <div className="field field-small">
          <label htmlFor="cost">Custo de mana</label>
          <select id="cost" value={filters.cost} onChange={(e) => updateFilter({ cost: e.target.value })}>
            <option value="">Todos</option>
            {COSTS.map((cost) => (
              <option key={cost} value={cost}>
                {cost}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="type">Tipo</label>
          <select id="type" value={filters.type} onChange={(e) => updateFilter({ type: e.target.value })}>
            <option value="">Todos</option>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="rarity">Raridade</label>
          <select id="rarity" value={filters.rarity} onChange={(e) => updateFilter({ rarity: e.target.value })}>
            <option value="">Todas</option>
            {Object.entries(RARITY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="set">Coleção</label>
          <select id="set" value={filters.set} onChange={(e) => updateFilter({ set: e.target.value })}>
            <option value="">Todas</option>
            {sets.map((set) => (
              <option key={set} value={set}>
                {setLabel(set)}
              </option>
            ))}
          </select>
        </div>
        <div className="field field-small">
          <label htmlFor="sort">Ordenar</label>
          <select id="sort" value={filters.sort} onChange={(e) => updateFilter({ sort: e.target.value as CardFilters["sort"] })}>
            <option value="custo">Custo</option>
            <option value="nome">Nome</option>
          </select>
        </div>
      </section>

      <div className="layout">
        <main className="main-col">
          <div className="panel-head section-head">
            <h2>Catálogo</h2>
            {state.status === "ready" && (
              <p className="summary">
                {visible.length.toLocaleString("pt-BR")} de {cards.length.toLocaleString("pt-BR")} cartas · página {currentPage} de {pages}
              </p>
            )}
          </div>
          {state.status === "loading" && <LoadingState label="Carregando cartas…" />}
          {state.status === "error" && <ErrorState message={state.message} onRetry={retry} />}
          {state.status === "ready" && visible.length === 0 && <EmptyState title="Nenhuma carta encontrada." description="Ajuste a busca ou os filtros." />}
          {pageItems.length > 0 && (
            <div className="card-grid">
              {pageItems.map((card) => (
                <CardTile
                  key={card.id}
                  card={card}
                  inDeck={countInDeck(deck, card.id)}
                  blockedReason={canAddCard(deck, card)}
                  selected={selected?.id === card.id}
                  onSelect={(c) => setSelectedId(c.id)}
                  onAdd={handleAdd}
                />
              ))}
            </div>
          )}
          {pages > 1 && (
            <nav className="pagination" aria-label="Paginação">
              <button type="button" className="btn" onClick={() => setPage(1)} disabled={currentPage <= 1}>
                « Primeira
              </button>
              <button type="button" className="btn" onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1}>
                ‹ Anterior
              </button>
              <span className="muted">
                Página {currentPage} de {pages}
              </span>
              <button type="button" className="btn" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pages}>
                Próxima ›
              </button>
              <button type="button" className="btn" onClick={() => setPage(pages)} disabled={currentPage >= pages}>
                Última »
              </button>
            </nav>
          )}
        </main>

        <aside className="side">
          <DeckBuilder
            deck={deck}
            cards={deckCards}
            message={message}
            onAdd={(id) => {
              const card = cardsById.get(id);
              if (card) handleAdd(card);
            }}
            onRemove={(id) => {
              setDeck((current) => removeCard(current, id));
              setMessage("");
            }}
            onClassChange={handleClassChange}
            onNameChange={(name) => setDeck((current) => ({ ...current, name }))}
            onClear={() => {
              setDeck((current) => ({ ...current, entries: [] }));
              setMessage("Baralho limpo.");
            }}
          />
          {selected && (
            <CardDetail card={selected} inDeck={countInDeck(deck, selected.id)} blockedReason={canAddCard(deck, selected)} onAdd={handleAdd} />
          )}
        </aside>
      </div>

      <footer className="footer muted small">
        Dados do HearthstoneJSON, sem chave. Hearthstone é marca da Blizzard Entertainment.
      </footer>
    </div>
  );
}
