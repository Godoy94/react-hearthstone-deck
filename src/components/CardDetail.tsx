import type { Card } from "../types/hearthstone";
import { classLabel, rarityLabel, setLabel, typeLabel } from "../utils/hearthstone";
import { CardArt } from "./CardTile";

interface Props {
  card: Card;
  inDeck: number;
  blockedReason: string | null;
  onAdd: (card: Card) => void;
}

export function CardDetail({ card, inDeck, blockedReason, onAdd }: Props) {
  return (
    <section className="panel detail" aria-labelledby="card-detail-title">
      <h2 id="card-detail-title">Detalhes da carta</h2>
      <div className="detail-body">
        <CardArt card={card} />
        <div>
          <h3 className="detail-name">{card.name}</h3>
          <dl className="meta-list">
            <div>
              <dt>Custo</dt>
              <dd>{card.cost} de mana</dd>
            </div>
            <div>
              <dt>Tipo</dt>
              <dd>{typeLabel(card.type)}</dd>
            </div>
            <div>
              <dt>Classe</dt>
              <dd>{(card.classes.length > 0 ? card.classes : [card.cardClass]).map(classLabel).join(", ")}</dd>
            </div>
            <div>
              <dt>Raridade</dt>
              <dd>{rarityLabel(card.rarity)}</dd>
            </div>
            <div>
              <dt>Coleção</dt>
              <dd>{setLabel(card.set)}</dd>
            </div>
            {card.attack !== null && (
              <div>
                <dt>Ataque</dt>
                <dd>{card.attack}</dd>
              </div>
            )}
            {card.health !== null && (
              <div>
                <dt>Vida</dt>
                <dd>{card.health}</dd>
              </div>
            )}
            {card.durability !== null && (
              <div>
                <dt>Durabilidade</dt>
                <dd>{card.durability}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
      {card.text && <p className="card-text">{card.text}</p>}
      {card.flavor && <p className="muted small flavor">“{card.flavor}”</p>}
      <div className="detail-actions">
        <button type="button" className="btn btn-primary" onClick={() => onAdd(card)} disabled={blockedReason !== null}>
          Adicionar ao baralho{inDeck > 0 ? ` (${inDeck} no baralho)` : ""}
        </button>
        {blockedReason && <span className="muted small">{blockedReason}</span>}
      </div>
    </section>
  );
}
