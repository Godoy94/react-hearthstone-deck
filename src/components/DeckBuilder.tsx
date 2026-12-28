import type { Deck } from "../types/hearthstone";
import { DECK_SIZE, HERO_CLASSES, classLabel, deckStats, deckTotal, manaCurve, type DeckCard } from "../utils/hearthstone";
import { ManaCurve } from "./ManaCurve";

interface Props {
  deck: Deck;
  cards: DeckCard[];
  message: string;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onClassChange: (heroClass: string) => void;
  onNameChange: (name: string) => void;
  onClear: () => void;
}

export function DeckBuilder({ deck, cards, message, onAdd, onRemove, onClassChange, onNameChange, onClear }: Props) {
  const total = deckTotal(deck);
  const stats = deckStats(cards);
  return (
    <section className="panel deck" aria-labelledby="deck-title">
      <div className="panel-head">
        <h2 id="deck-title">
          Baralho <span className={total === DECK_SIZE ? "deck-count complete" : "deck-count"}>{total}/{DECK_SIZE}</span>
        </h2>
        {deck.entries.length > 0 && (
          <button type="button" className="btn btn-small btn-ghost" onClick={onClear}>
            Limpar
          </button>
        )}
      </div>
      <div className="deck-fields">
        <div className="field">
          <label htmlFor="deck-name">Nome do baralho</label>
          <input id="deck-name" value={deck.name} maxLength={40} onChange={(event) => onNameChange(event.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="deck-class">Classe</label>
          <select id="deck-class" value={deck.heroClass} onChange={(event) => onClassChange(event.target.value)}>
            <option value="">Qualquer classe</option>
            {HERO_CLASSES.map((heroClass) => (
              <option key={heroClass} value={heroClass}>
                {classLabel(heroClass)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${(total / DECK_SIZE) * 100}%` }} />
      </div>
      {message && (
        <p className="deck-message" role="status">
          {message}
        </p>
      )}
      <ManaCurve buckets={manaCurve(cards)} />
      <p className="muted small deck-stats">
        Custo médio: {stats.averageCost.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} · Lacaios: {stats.minions} · Feitiços: {stats.spells} · Armas:{" "}
        {stats.weapons}
      </p>
      {cards.length === 0 ? (
        <p className="muted">Seu baralho está vazio. Use “+ Baralho” nas cartas do catálogo.</p>
      ) : (
        <ul className="deck-list">
          {cards.map(({ card, count }) => (
            <li key={card.id} className={`deck-item rarity-${card.rarity.toLowerCase()}`}>
              <span className="deck-cost">{card.cost}</span>
              <span className="deck-name" title={card.name}>
                {card.name}
              </span>
              {count > 1 && <span className="deck-copies">x{count}</span>}
              <span className="deck-actions">
                <button type="button" className="btn btn-small" onClick={() => onRemove(card.id)} aria-label={`Remover uma cópia de ${card.name}`}>
                  −
                </button>
                <button type="button" className="btn btn-small" onClick={() => onAdd(card.id)} aria-label={`Adicionar mais uma cópia de ${card.name}`} disabled={total >= DECK_SIZE}>
                  +
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="muted small">O baralho fica salvo no navegador (localStorage).</p>
    </section>
  );
}
