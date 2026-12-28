# Hearthstone Deck — Catálogo e Construtor de Baralho

Catálogo de cartas de **Hearthstone** em português (pt-BR) com busca, filtros por classe, custo de mana, tipo, raridade e coleção, e um construtor de baralho de até 30 cartas com curva de mana em SVG. Os dados vêm do HearthstoneJSON, sem chave.

![Preview](docs/screenshot.png)

## Funcionalidades

- **Catálogo completo** de cartas colecionáveis em português, com a arte oficial renderizada de cada carta.
- **Busca** por nome ou texto da carta (sem diferenciar acentos).
- **Filtros** por classe (incluindo neutras e cartas multiclasse), custo de mana (0 a 7+), tipo, raridade e coleção, além de ordenação por custo ou nome.
- **Paginação** de 24 cartas por página para manter a navegação rápida mesmo com milhares de cartas.
- **Detalhes da carta**: custo, tipo, classe, raridade, coleção, ataque, vida/durabilidade, texto e texto ilustrativo.
- **Construtor de baralho** com até 30 cartas, limite de 2 cópias por carta (1 para lendárias) e validação de classe.
- **Curva de mana em SVG** e estatísticas (custo médio, lacaios, feitiços e armas).
- **Baralho salvo no `localStorage`**, com nome e classe.
- **Estados completos**: carregamento, erro com nova tentativa e estados vazios; cartas sem arte recebem um cartão alternativo.

## API Pública Consumida

- **HearthstoneJSON pt-BR (sem chave)**: `https://api.hearthstonejson.com/v1/latest/ptBR/cards.collectible.json`
- **Artes das cartas**: `https://art.hearthstonejson.com/v1/render/latest/ptBR/256x/{id}.png`

Visuais de herói (coleção `HERO_SKINS`) são removidos do catálogo.

## Stack

- **React 19.3.1** + **TypeScript (strict)**
- **Vite 8.4.6**
- **ESLint** + **typescript-eslint**
- **Vitest 5.1.2** + **Testing Library** + **jsdom** (34 testes com `fetch` mockado)
- **GitHub Actions CI** em Node.js 22

## Estrutura de Pastas

```text
src/
├── components/      # CardTile, CardDetail, DeckBuilder, ManaCurve e estados
├── hooks/           # useAsync e useLocalStorage
├── services/        # Cliente HTTP do HearthstoneJSON
├── types/           # Tipagens de cartas, filtros e baralho
├── utils/           # Filtros, regras do baralho, curva de mana e traduções
├── test/            # Setup do Vitest
├── App.tsx          # Interface principal
└── main.tsx         # Ponto de entrada
```

## Como Executar

```bash
npm install
npm run dev      # ambiente de desenvolvimento
npm run lint     # análise estática com ESLint
npm test         # testes unitários e de componente (Vitest)
npm run build    # build de produção
npm run preview  # serve o build de produção
```

## Licença

Projeto de portfólio, sem afiliação com a Blizzard Entertainment. Dados fornecidos pelo [HearthstoneJSON](https://hearthstonejson.com/). Hearthstone é marca da Blizzard Entertainment.
