# Prompt: identidade própria do NutryCal

> Use este prompt sempre que for criar ou alterar telas, textos ou fluxos do NutryCal.

## Contexto

O NutryCal é um contador de calorias e nutrição. Ele oferece o mesmo **tipo de funcionalidade** que existe em outros apps da categoria: diário alimentar, metas de calorias e macros, busca e leitura de código de barras, registro de peso, exercício, água, jejum, sono e glicose, receitas, amigos e assinatura paga.

Funcionalidades e ideias genéricas podem existir em vários apps. O que **não pode** ser copiado de nenhum concorrente, em especial do MyFitnessPal, é a **expressão**:

- nome, logotipo, cores e estilo visual;
- textos (títulos, botões, frases de venda, onboarding, ajuda);
- nomes de recursos e de planos;
- organização e sequência das telas;
- ilustrações, ícones e fotos.

## Objetivo

Revisar o app inteiro e trocar tudo o que reproduz a expressão do MyFitnessPal por uma versão própria do NutryCal, **sem perder nenhuma funcionalidade** e **sem quebrar os dados já salvos** no banco.

## Regras

1. **Funcionalidade fica, expressão muda.** Cada tela continua fazendo o que faz, mas com textos, nomes e layout próprios.
2. **Nada de tradução literal.** Nenhum texto pode ser a tradução de uma frase do MyFitnessPal. Isso vale para "Remaining = Goal − Food + Exercise", "Base Goal", "Complete Diary", "Quick Add", "Recipes, Meals & Foods", "Apps & Devices", "Privacy Center", "Sign up for free", "Select up to three goals", a lista de metas e hábitos do onboarding e os exemplos de profissões dos níveis de atividade.
3. **Navegação própria.** Não usar a barra Painel / Diário / + / Progresso / Mais. O NutryCal usa Início / Refeições / Evolução / Perfil, com o botão de adicionar flutuante no canto, fora da barra.
4. **Painel próprio.** Não usar o carrossel de cartões com pontinhos (Calorias → Macros → cartões bloqueados), nem os cartões Passos / Exercício / Peso nessa ordem, nem o cabeçalho avatar / logo / botão de teste / sino.
5. **Plano pago com nome próprio: "NutryCal Plus"**, com as cores da marca (verde-esmeralda e ciano). Nada de dourado nem de coroa amarela.
6. **Onboarding próprio e curto**, com 5 passos: você → corpo → rotina → meta (com prévia da meta de calorias) → conta. Sem telas motivacionais de transição, sem "selecione até três metas" e sem a lista de hábitos.
7. **Sem recursos falsos.** Remover o que só finge funcionar: botão "Sincronizar" com mensagem fixa, "Sequência de 1 dia, 0 kg ganhos" fixo, "Completar diário" que só mostra um aviso, cartão de passos sem integração e ícones sem ação.
8. **Compatibilidade de dados.** Os valores internos salvos no banco não mudam. Entre eles: `nivel_atividade` ("Não muito ativo"…), `meta_semanal` ("Perder 0,5 kg por semana"…), nomes de refeição ("Café da manhã"…), a coluna `premium` e os nomes de tabelas. Mudam só os rótulos mostrados ao usuário.
9. **Todos os idiomas.** Todo texto novo ou alterado precisa existir em pt, en, es, fr e de, em `src/lib/i18n/translations.js`.
10. **Termos genéricos são permitidos.** Calorias, macros, proteínas, café da manhã, almoço, jantar, lanches, água, peso e jejum são o vocabulário comum da área.

## Identidade do NutryCal

- **Tom:** direto, acolhedor, em segunda pessoa ("você"), frases curtas, sem exageros de marketing.
- **Cores:** fundo zinco escuro; primária esmeralda (#059669); destaque do Plus em gradiente esmeralda → ciano (#10b981 → #06b6d4).
- **Logotipo:** o "N" em anel, que já é próprio (`src/components/Logo.jsx`).
- **Vocabulário da marca:**
  - "Refeições" no lugar de "Diário";
  - "Evolução" no lugar de "Progresso";
  - "Saldo do dia" no lugar de "Restantes";
  - "Consumido" / "Queimado" / "Meta do dia";
  - "NutryCal Plus" no lugar de "Premium".

## Entrega

1. Alterações no código seguindo as regras acima.
2. `npm run build` passando.
3. Commit e push na `main`; a Vercel publica sozinha.
4. Resumo do que mudou e do que ainda pode lembrar outro app.

> Aviso: este prompt reduz o risco, mas não substitui a opinião de um advogado de propriedade intelectual antes do lançamento.
