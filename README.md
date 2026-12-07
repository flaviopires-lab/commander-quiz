# Commanderly

**Qual comandante de Magic combina com você?** Fiz o Commanderly para responder essa pergunta.

👉 **[commanderquiz.netlify.app](https://commanderquiz.netlify.app)**

Commander é o formato de Magic mais jogado entre amigos, mas a primeira escolha assusta: são milhares de comandantes, e a maioria dos guias parte do princípio de que você já sabe o que quer. Eu queria algo que perguntasse do jeito que a gente conversa numa mesa: você gosta de atacar cedo ou de controlar o jogo? Prefere um exército de criaturas ou um combo esperto? Quanto quer gastar?

Você responde umas dez perguntas e o site sugere cinco comandantes. Cada sugestão vem com o motivo de ter combinado com você e a versão mais barata do deck, já com a curva de mana e as cartas que valem a pena comprar depois.

## O que tem no site

- **O quiz**, com cerca de 1.500 comandantes no banco, das 5 cores e de todas as combinações entre elas.
- **Uma página para cada comandante**, com:
  - uma explicação em português do que a habilidade faz e de como montar o deck em volta dela, no lugar do texto da carta em inglês;
  - pontos fortes e fracos do deck (se compra muitas cartas, se sofre com limpezas de mesa, se depende demais do comandante…);
  - a lista barata completa, com preços em reais pela cotação do dia;
  - as versões alternativas da carta (sem borda, showcase, arte estendida), cada uma com seu preço.
- **Busca de cartas** e um **histórico** das suas rodadas, que fica guardado só no seu navegador.
- **Link para compartilhar o resultado** com os amigos.

## Rodando na sua máquina

Você precisa do Node 22 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera a versão final em dist/
```

O site é estático (Vite + React). Os dados dos comandantes já vêm prontos na pasta `data/`, então dá para rodar sem baixar nada. Só três coisas são buscadas ao vivo no navegador: imagens e preços das cartas no Scryfall e a cotação do dólar na AwesomeAPI.

Uso endereços com `#` (como `#/quiz`), então dá para publicar em qualquer hospedagem de arquivos sem configurar rotas. Aqui ele roda no Netlify: o `netlify.toml` já diz como fazer o build, e cada push na `main` atualiza o site.

## Como os dados são feitos

Tudo sai de um pipeline em Node, na pasta `scripts/`. A primeira rodada leva cerca de uma hora, porque as consultas vão devagar para não sobrecarregar os sites de origem. Depois fica tudo em cache na pasta `.cache/` e as próximas rodadas são rápidas.

```bash
npm run data     # roda todas as etapas
```

| Etapa | O que faz |
|---|---|
| `data:curate` | Escolhe os comandantes, equilibrando cores e popularidade no EDHREC |
| `data:fetch` | Baixa o perfil de cada um no EDHREC, a lista média barata e os combos do Commander Spellbook |
| `data:build` | Monta os arquivos de `data/` e o perfil que o quiz usa para comparar |
| `data:arts` | Encontra as versões alternativas de cada carta |
| `data:describe` | Escreve o resumo de cada comandante em português |
| `data:traits` | Calcula os pontos fortes e fracos a partir das cartas da lista |
| `data:abilities` | Aplica as explicações das habilidades, que ficam em `content/abilities/` |
| `data:profile` | Calcula o perfil que o quiz novo usa: quanto de cada estratégia o comandante tem, os tipos de criatura e as 3 cartas típicas |

Algumas coisas que dá para mexer:

- **As explicações das habilidades** estão em `content/abilities/*.json`, no formato `"slug": ["o que faz", "como aproveitar"]`. Se encontrar alguma imprecisa, é só editar e rodar `npm run data:abilities`.
- **O que conta como cada estilo de jogo** (por exemplo, "exército de fichas") fica em `scripts/taxonomy.mjs`, que traduz as tags do EDHREC para as perguntas do quiz.
- **A curadoria** fica em `scripts/01-curate.mjs`: quantos comandantes entram por grupo de cor, quais tribos ganham vaga garantida e quais coleções ficam de fora (os pares de *partner* e a maioria dos universos expandidos, menos Final Fantasy e Avatar).

## Como medir se o resultado melhorou

Antes de mexer em pesos, rode a avaliação. Ela usa as personas de `scripts/eval/personas.json` (respostas e os comandantes que cada uma espera ver) e compara o motor antigo com o novo:

```bash
npm run data:profile                        # gera .cache/profile-base.json, que a avaliação usa
node scripts/eval/run.mjs                   # tabela com acerto, diversidade, popularidade…
node scripts/eval/run.mjs f3 --detalhe      # o top 5 de cada persona
node scripts/eval/run.mjs f3 --sensibilidade  # quais afirmações mudam o resultado
node scripts/eval/explain.mjs dimir-mill "Phenax, God of Deception"  # por que um comandante entrou ou saiu
```

O quiz antigo continua no ar para comparar: é só abrir o site com `?engine=v1` antes do `#`.

## Créditos

Nada disso existiria sem estes projetos, que eu recomendo muito:

- [Scryfall](https://scryfall.com): cartas, imagens e preços
- [EDHREC](https://edhrec.com): popularidade, temas, listas médias e sinergia
- [Commander Spellbook](https://commanderspellbook.com): combos

Magic: The Gathering é marca da Wizards of the Coast. O Commanderly é um projeto de fã, sem fins lucrativos, feito dentro da [Fan Content Policy](https://company.wizards.com/en/legal/fancontentpolicy) da Wizards. Não é produzido nem endossado pela Wizards of the Coast.

Achou um erro ou tem uma ideia? Abra uma *issue*, vou adorar saber.
