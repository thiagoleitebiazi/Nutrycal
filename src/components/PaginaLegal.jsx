import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import Logo from "@/components/Logo";

export const EMAIL_CONTATO = "thiagoleitebiazi@gmail.com";

// conteudo = { pt: { titulo, atualizado, secoes: [{ t, p: [..] }] }, en: {...} }
// Idiomas sem texto próprio usam a versão em inglês.
export default function PaginaLegal({ conteudo }) {
  const navigate = useNavigate();
  const { lang } = useTranslation();
  const c = conteudo[lang] || conteudo.en;
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center gap-3 px-4 py-4 bg-zinc-900 border-b border-zinc-800">
        <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))} className="text-zinc-300"><ArrowLeft size={24} /></button>
        <h1 className="font-bold text-zinc-50 text-lg">{c.titulo}</h1>
      </div>
      <article className="flex-1 px-5 py-5 text-sm leading-relaxed text-zinc-300 space-y-5">
        <div className="flex items-center gap-2"><Logo size={24} /><span className="text-xs text-zinc-500">{c.atualizado}</span></div>
        {c.secoes.map((s, i) => (
          <section key={i}>
            <h2 className="font-bold text-zinc-50 mb-1.5">{s.t}</h2>
            {s.p.map((par, j) => <p key={j} className="mb-2">{par}</p>)}
          </section>
        ))}
        <p className="text-zinc-400">{c.contato} <a className="text-emerald-400 underline" href={`mailto:${EMAIL_CONTATO}`}>{EMAIL_CONTATO}</a></p>
      </article>
    </div>
  );
}
