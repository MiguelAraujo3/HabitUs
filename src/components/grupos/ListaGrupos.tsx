// Arquivo: listagem agrupada por status do período (Em andamento, Não iniciado, Encerrado) ou estado vazio.
// Task: C-3 (conversão da lista de grupos para React).
// Rubrica: Componentes React.

// Client Component por compor Icone e CartaoGrupo.
'use client';

import type { MeuGrupo } from '../../data/consultasGrupos';
import { appPath } from '../../utils/appPath';
import type { StatusPeriodo } from '../../utils/periodo';
import { classeBotao } from '../ui';
import { CartaoGrupo } from './CartaoGrupo';
import { Icone } from './Icone';

interface SecaoGrupo {
  chave: StatusPeriodo;
  titulo: string;
}

const SECOES: SecaoGrupo[] = [
  { chave: 'andamento', titulo: 'Em andamento' },
  { chave: 'nao-iniciado', titulo: 'Não iniciado' },
  { chave: 'encerrado', titulo: 'Encerrado' },
];

export interface ListaGruposProps {
  grupos: MeuGrupo[];
}

// Renderiza a coleção de grupos do usuário:
// 1. Se a lista estiver vazia, mostra o estado inicial orientando a criar grupo ou colar convite.
// 2. Caso haja grupos, SECOES.map() percorre a ordem fixa das seções, grupos.filter() separa apenas
//    os grupos daquele status (ocultando seções vazias) e doStatus.map() renderiza cada CartaoGrupo.
export function ListaGrupos({ grupos }: ListaGruposProps) {
  if (grupos.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-[18px] border border-dashed border-line bg-surface px-6 py-12 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-surface-2 text-ink-2">
          <Icone nome="Users" tamanho={26} />
        </span>
        <h2 className="mt-4 text-[20px] leading-[26px] font-bold">Nenhum grupo ainda</h2>
        <p className="mt-1 max-w-[34ch] text-[16px] leading-[22px] text-ink-2">
          Você ainda não está em nenhum grupo. Crie um ou entre por um link de convite.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <a href={appPath('/criar-grupo/')} className={classeBotao('primary', 'padrao')}>
            Criar grupo
          </a>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* .map() itera as seções fixas e .filter() seleciona só os grupos cujo status bate com a seção */}
      {SECOES.map((secao) => {
        const doStatus = grupos.filter((g) => g.status === secao.chave);
        if (doStatus.length === 0) return null;

        return (
          <section key={secao.chave} className="mb-6" aria-label={secao.titulo}>
            <h2 className="mb-2 px-1 text-[13px] font-semibold tracking-wide text-ink-2 uppercase">
              {secao.titulo}
            </h2>
            <ul className="divide-y divide-line/70 overflow-hidden rounded-[18px] bg-surface">
              {/* Usa key={grupo.id} (identificador estável do banco) em vez do índice do array */}
              {doStatus.map((grupo) => (
                <CartaoGrupo key={grupo.id} grupo={grupo} status={secao.chave} />
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
