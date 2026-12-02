// Testes do schema de grupo (src/schemas/grupo.ts) e do código de convite (src/rules/codigoConvite.ts).

import { schemaNovoGrupo, type NovoGrupo } from '../../src/schemas/grupo.js';
import { calcularPosicoes } from '../../src/rules/ranking.js';
import {
  REGEX_CODIGO,
  extrairCodigo,
  gerarCodigoConvite,
  montarLinkConvite,
} from '../../src/rules/codigoConvite.js';

let erros = 0;

function testar(nome: string, condicao: boolean, mensagem = ''): void {
  if (!condicao) {
    console.log(`  NOT OK: ${nome} ${mensagem}`);
    erros++;
  } else {
    console.log(`  OK: ${nome}`);
  }
}

function criarGrupoValido(): NovoGrupo {
  return {
    nome: 'Grupo de Corrida',
    categoria: 'Esportes e exercícios',
    descricao: 'Correr 3x por semana',
    dataInicio: '2026-12-01',
    dataFim: '2026-12-31',
    atividades: [
      { nome: 'Corrida 5km', pontos: 5 },
      { nome: 'Alongamento', pontos: 2 },
    ],
  };
}

export async function executarGrupo(): Promise<number> {
  erros = 0;

  // --- Schema de novo grupo ---
  const valido = schemaNovoGrupo.safeParse(criarGrupoValido());
  testar('schemaNovoGrupo aceita um grupo válido', valido.success);

  const nomeCurto = schemaNovoGrupo.safeParse({
    ...criarGrupoValido(),
    nome: 'AB',
  });
  testar('schemaNovoGrupo rejeita nome curto (< 3 caracteres)', !nomeCurto.success);

  const categoriaInvalida = schemaNovoGrupo.safeParse({
    ...criarGrupoValido(),
    categoria: 'Categoria Inexistente',
  });
  testar('schemaNovoGrupo rejeita categoria inválida', !categoriaInvalida.success);

  const fimAntesInicio = schemaNovoGrupo.safeParse({
    ...criarGrupoValido(),
    dataInicio: '2026-12-10',
    dataFim: '2026-12-05',
  });
  testar(
    'schemaNovoGrupo rejeita dataFim antes de dataInicio com erro em dataFim',
    !fimAntesInicio.success &&
      fimAntesInicio.error.issues.some((issue) => issue.path.includes('dataFim')),
  );

  const atividadesVazia = schemaNovoGrupo.safeParse({
    ...criarGrupoValido(),
    atividades: [],
  });
  testar('schemaNovoGrupo rejeita lista de atividades vazia', !atividadesVazia.success);

  const pontosZero = schemaNovoGrupo.safeParse({
    ...criarGrupoValido(),
    atividades: [{ nome: 'Meditar', pontos: 0 }],
  });
  testar('schemaNovoGrupo rejeita atividade com 0 pontos', !pontosZero.success);

  const pontosOnze = schemaNovoGrupo.safeParse({
    ...criarGrupoValido(),
    atividades: [{ nome: 'Maratona', pontos: 11 }],
  });
  testar('schemaNovoGrupo rejeita atividade com 11 pontos', !pontosOnze.success);

  const onzeAtividades = Array.from({ length: 11 }, (_, idx) => ({
    nome: `Atividade ${idx + 1}`,
    pontos: 1,
  }));
  const muitasAtividades = schemaNovoGrupo.safeParse({
    ...criarGrupoValido(),
    atividades: onzeAtividades,
  });
  testar('schemaNovoGrupo rejeita mais de 10 atividades', !muitasAtividades.success);

  // --- Código de convite ---
  const codigo = gerarCodigoConvite();
  testar('gerarCodigoConvite gera código de tamanho 8', codigo.length === 8);
  testar('gerarCodigoConvite passa na REGEX_CODIGO', REGEX_CODIGO.test(codigo));

  const proibidos = new Set(['0', 'O', '1', 'I', 'L']);
  let todosValidosSemProibidos = true;
  for (let i = 0; i < 1000; i++) {
    const gerado = gerarCodigoConvite();
    if (!REGEX_CODIGO.test(gerado)) {
      todosValidosSemProibidos = false;
      break;
    }
    for (const ch of gerado) {
      if (proibidos.has(ch)) {
        todosValidosSemProibidos = false;
        break;
      }
    }
    if (!todosValidosSemProibidos) break;
  }
  testar(
    '1000 códigos gerados não contêm caracteres proibidos (0, O, 1, I, L)',
    todosValidosSemProibidos,
  );

  testar(
    'extrairCodigo aceita código puro válido',
    extrairCodigo('AB23CD45') === 'AB23CD45',
  );
  testar(
    'extrairCodigo aceita link com ?codigo=XXXX',
    extrairCodigo('https://habitus.app/grupos/entrar?codigo=AB23CD45') === 'AB23CD45',
  );
  testar(
    'extrairCodigo normaliza código minúsculo para maiúsculas',
    extrairCodigo('ab23cd45') === 'AB23CD45' &&
      extrairCodigo('https://habitus.app/entrar?codigo=ab23cd45') === 'AB23CD45',
  );
  testar(
    'extrairCodigo retorna null para entrada inválida',
    extrairCodigo('01OIL123') === null &&
      extrairCodigo('CURTO') === null &&
      extrairCodigo('https://habitus.app/entrar?codigo=INVALIDO') === null &&
      extrairCodigo('') === null,
  );

  // --- Montagem do link de convite ---
  testar(
    'montarLinkConvite gera o mesmo link para base com e sem barra final',
    montarLinkConvite('AB23CD45', 'https://x.com/app') ===
      'https://x.com/app/convite.html?codigo=AB23CD45' &&
      montarLinkConvite('AB23CD45', 'https://x.com/app/') ===
        'https://x.com/app/convite.html?codigo=AB23CD45',
  );
  testar(
    'montarLinkConvite codifica código com caracteres especiais',
    montarLinkConvite('a b&c=1', 'https://x.com/app/') ===
      'https://x.com/app/convite.html?codigo=a%20b%26c%3D1',
  );

  let roundTripOk = true;
  for (let i = 0; i < 200; i++) {
    const gerado = gerarCodigoConvite();
    if (extrairCodigo(montarLinkConvite(gerado, 'https://x.com/app/')) !== gerado) {
      roundTripOk = false;
      break;
    }
  }
  testar(
    'round-trip: extrairCodigo(montarLinkConvite(c, base)) === c para 200 códigos',
    roundTripOk,
  );

  // --- Ranking (src/rules/ranking.ts, reusado por components e pela camada de dados) ---
  {
    const pessoas = [
      { nome: 'A', pontos: 10 },
      { nome: 'B', pontos: 18 },
      { nome: 'C', pontos: 18 },
      { nome: 'D', pontos: 7 },
    ];
    const ordenadas = calcularPosicoes(pessoas);
    // ordena por pontos desc; empate na mesma posição, sem pular (1,1,2...); não muta a entrada
    testar(
      'calcularPosicoes ordena, empata sem pular e não muta a entrada',
      ordenadas.map((p) => p.nome).join('') === 'BCAD' &&
        ordenadas[0].posicao === 1 && ordenadas[1].posicao === 1 &&
        ordenadas[2].posicao === 2 && ordenadas[3].posicao === 3 &&
        pessoas.map((p) => p.nome).join('') === 'ABCD',
    );
  }

  return erros;
}
