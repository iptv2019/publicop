# Automação diária — PolictsAnalysis Brasil (Opção A)

Painel único focado em **notícias do Governo Brasileiro**, com fontes exclusivamente
jornalísticas. Nenhuma conta de político, influenciador, cidadão ou página pessoal entra
no corpus.

## Agenda

- **Todos os dias às 12:00 de Brasília** (UTC−3, sem horário de verão) = **15:00 UTC**.
- Cron do GitHub Actions: `0 15 * * *` em `.github/workflows/update-news.yml`.
- O GitHub pode atrasar alguns minutos em horários de pico; há também o disparo manual
  (`workflow_dispatch`) e o botão **“Buscar agora”** no painel.

## Pipeline

1. **Coleta** — `scripts/ingest.mjs` lê 12 feeds RSS de 11 veículos:
   g1 (Política e Economia), Folha de S.Paulo (Poder), O Globo (Política), Estadão,
   UOL/CartaCapital, Valor Econômico, Metrópoles, Poder360, CNN Brasil, Jornal de
   Brasília e Exame.
2. **Curadoria** — mantém apenas manchetes com palavras-chave de governo/política,
   descarta pautas fora do escopo (esporte, entretenimento, consumo), limita a 45 dias
   e remove duplicatas por manchete normalizada e link.
3. **Classificação** — atribui tema, assunto (Governo/Lula/Flávio) e tom da manchete por
   palavras-chave. Engajamento e alcance são **estimativas determinísticas** (não são
   métricas oficiais do X) e estão sinalizados na interface.
4. **Publicação** — grava `src/data/feed.json` (até 400 matérias), faz commit e rebuild.
   O painel importa o JSON no build; KPIs, gráficos, insights e tabela recalculam.

## Busca no painel

O botão **Buscar agora** consulta `/api/news`, que lê os mesmos feeds diretamente na
Netlify. O painel combina o resultado com o snapshot e mantém um cache no navegador.
Se a coleta falhar, as matérias anteriores continuam disponíveis.

O snapshot de teste cobre publicações até **05/12/2026**, no horário de Brasília. Em
**06/12/2026**, a busca automática ao abrir o painel fica suspensa para que o clique
seja o primeiro a trazer as matérias do dia. Para repetir o teste, abra uma nova
janela anônima. Fora desse intervalo, o painel tenta atualizar ao abrir depois das
12h, uma vez por dia.

## Comandos

```bash
node scripts/ingest.mjs --dry-run   # simula, sem gravar
node scripts/ingest.mjs             # atualiza src/data/feed.json
node scripts/ingest.mjs --through=2026-12-05 # limita o snapshot a publicações até 05/12 (Brasília)
npm run build                       # recompila o painel
```

## Ajustes comuns

- **Mudar o horário:** altere o cron (`0 15 * * *`) e o texto em
  `src/lib/live.ts` → `REFRESH_HOUR_BRASILIA` / `REFRESH_CRON_UTC`.
- **Adicionar/remover veículo:** edite `SOURCES` em `src/lib/live.ts` e no script,
  e o metadado do veículo em `src/lib/data.ts` (`OUTLETS`).
- **Publicar:** conecte o job `ingest` ao seu deploy (Pages, Vercel, Netlify) ou mantenha
  a publicação automática pelo seu provedor a cada push do commit do robô.

## Escopo (Opção A)

O painel tem uma única página — Governo Brasileiro — sem as abas individuais de Lula e
Flávio Bolsonaro. As notícias sobre ambos continuam entrando quando são do governo
(ministérios, Congresso, STF, economia etc.) e podem ser filtradas por veículo, tema,
tom e região.

## Modelo de aprovação e avaliação

A página inicial exibe, logo após a apresentação, o modelo de
aprovação/reprovação e avaliação (Ótimo, Bom, Ruim, Péssimo e Regular)
alinhado ao painel Muse de aprovação: mesmo método, mesma âncora e mesmo
levantamento histórico, vinculados ao site em 11/12/2026 a pedido de Antone.
A decisão anterior de manter os dois modelos independentes foi substituída
por esse alinhamento total.

- Âncora única: pesquisa de referência, campo de 25 a 29/11/2026, divulgada em
  02/12/2026 — aprovação 48%, desaprovação 49,2%, não sabe 2,7%;
  Ótimo/Bom 38,7%, Ruim/Péssimo 45,4%, Regular 15,9%. Nenhuma outra pesquisa entra.
  Redistribuindo o "não sabe", o nível de partida em 29/11 é
  Aprovação 49,4% / Reprovação 50,6% e Ótimo 11,1%, Bom 27,6%, Ruim 25,9%,
  Péssimo 19,5%, Regular 15,9% (a divisão interna de Ótimo/Bom segue a
  proporção 10:25 e a de Ruim/Péssimo, 20:15).
- Histórico travado de 30/11 a 11/12/2026 em `src/data/approvalHistory.ts`:
  as mesmas 158 matérias classificadas do painel (título com link para a
  fonte, veículo, tema, sentimento, peso e resumo), agrupadas por dia na
  seção expansível "Levantamento histórico vinculado", e os mesmos saldos
  diários S: 30/11 −2,5; 01/12 +1,5; 02/12 −4,5; 03/12 −1,0; 04/12 +0,5;
  05/12 −2,0; 06/12 −1,0; 07/12 +1,1; 08/12 −2,6; 09/12 −1,1; 10/12 +3,5;
  11/12 +3,8 (parcial das 22h44). Resultado conferido: 10/12 fecha em
  46,5%/53,5% e 11/12 em 47,9%/52,1%, com Ótimo 10,7%, Bom 26,8%,
  Ruim 26,5%, Péssimo 19,9% e Regular 16,1%.
- Movimentos diários: aprovação `+0,35 × S`; Ótimo `+0,08 × S`;
  Bom `+0,20 × S`; Ruim `−0,14 × S`; Péssimo `−0,10 × S`;
  Regular `−0,04 × S` ponto percentual. Percentuais com uma casa decimal,
  fechando exatamente 100,0% (ajuste da diferença na maior categoria).
- Depois do histórico vinculado, o modelo só avança pela sincronização com
  o painel Muse nas três atualizações diárias (08h, 12h e 23h59,
  America/Sao_Paulo): cada atualização grava em
  `src/data/approvalHistory.ts` as mesmas matérias classificadas e os mesmos
  saldos do painel, de modo que site e painel exibam números idênticos.
  Entre sincronizações, a série termina exatamente no último dia
  sincronizado (`APPROVAL_HISTORY_END`).
- A coleta RSS automática do site continua existindo para o restante da
  página — GitHub Actions diária às 12h gravando `src/data/feed.json`,
  busca ao vivo via `/api/news` e o botão "Buscar agora" — mas **não
  alimenta mais o modelo de aprovação**: nenhum dia é calculado do corpus
  do site. Reancorar em outra pesquisa só com pedido expresso.

É uma estimativa editorial ancorada numa única pesquisa e movida pela
cobertura jornalística, não uma medição direta e contínua da opinião da
população. Cenários eleitorais e rejeição não entram no site.
