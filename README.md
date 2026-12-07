# Quiz de Comandantes

Quiz que recomenda 5 comandantes de Magic: The Gathering (formato Commander) para quem está começando.

## Rodar o site

Precisa de Node 22 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera a versão final em dist/
```

Pra publicar na Vercel ou na Netlify, importe o repositório: o comando de build é `npm run build` e a pasta de saída é `dist`. O site usa endereços com `#` (como `#/quiz`), então não precisa de nenhuma configuração extra de rotas.

O que roda ao vivo no navegador: busca de cartas, imagens e preços (Scryfall) e cotação do dólar (AwesomeAPI). O histórico de rodadas fica guardado no próprio navegador de cada pessoa.

## Dados

Os dados já gerados ficam em `data/`, então o site funciona sem rodar nada.

| Arquivo | Conteúdo |
|---|---|
| `data/curation.json` | Os comandantes escolhidos, por grupo de cor |
| `data/commanders.json` | Índice leve usado pelo quiz: cores, universo, perfil de estratégias/motor/mesa/tribos, complexidade (1–3), preço da versão barata |
| `data/commanders/<slug>.json` | Detalhe de cada comandante: lista barata completa, curva de mana, tipos de carta, melhorias, combos |

### Regerar os dados

Precisa de Node 22 ou mais novo. Leva cerca de 1 hora na primeira vez (são uns 1.500 comandantes), porque as consultas vão devagar pra respeitar os sites. Depois disso, tudo fica guardado em `.cache/` e as próximas rodadas são rápidas.

```bash
npm run data
```

Ou passo a passo:

1. `npm run data:curate`: escolhe os comandantes (Scryfall + popularidade no EDHREC).
2. `npm run data:fetch`: baixa a página de cada comandante no EDHREC, a lista média barata e os combos do Commander Spellbook.
3. `npm run data:build`: gera os arquivos de `data/`.
4. `npm run data:arts`: acha as versões sem borda, full art, showcase e de arte estendida de cada comandante.
5. `npm run data:describe`: escreve o resumo e o plano de jogo em português de cada comandante.

### Regras da curadoria (em `scripts/01-curate.mjs`)

- 80 comandantes por grupo mono, 70 por grupo de 2 cores, 60 por grupo de 3 cores (ou todos os que existirem), 40 de 4–5 cores e 40 incolores (`PER_MONO`, `PER_TWO` etc.).
- Tipos de criatura com poucas opções (`TRIBE_FILL`) ganham uma cota de até 8 comandantes, vindos da tag da tribo no EDHREC ou de comandantes que citam o tipo no texto.
- Dos universos expandidos, só entram Final Fantasy e Avatar, com até 8 de cada 30 vagas de cada grupo (`UB_SHARE`).
- Os outros universos expandidos e o Secret Lair ficam de fora (`BLOCKED_SETS`).
- Pares de "partner" ficam de fora.

### Ajustar o perfil dos comandantes

`scripts/taxonomy.mjs` traduz as tags do EDHREC para as dimensões do quiz. Pra mudar o que conta como "Exército de fichas", por exemplo, edite as tags dessa entrada e rode `npm run data:build`.

## Fontes e créditos

- [Scryfall](https://scryfall.com): cartas, imagens, preços (USD)
- [EDHREC](https://edhrec.com): popularidade, temas, listas médias e sinergia
- [Commander Spellbook](https://commanderspellbook.com): combos

Magic: The Gathering é marca da Wizards of the Coast. Este é um projeto de fã, sem fins lucrativos, conforme a Fan Content Policy da Wizards.
