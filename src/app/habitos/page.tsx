'use client';

import { useEffect, useState } from 'react';
import { exigirLogin } from '../../components/auth';
import { MenuPrincipal } from '../../components/MenuPrincipal';
import { CLASSE_BTN_NOVO } from '../../components/habitos/estilos';
import { IconeSvg } from '../../components/habitos/IconeSvg';
import { ListaHabitos } from '../../components/habitos/ListaHabitos';
import { ModalNovoHabito } from '../../components/habitos/ModalNovoHabito';
import { ProgressoDoDia } from '../../components/habitos/ProgressoDoDia';
import { useHabitos } from '../../hooks/useHabitos';
import { deChave } from '../../utils/datas';

// "domingo, 29 de novembro" -> "Domingo, 29 de novembro"
function textoDaData(chave: string): string {
  if (!chave) return '';
  const texto = deChave(chave).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default function PaginaHabitos() {
  const { carregando, chaveHoje, habitos, conclusoes, deHoje, foraHoje, feitos, alternar, adicionar } =
    useHabitos();
  const [modalAberto, setModalAberto] = useState(false);

  // Sem sessão iniciada, vai para o login (e volta para esta página depois)
  useEffect(() => {
    void exigirLogin();
  }, []);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-brand-ice font-sans min-[700px]:flex-row">
      <MenuPrincipal />

      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <header className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Hoje</h1>
              <p className="mt-1 text-base text-brand-light-gray">{textoDaData(chaveHoje)}</p>
            </div>
            <button type="button" className={CLASSE_BTN_NOVO} onClick={() => setModalAberto(true)}>
              <IconeSvg nome="mais" className="size-4.5" />
              Novo hábito
            </button>
          </header>

          <ProgressoDoDia feitos={feitos} total={deHoje.length} />

          <ListaHabitos
            total={habitos.length}
            deHoje={deHoje}
            foraHoje={foraHoje}
            conclusoes={conclusoes}
            chaveHoje={chaveHoje}
            carregando={carregando}
            aoAlternar={alternar}
            aoNovoHabito={() => setModalAberto(true)}
          />
        </div>
      </main>

      <ModalNovoHabito aberto={modalAberto} aoFechar={() => setModalAberto(false)} aoSalvar={adicionar} />
    </div>
  );
}
