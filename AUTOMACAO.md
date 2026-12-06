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
