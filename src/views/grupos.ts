import { exigirLogin } from '../components/auth';
import {
  criarElemento, criarTituloGrande, criarLinkAcao, criarBotaoAcao, criarVazio, CLASSE_INPUT,
} from '../components/ui';
import { criarCartaoGrupo } from '../components/grupos';
import { extrairCodigo } from '../rules/codigoConvite';
import type { StatusPeriodo } from '../utils/periodo';

// Shape mínimo do cartão de grupo (#73 preenche com dados reais; neste commit #72 a página é montada).
interface MeuGrupo {
  id: string;
  nome: string;
  categoria: string;
  dataInicio: string;
  dataFim: string;
  quantidadeMembros: number;
  minhaPosicao: number | null;
  status: StatusPeriodo;
}

interface SecaoGrupo {
  chave: StatusPeriodo;
  titulo: string;
}

const SECOES: SecaoGrupo[] = [
  { chave: 'andamento', titulo: 'Em andamento' },
  { chave: 'nao-iniciado', titulo: 'Não iniciado' },
  { chave: 'encerrado', titulo: 'Encerrado' },
];

// US19 / Task #72 — Página de grupos: "Criar grupo", "Entrar com link", cartões, estado vazio.
export async function iniciarPaginaGrupos(): Promise<void> {
  const autorizado = await exigirLogin();
  if (!autorizado) return;

  montarPagina([]);
}

function criarSecao(secao: SecaoGrupo, grupos: MeuGrupo[]): HTMLElement {
  const bloco = criarElemento('section', 'mb-6');
  bloco.setAttribute('aria-label', secao.titulo);
  bloco.appendChild(
    criarElemento('h2', 'mb-2 px-1 text-[13px] font-semibold tracking-wide text-ink-2 uppercase', secao.titulo)
  );
  const lista = criarElemento('ul', 'divide-y divide-line/70 overflow-hidden rounded-[18px] bg-surface');
  grupos.forEach((grupo) => {
    lista.appendChild(
      criarCartaoGrupo({
        grupo,
        status: secao.chave,
        quantidadeMembros: grupo.quantidadeMembros,
        posicao: grupo.minhaPosicao,
      })
    );
  });
  bloco.appendChild(lista);
  return bloco;
}

function criarFormularioCodigo(): HTMLFormElement {
  const formulario = criarElemento('form', 'mt-4 flex gap-2');
  const rotulo = criarElemento('label', 'sr-only', 'Código de convite');
  rotulo.htmlFor = 'codigo-convite';
  const campo = criarElemento('input', CLASSE_INPUT);
  campo.id = 'codigo-convite';
  campo.placeholder = 'Tenho um código de convite';
  campo.autocapitalize = 'none';
  const entrar = criarBotaoAcao('Entrar', { variante: 'secondary', extra: 'shrink-0', tipo: 'submit', desabilitado: true });

  campo.addEventListener('input', () => {
    entrar.disabled = campo.value.trim() === '';
  });
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const codigo = extrairCodigo(campo.value);
    if (codigo) {
      window.location.href = `convite.html?codigo=${encodeURIComponent(codigo)}`;
    }
  });

  formulario.appendChild(rotulo);
  formulario.appendChild(campo);
  formulario.appendChild(entrar);
  return formulario;
}

function montarPagina(meusGrupos: MeuGrupo[]): void {
  const conteudo = document.querySelector('#conteudo')!;
  conteudo.replaceChildren();

  const botaoCriar = criarLinkAcao('Criar grupo', { href: 'criar-grupo.html', tamanho: 'm', iconeNome: 'Plus' });
  conteudo.appendChild(criarTituloGrande({ titulo: 'Grupos', direita: botaoCriar }));

  if (meusGrupos.length === 0) {
    conteudo.appendChild(
      criarVazio({
        iconeNome: 'Users',
        titulo: 'Nenhum grupo ainda',
        texto: 'Você ainda não está em nenhum grupo. Crie um ou entre por um link de convite.',
        acao: criarLinkAcao('Criar grupo', { href: 'criar-grupo.html' }),
      })
    );
  } else {
    SECOES.forEach((secao) => {
      const doStatus = meusGrupos.filter((g) => g.status === secao.chave);
      if (doStatus.length > 0) {
        conteudo.appendChild(criarSecao(secao, doStatus));
      }
    });
  }

  conteudo.appendChild(criarFormularioCodigo());
}
