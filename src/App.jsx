import { Suspense, lazy } from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import Logo from '@/components/Logo';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { LanguageProvider, useTranslation } from '@/lib/i18n/LanguageContext';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import PremiumGate from '@/components/PremiumGate';
import Welcome from './pages/Welcome';
import Onboarding from './pages/Onboarding';
import Entrar from './pages/Entrar';
import VerificarEmail from './pages/VerificarEmail';
import EsqueciSenha from './pages/EsqueciSenha';
import ResetPassword from './pages/ResetPassword';
import AppLayout from './components/AppLayout';
import Painel from './pages/Painel';
import Diario from './pages/Diario';
import Progresso from './pages/Progresso';
import Mais from './pages/Mais';
import Nutricao from './pages/Nutricao';
import Premium from './pages/Premium';
import Checkout from './pages/Checkout';
import Metas from './pages/Metas';
import Configuracoes from './pages/Configuracoes';
import CentralPrivacidade from './pages/CentralPrivacidade';
import Ajuda from './pages/Ajuda';
import RelatorioSemanal from './pages/RelatorioSemanal';
import Jejum from './pages/Jejum';
import Sono from './pages/Sono';
import Glicose from './pages/Glicose';
import Receitas from './pages/Receitas';
import MeusAlimentos from './pages/MeusAlimentos';
import CriarReceita from './pages/CriarReceita';
import Amigos from './pages/Amigos';
import AplicativosAparelhos from './pages/AplicativosAparelhos';
import Termos from './pages/Termos';
import Planejador from './pages/Planejador';
import Privacidade from './pages/Privacidade';
import { PLUS_ATIVO } from "@/lib/plano";
const FotoAlimento = lazy(() => import('./pages/FotoAlimento'));
const EscanearCodigo = lazy(() => import('./pages/EscanearCodigo'));

const AuthenticatedApp = () => {
  const { isLoadingAuth, authError, navigateToLogin } = useAuth();
  const { t } = useTranslation();
  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-emerald-700">
        <div className="text-center">
          <Logo size={56} className="mx-auto mb-4" />
          <div className="text-white font-bold text-2xl mb-6">NutryCal</div>
          <div className="w-8 h-8 border-4 border-emerald-300 border-t-white rounded-full animate-spin mx-auto mb-2"></div>
          <div className="text-emerald-200 text-sm">{t("carregando")}</div>
        </div>
      </div>
    );
  }
  if (authError) {
    if (authError.type === 'user_not_registered') return <UserNotRegisteredError />;
    else if (authError.type === 'auth_required') { navigateToLogin(); return null; }
  }
  return (
    <Routes>
      <Route path="/" element={<Welcome />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/verificar-email" element={<VerificarEmail />} />
      <Route path="/esqueci-senha" element={<EsqueciSenha />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/termos" element={<Termos />} />
      <Route path="/privacidade" element={<Privacidade />} />
      <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/" replace />} />}>
        <Route element={<AppLayout />}>
          <Route path="/painel" element={<Painel />} />
          <Route path="/diario" element={<Diario />} />
          <Route path="/progresso" element={<Progresso />} />
          <Route path="/mais" element={<Mais />} />
        </Route>
        <Route path="/nutricao" element={<Nutricao />} />
        <Route path="/premium" element={PLUS_ATIVO ? <Premium /> : <Navigate to="/painel" replace />} />
        <Route path="/checkout" element={PLUS_ATIVO ? <Checkout /> : <Navigate to="/painel" replace />} />
        <Route path="/metas" element={<PremiumGate tituloKey="feat_personalize_metas_t" descKey="feat_personalize_metas_d"><Metas /></PremiumGate>} />
        <Route path="/configuracoes" element={<Configuracoes />} />
        <Route path="/central-privacidade" element={<CentralPrivacidade />} />
        <Route path="/ajuda" element={<Ajuda />} />
        <Route path="/relatorio-semanal" element={<RelatorioSemanal />} />
        <Route path="/jejum" element={<PremiumGate tituloKey="feat_jejum_t" descKey="feat_jejum_d"><Jejum /></PremiumGate>} />
        <Route path="/sono" element={<Sono />} />
        <Route path="/glicose" element={<Glicose />} />
        <Route path="/receitas" element={<Receitas />} />
        <Route path="/planejador" element={<Planejador />} />
        <Route path="/meus-alimentos" element={<MeusAlimentos />} />
        <Route path="/criar-receita" element={<CriarReceita />} />
        <Route path="/amigos" element={<Amigos />} />
        <Route path="/aplicativos-aparelhos" element={<AplicativosAparelhos />} />
        <Route path="/escanear" element={<PremiumGate tituloKey="feat_alimentos_rapido_t" descKey="feat_alimentos_rapido_d"><Suspense fallback={<div className="fixed inset-0 bg-black flex items-center justify-center"><div className="w-8 h-8 border-4 border-gray-600 border-t-white rounded-full animate-spin"/></div>}><EscanearCodigo /></Suspense></PremiumGate>} />
        <Route path="/foto-alimento" element={<PremiumGate tituloKey="feat_foto_ia_t" descKey="feat_foto_ia_d"><Suspense fallback={<div className="fixed inset-0 bg-black flex items-center justify-center"><div className="w-8 h-8 border-4 border-gray-600 border-t-white rounded-full animate-spin"/></div>}><FotoAlimento /></Suspense></PremiumGate>} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <LanguageProvider>
          <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </LanguageProvider>
      </QueryClientProvider>
    </AuthProvider>
  )
}
export default App
