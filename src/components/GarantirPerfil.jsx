import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { usePerfil, atualizarPerfil } from "@/lib/usePerfil";
import { lerPendente, criarPerfil } from "@/lib/perfilPendente";

// Toda conta logada precisa de um perfil (metas, nome). Se não houver:
//  1. cria a partir das respostas do onboarding guardadas no aparelho, ou
//  2. manda para o onboarding em modo "completar" (sem criar conta de novo).
export default function GarantirPerfil({ children }) {
  const { data: perfil, isLoading, isError } = usePerfil();
  const navigate = useNavigate();
  const tentou = useRef(false);

  useEffect(() => {
    if (isLoading || isError || perfil || tentou.current) return;
    tentou.current = true;
    const pendente = lerPendente();
    if (pendente) criarPerfil(pendente).then(atualizarPerfil).catch(() => navigate("/onboarding?completar=1", { replace: true }));
    else navigate("/onboarding?completar=1", { replace: true });
  }, [isLoading, isError, perfil, navigate]);

  return children;
}
