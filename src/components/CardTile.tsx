import { useState } from "react";
import { cardImageUrl } from "../services/hearthstone";
import type { Card } from "../types/hearthstone";
import { classLabel, rarityLabel, typeLabel } from "../utils/hearthstone";

interface Props {
  card: Card;
  inDeck: number;
  blockedReason: string | null;
  selected: boolean;
  onSelect: (card: Card) => void;
  onAdd: (card: Card) => void;
}

export function CardArt({ card }: { card: Card }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className={`card-art fallback rarity-${card.rarity.toLowerCase()}`} aria-hidden="true">
        <span className="fallback-cost">{card.cost}</span>
        <span className="fallback-name">{card.name}</span>
        <span className="small">{typeLabel(card.type)}</span>
      </div>
    );
  }
  return <img className="card-art" src={cardImageUrl(card.id)} alt={`Carta ${card.name}`} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

export function CardTile({ card, inDeck, blockedReason, selected, onSelect, onAdd }: Props) {
  return (
    <article className={`card-tile${selected ? " is-selected" : ""}`}>
      <button type="button" className="card-open" onClick={() => onSelect(card)} aria-pressed={selected} aria-label={`Ver detalhes de ${card.name}`}>
        <CardArt card={card} />
      </button>
      <div className="card-meta">
        <strong className="card-name" title={card.name}>
          {card.name}
        </strong>
        <span className="muted small">
          {card.cost} de mana · {classLabel(card.cardClass)} · {rarityLabel(card.rarity)}
        </span>
      </div>
      <button
        type="button"
        className="btn btn-small btn-primary"
        onClick={() => onAdd(card)}
        disabled={blockedReason !== null}
        title={blockedReason ?? undefined}
        aria-label={`Adicionar ${card.name} ao baralho`}
      >
        + Baralho{inDeck > 0 ? ` (${inDeck})` : ""}
      </button>
    </article>
  );
}
