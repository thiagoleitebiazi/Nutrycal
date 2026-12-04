import { useLocation } from 'react-router-dom';
import { useTranslation } from '@/lib/i18n/LanguageContext';
export default function PageNotFound({}) {
  const location = useLocation();
  const { t } = useTranslation();
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="max-w-md w-full text-center space-y-6">
        <h1 className="text-7xl font-light text-slate-300">404</h1>
        <h2 className="text-2xl font-medium text-slate-800">{t("pagina_nao_encontrada")}</h2>
        <p className="text-slate-600">"{location.pathname.substring(1)}" {t("pagina_nao_encontrada_desc")}</p>
        <button onClick={() => window.location.href = '/'} className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50">{t("voltar_inicio")}</button>
      </div>
    </div>
  );
}
