// Utilitários e tipos compartilhados das telas de grupos.
// Os antigos construtores DOM imperativos foram migrados para componentes React em src/components/grupos/*.tsx.

import { formatarDia } from '../utils/periodo';
import { montarLinkConvite as montarLinkConvitePuro } from '../rules/codigoConvite';

export type { PessoaComPontos, PessoaComPosicao } from '../rules/ranking';
export { calcularPosicoes } from '../rules/ranking';

export interface ComentarioConclusaoGrupo {
  id: string;
  nome: string;
  usuario: string;
  texto: string;
  dataHora: string;
}

export interface DadosPostagemGrupo {
  id?: string;
  nome: string;
  usuario: string;
  voce?: boolean;
  quando: string;
  grupo: string;
  atividade: string;
  pontos: number;
  texto: string;
  foto?: string;
  curtidas?: number;
  curtiu?: boolean;
  comentarios?: number;
  listaComentarios?: ComentarioConclusaoGrupo[];
  idUsuarioAtual?: string;
  usuarioAtual?: { id: string; name: string; username: string } | null;
  persistirNoBanco?: boolean;
}

// "1 membro" / "5 membros"
export function textoMembros(quantidade: number): string {
  return `${quantidade} ${quantidade === 1 ? 'membro' : 'membros'}`;
}

// "13 out – 12 nov"
export function textoPeriodo(dataInicio: string, dataFim: string): string {
  return `${formatarDia(dataInicio)} – ${formatarDia(dataFim)}`;
}

// Link de convite do grupo: convite.html?codigo=CÓDIGO (mesma pasta da página atual).
export function montarLinkConvite(codigo: string): string {
  const baseUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, '');
  return montarLinkConvitePuro(codigo, baseUrl);
}

// Copia um texto para a área de transferência com fallback para execCommand.
export async function copiarTexto(texto: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // Fallback para execCommand logo abaixo.
    }
  }

  if (typeof document === 'undefined') return false;

  const area = document.createElement('textarea');
  area.value = texto;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  area.style.pointerEvents = 'none';
  document.body.appendChild(area);

  try {
    area.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
