# NutryCal

App de contagem de calorias e nutrição (PWA + app nativo via Capacitor). Interface e código em português.
Produção: https://nutrycal.vercel.app (projeto Vercel `thiagoleitebiazis-projects/nutrycal`).

## Identidade própria (obrigatório)
O app oferece funcionalidades parecidas com as de outros contadores de calorias, mas a expressão (textos, nomes, visual, navegação, onboarding) precisa ser própria e não pode lembrar o MyFitnessPal. Antes de criar ou alterar telas ou textos, siga [docs/PROMPT-identidade-propria.md](docs/PROMPT-identidade-propria.md). O plano pago se chama **NutryCal Plus** na interface; internamente o campo continua `premium`.

## Stack
- Frontend: React 18 + Vite 6, React Router 6, TanStack Query, Tailwind 3, Radix UI, Recharts, framer-motion.
- Backend: Supabase (auth + Postgres) e funções serverless da Vercel em `api/`.
- Pagamentos: Stripe na web (`api/create-checkout-session.js`, `api/stripe-webhook.js`) e RevenueCat no app nativo (`src/lib/purchases.js`).
- Notificações push: web-push com VAPID (`api/push-subscription.js`, `api/cron.js`, `public/sw.js`).
- Análise de foto de alimento: API da Anthropic (`api/analisar-foto.js`).
- Integração de saúde: OAuth com Fitbit e Google Fit (`api/oauth/`), sincronizada pelo cron.
- Mobile: Capacitor 8 (`capacitor.config.json`, appId `com.nutrycal.app`, webDir `dist`).

## Estrutura
- `src/pages/`: uma tela por arquivo; as rotas ficam em `src/App.jsx`.
- `src/api/base44Client.js`: camada de dados sobre o Supabase. O nome `base44` vem da origem do projeto; as entidades (`base44.entities.X`) mapeiam tabelas do Supabase com `list/filter/get/create/update/delete`.
- `src/lib/`: auth (`AuthContext.jsx`), i18n (`i18n/translations.js`), cálculos (`calorias.js`, `units.js`), banco de alimentos (ver seção abaixo), preços e plataforma.
- `api/`: funções serverless (Node). Usam `SUPABASE_SERVICE_ROLE_KEY` para acesso administrativo.
- `supabase.sql` + `migration_*.sql`: schema do banco. As migrations são aplicadas manualmente no SQL Editor do Supabase.
- Alias `@` aponta para `src/`.

## Comandos
- `npm install`
- `vercel env pull .env.local --environment=development`: traz as variáveis de ambiente.
- `npm run dev`: só o frontend (as rotas `/api/*` não funcionam).
- `vercel dev`: frontend + funções de `api/` localmente.
- `npm run build`: gera `dist/`.
- Deploy: automático a cada push na `main` (integração Git ↔ Vercel). `vercel` (sem `--prod`) gera um preview manual, se precisar.
- App nativo: `npm run build && npx cap sync`, depois abrir com `npx cap open android|ios`.

## Fluxo de trabalho (obrigatório)
Depois de cada alteração, sem precisar pedir confirmação:
1. `npm run build`. Se falhar, não publicar e corrigir ou avisar.
2. `git add -A`, `git commit` e `git push` para `origin/main`.
3. O push na `main` publica sozinho em https://nutrycal.vercel.app, porque o projeto da Vercel está conectado ao repositório GitHub. Não rodar `vercel --prod` (geraria deploy duplicado). Conferir com `vercel api "/v13/deployments/nutrycal.vercel.app"` (readyState READY, sha do commit).

## Variáveis de ambiente
Lista completa em `.env.example`. Nunca commitar `.env*` (exceto `.env.example`).
Em 2026-12-04, no ambiente Development da Vercel só existiam as do Supabase e do Stripe. Estas não estão configuradas em nenhum ambiente da Vercel, então as funções correspondentes não funcionam: `ANTHROPIC_API_KEY`, `FITBIT_*`, `GOOGLE_FIT_*`, `VITE_REVENUECAT_*`.
Em 2026-12-06 foi criada `LEMBRETES_TOKEN` (Production) na Vercel, com o mesmo valor no segredo `LEMBRETES_TOKEN` do GitHub Actions (o workflow Lembretes rodou com sucesso). O GitHub CLI está instalado e logado (`"C:\Program Files\GitHub CLI\gh.exe"`). Sem acesso direto ao banco (não há senha do Postgres nem token da API de gerenciamento do Supabase), as migrations continuam sendo rodadas pelo SQL Editor.

## Premium
- **Hoje o Plus está oculto** (`VITE_PLUS_ATIVO` não definida → `PLUS_ATIVO = false` em `src/lib/plano.js`): nenhuma tela de assinatura aparece, `/premium` e `/checkout` redirecionam para o Início e todos os recursos ficam liberados, inclusive a foto no servidor. Para ligar: `VITE_PLUS_ATIVO=true` na Vercel e publicar de novo. Todo elemento novo de Plus deve respeitar essa chave.
- Recursos Premium (telas envolvidas por `PremiumGate` em `src/App.jsx`): foto com IA (`/foto-alimento`, também checado no servidor em `api/analisar-foto.js`), código de barras (`/escanear`), metas personalizadas (`/metas`) e jejum (`/jejum`).
- O status vem de `user_profiles.premium` (hook `src/lib/usePremium.js`). Só o servidor altera esse campo: Stripe via `api/stripe-webhook.js`, App Store/Google Play via `api/revenuecat-webhook.js`. A trava fica em `migration_seguranca_premium.sql`.
- O app não tem anúncios. Não prometer "sem anúncios" enquanto não houver AdMob integrado.
- O portal do cliente Stripe é `POST /api/create-checkout-session?action=portal`. Fica na mesma função porque o plano Hobby da Vercel limita a 12 funções em `api/` (hoje são 12; `api/_lib/` não conta).

## App nativo
- Toda chamada a `/api` deve passar por `apiUrl()` (`src/lib/api.js`); links que saem do app usam `webUrl()`.
- As funções de `api/` chamadas pelo app aplicam `aplicarCors` (`api/_lib/cors.js`), que libera `capacitor://localhost` e `https://localhost`.

## Banco: migrations pendentes em produção (conferido em 2026-12-04)
- `migration_seguranca_premium.sql`: trava do campo premium (não dá para conferir com a chave pública).
- `migration_conexoes_saude.sql`: as tabelas `conexoes_saude` e `oauth_state` não existem em produção; sem elas o Fitbit fica "Em breve".
- `migration_agua.sql`: a tabela `registro_agua` não existe; até rodar, a água fica no aparelho (fallback em `Diario.jsx`).
- `migration_fase3.sql`: `plano_refeicoes`, `feed_publicacoes`/`feed_curtidas`/`feed_comentarios`, `mensagens` e a função `sao_amigos` (regras de acesso só entre amigos). Até rodar, o planejador fica no aparelho e feed/mensagens mostram "disponível em breve" (`src/lib/social.js` lança `SocialIndisponivel`).
- `migration_fase2.sql`: tabelas `registro_medidas`, `fotos_evolucao` (+ bucket privado `fotos-evolucao` no Storage) e `lembretes`. Até rodar, medidas e horários de lembretes ficam no aparelho (`src/lib/entidade.js`), fotos ficam no IndexedDB (`src/lib/fotosEvolucao.js`) e os lembretes não são enviados.
- `migration_diario_porcoes.sql`: colunas `quantidade`/`unidade`/`base` (diário), `series`/`repeticoes`/`carga_kg` (exercício) e `meta_agua` (perfil). Até rodar, `src/lib/registros.js` grava sem elas (PGRST204 → repete sem as colunas) e a meta de água fica no aparelho.
- `migration_banco_alimentos.sql`: tabelas `alimentos_comunidade` (+ função `usar_alimento_comunidade`) e `refeicoes_salvas` (até rodar, ficam no aparelho) e colunas de nutrientes extras (`gordura_trans`/`_mono`/`_poli`, `calcio`, `ferro`, `vitamina_a`, `vitamina_c`) no diário e no plano. Até rodar, a busca usa só as tabelas oficiais e o Open Food Facts, alimentos criados ficam só em "Meus alimentos" e `registros.js` grava sem os nutrientes extras.
- Auth em produção: `mailer_autoconfirm = true` (cadastro entra direto, sem confirmar e-mail).

## Testes de interface
Não há suíte no repositório. As verificações foram feitas com Playwright contra `vite` local e um Supabase simulado em memória (nada toca produção).

## Paridade de funcionalidades com o MyFitnessPal
Funcionalidades equivalentes são permitidas; a expressão segue o prompt de identidade própria. Etapa 1 feita (porções em g/porção com base recalculável em `src/lib/porcoes.js`, editar registro, copiar de ontem, adição rápida, frequentes, projeção de peso, banco de exercícios por MET em `src/lib/exercicios.js`, musculação, sequência, metas em %, meta de água, gráfico semanal, exportar CSV). Etapa 2 feita: medidas corporais e fotos de evolução (abas em Evolução) e lembretes com horário (Configurações; enviados por `api/cron.js?job=lembretes`, disparado de hora em hora por `.github/workflows/lembretes.yml` com o segredo `LEMBRETES_TOKEN`). Etapa 3 feita: planejador de refeições com lista de compras (`/planejador`), feed com curtidas e comentários e mensagens entre amigos (abas em Amigos; "Concluir o dia" pode compartilhar), importar receita por link (`/api/search-food?receita_url=`, com bloqueio de endereços internos) e receitas com rendimento em porções. Banco de alimentos feito (seção acima). Falta (precisa do app nativo): Saúde/Health Connect.

## Banco de alimentos
A busca (`src/lib/useBuscaAlimentos.js`, usada no Diário, Planejador e Receitas) junta, nesta ordem:
1. Meus alimentos.
2. Tabela oficial do idioma, buscada no aparelho (`src/lib/bancoAlimentos.js`): `public/dados/alimentos-pt.json` para pt: IBGE POF 2008-2009 (~2 mil alimentos e preparações, 11 mil medidas caseiras) e TACO 4ª ed. (~600 ingredientes, com as medidas do IBGE quando o alimento e o preparo coincidem). `alimentos-en.json` para en e es: USDA FNDDS (~5,4 mil) e SR Legacy (~7,7 mil, inclui redes de restaurante dos EUA), CC0. `alimentos-fr.json`: CIQUAL 2025 da Anses (~3,5 mil, Etalab 2.0). `alimentos-de.json`: Schweizer Nährwertdatenbank do BLV (~1,2 mil, uso comercial liberado citando a fonte; termos suíços como "Poulet" e "Rahm" têm sinônimos do alemão padrão). Em fr/de, com menos de 5 resultados a busca completa com a USDA. Não há tabela espanhola livre para software (a BEDCA exige autorização). Os arquivos são gerados por `scripts/gerar-banco-alimentos.mjs` (pt, en) e `scripts/gerar-banco-europa.mjs` (fr, de), com instruções no topo; acentos, sinônimos como "pão francês" → "Pão de sal" e os alimentos em destaque ficam lá. A busca normaliza ß/œ/æ ("Weißbrot" → "weissbrot").
3. Comunidade NutryCal (`src/lib/comunidade.js`, tabela `alimentos_comunidade`): o que as pessoas criam e marcam para compartilhar. Valores implausíveis (calorias × macros) não são publicados.
4. Produtos de marca do Open Food Facts (`/api/search-food`, com `pagina` para "Ver mais produtos"). Vêm primeiro os vendidos no país da pessoa: o app manda `pais` com a região do aparelho (`paisDoAparelho()`: pt-PT → PT, es-MX → MX) e, sem ela, vale o país padrão do idioma (pt → BR, es → ES, fr → FR, de → DE; en não filtra). A busca devolve `brands` como lista de etiquetas (`["xx:camil"]`): `primeiraMarca()` em `openFoodFacts.js` trata os dois formatos.

Ao abrir um resultado, a porção sugerida é a última usada para aquele alimento (`ultimaPorcao`). Busca por voz: botão de microfone no campo de busca, só onde o navegador tem reconhecimento de fala (`src/lib/voz.js`; o WebView do Android não tem). `src/lib/fala.js` separa quantidade e medida do alimento ("duas conchas de feijão" busca "feijão" e abre com 2 conchas). Refeições salvas ("Salvar refeição" no Diário, aba Refeições ao adicionar) ficam em `refeicoes_salvas`, com reserva no aparelho.

O código de barras procura no Open Food Facts e depois na comunidade. Se não achar em nenhum, abre o cadastro com o código, que vai para a comunidade. As porções (`src/lib/porcoes.js`) aceitam gramas, ml, porção da embalagem e medidas caseiras (`m0`, `m1`… em `base.medidas`). A fonte dos dados aparece no rodapé da busca: IBGE pede citação e o Open Food Facts é ODbL.

## Observações
- Google Fit foi removido: o Google desligou a API do Google Fit. A única integração de saúde é o Fitbit.
- As pastas nativas `android/` e `ios/` não estão no repositório (estavam no `.vercelignore` e o código foi recuperado de um deploy da Vercel).
- O bundle principal tem cerca de 1,3 MB; vale dividir com `lazy()` como já foi feito em `FotoAlimento` e `EscanearCodigo`.
