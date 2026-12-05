'use client';

// Carrega os hábitos e as conclusões do usuário logado e expõe as ações da página Hábitos e do
// painel lateral "Hábitos de hoje" (marcar/desmarcar hoje, criar, editar e excluir). Os dados vêm da camada
// src/data/ e as regras de src/rules/. Quando outra aba muda os dados, recarrega sozinho.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAutenticacao } from '../contexts/AuthContext';
import { carregarHabitosDoUsuario, editarHabitoDoUsuario, excluirHabitoDoUsuario } from '../data/consultas';
import { criar as criarHabito } from '../data/habitos';
import { alternarConclusaoHoje } from '../data/conclusoesHabito';
import { contarFeitos, ehDoDia } from '../rules/habitosDoDia';
import { normalizarFrequencia, validarFrequencia } from '../rules/frequencia';
import { chaveCategoria, type DadosEdicao } from '../rules/habito';
import { deChave, hoje, paraChave } from '../utils/datas';
import { criarSincronizacaoDeHabitos, type SincronizacaoDeHabitos } from '../utils/sincronizacaoHabitos';
import type { ConclusaoHabito, DadosFormularioHabito, Habito } from '../types/habito';

export function useHabitos() {
  const { usuario, carregando: carregandoUsuario } = useAutenticacao();
  const idUsuario = usuario?.id ?? null;

  const [habitos, setHabitos] = useState<Habito[]>([]);
  const [conclusoes, setConclusoes] = useState<ConclusaoHabito[]>([]);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [falhouAoCarregar, setFalhouAoCarregar] = useState(false);

  // Começa vazia e é preenchida no navegador: o servidor e o navegador podem estar em dias diferentes
  const [chaveHoje, setChaveHoje] = useState('');

  // Ids de hábitos com marcação em andamento (evita duplo clique criar duas conclusões)
  const emAndamento = useRef(new Set<string>());

  // Aviso às outras abas (e delas para esta). Fica em ref porque é criado no useEffect.
  const sincronizacao = useRef<SincronizacaoDeHabitos | null>(null);
  // Numera as recargas: só a mais recente pode atualizar a tela (uma resposta antiga é descartada)
  const versaoDaRecarga = useRef(0);

  useEffect(() => {
    setChaveHoje(paraChave(hoje()));

    // Se a aba ficar aberta até virar o dia, atualiza ao voltar a ela
    function aoVoltarParaAba(): void {
      if (document.hidden) return;
      const nova = paraChave(hoje());
      setChaveHoje((atual) => (atual === nova ? atual : nova));
    }
    document.addEventListener('visibilitychange', aoVoltarParaAba);
    return () => document.removeEventListener('visibilitychange', aoVoltarParaAba);
  }, []);

  useEffect(() => {
    if (!idUsuario) return;
    let cancelado = false;

    carregarHabitosDoUsuario(idUsuario)
      .then((dados) => {
        if (cancelado) return;
        setHabitos(dados.habitos);
        setConclusoes(dados.conclusoes);
        setFalhouAoCarregar(false);
      })
      .catch((erro: unknown) => {
        // Como antes: a página continua funcionando (vazia) e o erro aparece no console
        console.error('Não foi possível carregar os hábitos:', erro);
        if (cancelado) return;
        setHabitos([]);
        setConclusoes([]);
        setFalhouAoCarregar(true);
      })
      .finally(() => {
        if (!cancelado) setCarregandoDados(false);
      });

    return () => {
      cancelado = true;
    };
  }, [idUsuario]);

  // Busca os dados de novo (outra aba mexeu neles). Se falhar, mantém o que a tela já mostra.
  const recarregar = useCallback(async (): Promise<void> => {
    if (!idUsuario) return;
    const versao = ++versaoDaRecarga.current;
    try {
      const dados = await carregarHabitosDoUsuario(idUsuario);
      // Descarta a resposta se outra recarga começou depois, ou se uma marcação desta aba está
      // em andamento (esta resposta poderia desfazer na tela o clique que acabou de ser feito).
      if (versao !== versaoDaRecarga.current || emAndamento.current.size > 0) return;
      setHabitos(dados.habitos);
      setConclusoes(dados.conclusoes);
    } catch (erro) {
      console.error('Não foi possível atualizar os hábitos:', erro);
    }
  }, [idUsuario]);

  // Sincronização entre abas: quando outra aba avisa que os dados mudaram, recarrega
  useEffect(() => {
    const canal = criarSincronizacaoDeHabitos(() => void recarregar());
    sincronizacao.current = canal;
    return () => {
      canal.encerrar();
      sincronizacao.current = null;
    };
  }, [recarregar]);

  // Hábitos de hoje x "Não é hoje", e quantos de hoje já foram feitos
  const { deHoje, foraHoje, feitos } = useMemo(() => {
    if (!chaveHoje) return { deHoje: [] as Habito[], foraHoje: [] as Habito[], feitos: 0 };
    const diaDaSemana = deChave(chaveHoje).getDay();
    const doDia = habitos.filter((h) => ehDoDia(h, diaDaSemana));
    return {
      deHoje: doDia,
      foraHoje: habitos.filter((h) => !ehDoDia(h, diaDaSemana)),
      feitos: contarFeitos(doDia, conclusoes, chaveHoje),
    };
  }, [habitos, conclusoes, chaveHoje]);

  // Marca/desmarca a conclusão de hoje (no máximo uma por hábito por dia)
  const alternar = useCallback(async (idHabito: string): Promise<void> => {
    if (emAndamento.current.has(idHabito)) return;

    emAndamento.current.add(idHabito);
    try {
      // A camada de dados decide se marca ou desmarca e devolve o resultado
      const resultado = await alternarConclusaoHoje(idHabito);
      const chave = paraChave(hoje());
      setConclusoes((atuais) => {
        const semHoje = atuais.filter((c) => !(c.idHabito === idHabito && c.data === chave));
        return resultado.marcado ? [...semHoje, resultado.conclusao] : semHoje;
      });
      sincronizacao.current?.avisar(); // as outras abas (painel, página Hábitos) recarregam
    } catch (erro) {
      console.error('Não foi possível salvar a alteração:', erro);
    } finally {
      emAndamento.current.delete(idHabito);
    }
  }, []);

  // Cria o hábito do usuário logado. Lança erro se a frequência for inválida ou o banco falhar.
  const adicionar = useCallback(
    async ({ nome, categoria, descricao, frequencia }: DadosFormularioHabito): Promise<Habito> => {
      if (!idUsuario) throw new Error('Usuário não encontrado.');

      // Confere de novo aqui (além do formulário): esta função é a porta de entrada dos dados
      const erroFrequencia = validarFrequencia(frequencia);
      if (erroFrequencia) throw new Error(erroFrequencia);

      const habito = await criarHabito({
        idUsuario,
        nome,
        categoria: chaveCategoria(categoria),
        descricao,
        frequencia: normalizarFrequencia(frequencia), // "todos os dias" escolhido de outro jeito vira diária
      });
      setHabitos((atuais) => [...atuais, habito]);
      sincronizacao.current?.avisar();
      return habito;
    },
    [idUsuario]
  );

  // Edita o hábito (as regras e a conferência dos dados salvos ficam em data/consultas.ts).
  // Lança erro se a edição não for permitida ou o banco falhar: o formulário mostra a mensagem.
  const editar = useCallback(
    async (idHabito: string, dados: DadosEdicao): Promise<Habito> => {
      if (!idUsuario) throw new Error('Usuário não encontrado.');

      const atualizado = await editarHabitoDoUsuario(idUsuario, idHabito, dados, paraChave(hoje()));
      setHabitos((atuais) => atuais.map((h) => (h.id === idHabito ? atualizado : h)));
      sincronizacao.current?.avisar();
      return atualizado;
    },
    [idUsuario]
  );

  // Exclui o hábito e, junto, as conclusões dele (o banco apaga em cascata)
  const excluir = useCallback(
    async (idHabito: string): Promise<void> => {
      if (!idUsuario) throw new Error('Usuário não encontrado.');

      await excluirHabitoDoUsuario(idUsuario, idHabito);
      setHabitos((atuais) => atuais.filter((h) => h.id !== idHabito));
      setConclusoes((atuais) => atuais.filter((c) => c.idHabito !== idHabito));
      sincronizacao.current?.avisar();
    },
    [idUsuario]
  );

  return {
    carregando: carregandoUsuario || (idUsuario !== null && carregandoDados),
    falhouAoCarregar,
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
  };
}
