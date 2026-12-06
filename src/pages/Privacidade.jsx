import PaginaLegal from "@/components/PaginaLegal";

const CONTEUDO = {
  pt: {
    titulo: "Política de Privacidade",
    atualizado: "Última atualização: 4 de dezembro de 2026",
    contato: "Dúvidas ou pedidos sobre seus dados:",
    secoes: [
      { t: "1. Quem somos", p: ["O NutryCal é um aplicativo de registro de alimentação, atividade e hábitos de saúde. Esta política explica quais dados coletamos, por que e como você pode controlá-los, em conformidade com a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018)."] },
      { t: "2. Dados que coletamos", p: [
        "Conta: e-mail e senha (a senha é guardada de forma criptografada pelo nosso provedor de autenticação; nós não temos acesso a ela).",
        "Perfil: nome, sexo, idade, altura, peso atual e desejado, país, nível de atividade, objetivo e metas de calorias e macronutrientes.",
        "Registros que você adiciona: refeições e alimentos, exercícios, peso, água, sono, glicose, jejum, notas diárias, receitas e alimentos personalizados.",
        "Dados de saúde: peso, glicose e sono são dados pessoais sensíveis. Só os coletamos porque você os registra voluntariamente para acompanhar sua própria saúde, e você pode apagá-los a qualquer momento.",
        "Fotos de pratos (recurso do NutryCal Plus): a imagem é enviada para análise e não fica guardada por nós.",
        "Notificações: se você ativar lembretes, guardamos o identificador técnico de notificação do seu navegador ou aparelho.",
        "Integrações: se você conectar o Fitbit, guardamos os tokens de acesso necessários para ler o seu peso.",
      ] },
      { t: "3. Para que usamos", p: ["Para calcular suas metas, mostrar seu progresso, enviar lembretes que você ativou, permitir o recurso de amigos, processar a assinatura do NutryCal Plus e dar suporte. Não vendemos seus dados e não os usamos para publicidade."] },
      { t: "4. Com quem compartilhamos", p: [
        "Supabase (banco de dados e autenticação) e Vercel (hospedagem do aplicativo e dos servidores).",
        "Stripe (pagamentos no site) e App Store / Google Play com RevenueCat (assinaturas no app). Os dados do cartão são tratados diretamente por eles e nunca passam pelos nossos servidores.",
        "Anthropic (análise da foto do prato, apenas quando você usa esse recurso).",
        "Open Food Facts (o texto que você busca, os códigos de barras escaneados e a região do idioma do aparelho, como \"BR\" ou \"PT\", para mostrar primeiro os produtos do seu país).",
        "Busca por voz: quando você toca no microfone, o áudio é transcrito pelo serviço de reconhecimento de fala do seu navegador (no Chrome, pelo Google). O NutryCal recebe só o texto e não guarda o áudio.",
        "Fitbit, apenas se você conectar a integração.",
        "Amigos: quem você aceitar como amigo vê seu nome, se você registrou refeições hoje e sua sequência de dias. Para enviar um pedido de amizade, a pessoa precisa saber o seu e-mail.",
        "Comunidade: se você marcar \"Compartilhar com a comunidade\" ao criar um alimento, o nome, a marca, o código de barras e os valores nutricionais ficam visíveis na busca para todos os usuários. Seu nome não aparece. Você pode desmarcar essa opção ao criar o alimento.",
      ] },
      { t: "5. Por quanto tempo guardamos", p: ["Enquanto sua conta existir. Ao excluir a conta, apagamos seu login e todos os seus registros de forma definitiva."] },
      { t: "6. Seus direitos", p: ["Você pode acessar e corrigir seus dados no próprio aplicativo, revogar permissões (notificações, integrações) e excluir sua conta em Perfil > Privacidade e dados. Para outros pedidos previstos na LGPD, como cópia dos dados, fale conosco pelo e-mail abaixo."] },
      { t: "7. Segurança", p: ["Os dados trafegam com criptografia (HTTPS) e o banco usa regras de acesso que garantem que cada pessoa só veja os próprios registros."] },
      { t: "8. Idade mínima", p: ["O NutryCal é destinado a maiores de 18 anos, ou a adolescentes com autorização e acompanhamento dos responsáveis."] },
      { t: "9. Não é orientação médica", p: ["As informações do app são estimativas para acompanhamento pessoal e não substituem nutricionista, médico ou outro profissional de saúde."] },
      { t: "10. Mudanças nesta política", p: ["Se mudarmos esta política de forma relevante, avisaremos no aplicativo antes de a mudança valer."] },
    ],
  },
  en: {
    titulo: "Privacy Policy",
    atualizado: "Last updated: December 4, 2026",
    contato: "Questions or requests about your data:",
    secoes: [
      { t: "1. Who we are", p: ["NutryCal is an app for logging food, activity and health habits. This policy explains what data we collect, why, and how you can control it."] },
      { t: "2. Data we collect", p: [
        "Account: email and password (the password is stored encrypted by our authentication provider; we cannot see it).",
        "Profile: name, sex, age, height, current and target weight, country, activity level, goal, and calorie and macro targets.",
        "Entries you add: meals and foods, exercise, weight, water, sleep, blood glucose, fasting, daily notes, recipes and custom foods.",
        "Health data: weight, glucose and sleep are sensitive personal data. We only collect them because you log them voluntarily to follow your own health, and you can delete them at any time.",
        "Plate photos (NutryCal Plus feature): the image is sent for analysis and is not stored by us.",
        "Notifications: if you turn on reminders, we store the technical notification identifier of your browser or device.",
        "Integrations: if you connect Fitbit, we store the access tokens needed to read your weight.",
      ] },
      { t: "3. How we use it", p: ["To calculate your targets, show your progress, send reminders you turned on, power the friends feature, process the NutryCal Plus subscription and provide support. We do not sell your data or use it for advertising."] },
      { t: "4. Who we share it with", p: [
        "Supabase (database and authentication) and Vercel (app and server hosting).",
        "Stripe (web payments) and the App Store / Google Play with RevenueCat (in-app subscriptions). Card details are handled directly by them and never reach our servers.",
        "Anthropic (plate photo analysis, only when you use that feature).",
        "Open Food Facts (the text you search, the barcodes you scan and your device's language region, such as \"US\" or \"GB\", to show products from your country first).",
        "Voice search: when you tap the microphone, the audio is transcribed by your browser's speech recognition service (in Chrome, by Google). NutryCal only receives the text and does not keep the audio.",
        "Fitbit, only if you connect the integration.",
        "Friends: people you accept as friends see your name, whether you logged meals today and your day streak. To send a friend request, someone needs to know your email.",
        "Community: if you tick \"Share with the community\" when creating a food, its name, brand, barcode and nutrition values become visible in search to all users. Your name is not shown. You can untick this option when creating the food.",
      ] },
      { t: "5. How long we keep it", p: ["For as long as your account exists. When you delete your account, we permanently delete your login and all your entries."] },
      { t: "6. Your rights", p: ["You can access and correct your data in the app, revoke permissions (notifications, integrations) and delete your account in Profile > Privacy & data. For other requests, such as a copy of your data, contact us at the email below."] },
      { t: "7. Security", p: ["Data travels encrypted (HTTPS) and the database uses access rules that ensure each person can only see their own entries."] },
      { t: "8. Minimum age", p: ["NutryCal is intended for people 18 and older, or teenagers with permission and supervision from a parent or guardian."] },
      { t: "9. Not medical advice", p: ["The information in the app is an estimate for personal tracking and does not replace a dietitian, doctor or other health professional."] },
      { t: "10. Changes to this policy", p: ["If we change this policy in a meaningful way, we will notify you in the app before the change takes effect."] },
    ],
  },
};

export default function Privacidade() {
  return <PaginaLegal conteudo={CONTEUDO} />;
}
