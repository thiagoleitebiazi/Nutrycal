import React from 'react';
import { useTranslation } from '@/lib/i18n/LanguageContext';
const UserNotRegisteredError = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-zinc-950">
      <div className="max-w-md w-full p-8 bg-zinc-900 rounded-lg shadow-lg border border-zinc-800 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 mb-6 rounded-full bg-orange-500/15">
          <svg className="w-8 h-8 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        </div>
        <h1 className="text-3xl font-bold text-zinc-50 mb-4">{t("acesso_restrito")}</h1>
        <p className="text-zinc-400 mb-8">{t("nao_registrado")}</p>
      </div>
    </div>
  );
};
export default UserNotRegisteredError;
