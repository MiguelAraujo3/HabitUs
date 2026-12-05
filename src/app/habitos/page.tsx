'use client';

import { useEffect, useRef, useState } from 'react';
import { exigirLogin } from '../../components/auth';
import { MenuPrincipal } from '../../components/MenuPrincipal';
import { CLASSE_BTN_NOVO } from '../../components/habitos/estilos';
import { IconeSvg } from '../../components/habitos/IconeSvg';
import { sequenciaDoHabito } from '../../components/habitos/apresentacao';
import { ListaHabitos } from '../../components/habitos/ListaHabitos';
import { ModalConfirmarExclusao } from '../../components/habitos/ModalConfirmarExclusao';
import { ModalHabito } from '../../components/habitos/ModalHabito';
import { ProgressoDoDia } from '../../components/habitos/ProgressoDoDia';
import { useHabitos } from '../../hooks/useHabitos';
import type { Habito } from '../../types/habito';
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
  const {
    carregando,
    chaveHoje,
    habitos,
    conclusoes,
    deHoje,
    foraHoje,
    feitos,
    alternar,
    adicionar,
    editar,
    excluir,
  } = useHabitos();

  // Janela de novo/editar hábito: null = fechada; { habito: null } = novo; { habito } = edição.
  // Guarda o hábito (e não só o id) para a janela não mudar de modo se ele sumir da lista no meio da edição.
  const [janelaHabito, setJanelaHabito] = useState<{ habito: Habito | null } | null>(null);
  const [habitoParaExcluir, setHabitoParaExcluir] = useState<Habito | null>(null);

  // Com recorde maior que zero, só a descrição (e os dias) podem ser editados
  const habitoEmEdicao = janelaHabito?.habito ?? null;
  const recordeEmEdicao = habitoEmEdicao ? sequenciaDoHabito(habitoEmEdicao, conclusoes, chaveHoje).maior : 0;

  // Depois de excluir, o botão que abriu a janela deixou de existir: leva o foco ao título da página
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const focarTituloAoFechar = useRef(false);

  async function confirmarExclusao(habito: Habito): Promise<void> {
    await excluir(habito.id);
    focarTituloAoFechar.current = true;
    setHabitoParaExcluir(null);
  }

  // Roda depois de a janela fechar (o efeito do filho vem antes do deste): só então o título aceita foco
  useEffect(() => {
    if (habitoParaExcluir === null && focarTituloAoFechar.current) {
      focarTituloAoFechar.current = false;
      tituloRef.current?.focus();
    }
  }, [habitoParaExcluir]);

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
              <h1 ref={tituloRef} tabIndex={-1} className="text-3xl font-bold tracking-tight outline-none">
                Hoje
              </h1>
              <p className="mt-1 text-base text-brand-light-gray">{textoDaData(chaveHoje)}</p>
            </div>
            <button type="button" className={CLASSE_BTN_NOVO} onClick={() => setJanelaHabito({ habito: null })}>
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
            aoNovoHabito={() => setJanelaHabito({ habito: null })}
            aoEditar={(habito) => setJanelaHabito({ habito })}
            aoExcluir={setHabitoParaExcluir}
          />
        </div>
      </main>

      <ModalHabito
        aberto={janelaHabito !== null}
        habito={habitoEmEdicao}
        recorde={recordeEmEdicao}
        aoFechar={() => setJanelaHabito(null)}
        aoCriar={adicionar}
        aoEditar={editar}
      />

      <ModalConfirmarExclusao
        habito={habitoParaExcluir}
        aoFechar={() => setHabitoParaExcluir(null)}
        aoConfirmar={confirmarExclusao}
      />
    </div>
  );
}
