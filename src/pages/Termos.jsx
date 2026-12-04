import PaginaLegal from "@/components/PaginaLegal";

const CONTEUDO = {
  pt: {
    titulo: "Termos de Uso",
    atualizado: "Última atualização: 4 de dezembro de 2026",
    contato: "Fale conosco:",
    secoes: [
      { t: "1. Aceitação", p: ["Ao criar uma conta ou usar o NutryCal, você concorda com estes Termos e com a Política de Privacidade. Se não concordar, não use o aplicativo."] },
      { t: "2. O que o NutryCal oferece", p: ["Ferramentas para registrar alimentação, exercícios, peso, água, sono, glicose e jejum, calcular metas estimadas e acompanhar sua evolução. Parte dos recursos faz parte da assinatura NutryCal Plus."] },
      { t: "3. Não é orientação médica", p: ["Os cálculos e informações nutricionais são estimativas e podem conter imprecisões, inclusive os dados de alimentos vindos de bases públicas e as estimativas por foto. O NutryCal não diagnostica, não trata e não substitui acompanhamento profissional. Procure um profissional de saúde antes de mudar sua alimentação, especialmente se tiver diabetes, gestação, transtornos alimentares ou outras condições de saúde."] },
      { t: "4. Sua conta", p: ["Você é responsável por manter sua senha em segredo e pelas informações que registra. É preciso ter 18 anos ou mais, ou autorização e acompanhamento dos responsáveis."] },
      { t: "5. NutryCal Plus", p: [
        "A assinatura pode ser mensal ou anual e inclui 7 dias de teste grátis. Se você não cancelar até o fim do teste, a cobrança começa e a assinatura é renovada automaticamente a cada período.",
        "No site, você cancela em Perfil > NutryCal Plus > Gerenciar assinatura. Nos apps de celular, o cancelamento e os reembolsos seguem as regras da App Store ou do Google Play.",
        "Ao cancelar, o acesso continua até o fim do período já pago. Os preços podem mudar; avisaremos antes de qualquer aumento valer para a sua assinatura.",
        "Os direitos garantidos pelo Código de Defesa do Consumidor continuam valendo.",
      ] },
      { t: "6. Uso aceitável", p: ["Não use o NutryCal para atividades ilegais, para tentar acessar dados de outras pessoas, para enviar pedidos de amizade abusivos ou para sobrecarregar ou burlar o funcionamento do serviço."] },
      { t: "7. Disponibilidade", p: ["Trabalhamos para manter o serviço disponível, mas ele pode passar por interrupções, mudanças ou ter recursos removidos. Recursos que dependem de terceiros (como Fitbit ou bases de alimentos) podem deixar de funcionar se o terceiro mudar ou encerrar o serviço."] },
      { t: "8. Encerramento", p: ["Você pode excluir sua conta a qualquer momento em Perfil > Privacidade e dados. Podemos suspender contas que violem estes Termos."] },
      { t: "9. Responsabilidade", p: ["Na medida permitida pela lei, o NutryCal não se responsabiliza por decisões de saúde tomadas apenas com base nas estimativas do aplicativo."] },
      { t: "10. Lei aplicável", p: ["Estes Termos seguem as leis do Brasil. Mudanças relevantes serão avisadas no aplicativo antes de valerem."] },
    ],
  },
  en: {
    titulo: "Terms of Use",
    atualizado: "Last updated: December 4, 2026",
    contato: "Contact us:",
    secoes: [
      { t: "1. Acceptance", p: ["By creating an account or using NutryCal, you agree to these Terms and to the Privacy Policy. If you do not agree, do not use the app."] },
      { t: "2. What NutryCal offers", p: ["Tools to log food, exercise, weight, water, sleep, glucose and fasting, calculate estimated targets and follow your progress. Some features are part of the NutryCal Plus subscription."] },
      { t: "3. Not medical advice", p: ["Calculations and nutrition information are estimates and may be inaccurate, including food data from public databases and photo estimates. NutryCal does not diagnose, treat or replace professional care. Talk to a health professional before changing your diet, especially if you have diabetes, are pregnant, have an eating disorder or other health conditions."] },
      { t: "4. Your account", p: ["You are responsible for keeping your password secret and for the information you log. You must be 18 or older, or have permission and supervision from a parent or guardian."] },
      { t: "5. NutryCal Plus", p: [
        "The subscription can be monthly or yearly and includes a 7-day free trial. If you do not cancel before the trial ends, billing starts and the subscription renews automatically each period.",
        "On the website, cancel in Profile > NutryCal Plus > Manage subscription. In the mobile apps, cancellation and refunds follow App Store or Google Play rules.",
        "After canceling, access continues until the end of the period already paid. Prices may change; we will notify you before any increase applies to your subscription.",
      ] },
      { t: "6. Acceptable use", p: ["Do not use NutryCal for illegal activities, to try to access other people's data, to send abusive friend requests, or to overload or circumvent the service."] },
      { t: "7. Availability", p: ["We work to keep the service available, but it may be interrupted, changed or have features removed. Features that depend on third parties (such as Fitbit or food databases) may stop working if the third party changes or ends its service."] },
      { t: "8. Termination", p: ["You can delete your account at any time in Profile > Privacy & data. We may suspend accounts that violate these Terms."] },
      { t: "9. Liability", p: ["To the extent permitted by law, NutryCal is not responsible for health decisions made solely on the basis of the app's estimates."] },
      { t: "10. Governing law", p: ["These Terms are governed by the laws of Brazil. Meaningful changes will be announced in the app before they take effect."] },
    ],
  },
};

export default function Termos() {
  return <PaginaLegal conteudo={CONTEUDO} />;
}
