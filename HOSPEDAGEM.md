# Como hospedar o PolictsAnalysis Brasil (Opção A) de graça

O site é **100% estático**: o build gera `dist/index.html` (JS e CSS embutidos) + `favicon.svg`
e `robots.txt`. Não há servidor, banco de dados nem variáveis secretas. Por isso qualquer
hospedagem de arquivos estáticos funciona no plano gratuito.

---

## Opção 1 — Netlify (recomendada: mais simples + atualiza sozinha)

**Custo:** R$ 0 (plano Free, 100 GB/mês de banda).

1. Crie uma conta em <https://app.netlify.com/signup> usando o GitHub.
2. **Add new site → Import an existing project → GitHub** e escolha o repositório.
3. Confira as configurações (já vêm do `netlify.toml`):
   - Build command: `npm run build`
   - Publish directory: `dist`
4. Clique em **Deploy**. Em ~1 minuto o site fica em `https://SEU-SITE.netlify.app`.
5. O robô das 12h faz commit de `src/data/feed.json`; o Netlify detecta o push e
   **republica automaticamente** com as notícias novas.

Para publicar sem GitHub (teste rápido): rode `npm run build` e arraste a pasta `dist`
em <https://app.netlify.com/drop>. É grátis, mas nesse modo você precisa repetir o
arraste todo dia.

---

## Opção 2 — Cloudflare Pages (banda ilimitada grátis)

1. Conta em <https://dash.cloudflare.com/sign-up> → **Workers & Pages → Create → Pages
   → Connect to Git**.
2. Escolha o repositório e preencha:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Build output directory: `dist`
3. **Save and Deploy**. URL: `https://SEU-SITE.pages.dev`.
4. Cada push do robô diário gera um novo deploy automático.

---

## Opção 3 — GitHub Pages (grátis, tudo dentro do GitHub)

Já deixei o workflow pronto em `.github/workflows/deploy-pages.yml`.

1. Suba o projeto para um repositório no GitHub (pode ser **público**; no plano Free,
   Pages para repositório privado exige GitHub Pro).
2. No repositório: **Settings → Pages → Source: GitHub Actions**.
3. Aba **Actions → “Deploy do painel (GitHub Pages)” → Run workflow**.
4. Em ~2 minutos o site fica em `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.
5. A partir daí ele republica a cada push (inclusive o commit diário das notícias) e
   também às 12h10 de Brasília como backup.

> Funciona em subpasta (`/NOME-DO-REPO/`) porque o build é single-file e o favicon usa
> caminho relativo. Não é preciso mexer em `vite.config.ts`.

---

## Opção 4 — Vercel (grátis para uso pessoal)

1. <https://vercel.com/new> → importe o repositório.
2. O `vercel.json` já define: build `npm run build`, saída `dist`, framework Vite.
3. **Deploy**. URL: `https://SEU-SITE.vercel.app`.

---

## Comparativo rápido

| Serviço | Plano free | Deploy automático no push | Banda | Facilidade |
|---|---|---|---|---|
| Netlify | Sim | Sim | 100 GB/mês | ★★★★★ |
| Cloudflare Pages | Sim | Sim | Ilimitada | ★★★★☆ |
| GitHub Pages | Sim (repo público) | Sim (Actions) | ~100 GB/mês | ★★★☆☆ |
| Vercel | Sim (pessoal) | Sim | 100 GB/mês | ★★★★★ |

Qualquer um atende de sobra: o site inteiro tem cerca de **1 MB**.

---

## Domínio próprio (opcional, não é grátis)

O subdomínio gratuito (`*.netlify.app`, `*.pages.dev`, `*.github.io`) já funciona bem.
Se quiser um domínio como `politicsanalysis.com.br`, registre no Registro.br
(~R$ 40/ano) e aponte o DNS no painel do provedor — o certificado HTTPS é gratuito e
automático em Netlify/Cloudflare/Vercel/GitHub Pages.

---

## Checklist antes de publicar

```bash
node scripts/ingest.mjs     # busca as notícias reais agora (grava src/data/feed.json)
npm run build               # gera dist/
npm run preview             # confere o site local em http://localhost:4173
```

- [ ] Repositório no GitHub com `npm run build` funcionando
- [ ] `src/data/feed.json` commitado (é ele que o build importa)
- [ ] Workflows habilitados em **Actions**
- [ ] Pages apontando para **GitHub Actions** (se usar a Opção 3)

## Perguntas frequentes

**Preciso de chave de API do X?**
Não. O painel mede a cobertura da imprensa via RSS. As métricas de engajamento e alcance
são estimativas calculadas e estão rotuladas assim na interface.

**O “Buscar agora” funciona no site publicado?**
Funciona quando os proxies CORS públicos (`api.allorigins.win`, `corsproxy.io`) estão
disponíveis; se falharem, o painel mantém o snapshot do build e avisa o usuário. A
atualização garantida é a do GitHub Actions, que roda no servidor sem CORS.

**O cron pode atrasar?**
Sim, o GitHub agenda com tolerância de alguns minutos em horários de pico. O Netlify e o
Cloudflare republicam assim que o commit chega, então o site nunca fica sem a edição
anterior.

**Posso remover o robô?**
Sim. Apague `.github/workflows/update-news.yml`. O site continua funcionando com o
`feed.json` atual e o corpus curado.
