'use client';

// Carrega os hábitos e as conclusões do usuário logado e expõe as ações da página Hábitos
// (marcar/desmarcar hoje e criar). Os dados vêm da camada src/data/ e as regras de src/rules/.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAutenticacao } from '../contexts/AuthContext';
import { carregarHabitosDoUsuario } from '../data/consultas';
import { criar as criarHabito } from '../data/habitos';
import { alternarConclusaoHoje } from '../data/conclusoesHabito';
import { contarFeitos, ehDoDia } from '../rules/habitosDoDia';
import { normalizarFrequencia, validarFrequencia } from '../rules/frequencia';
import { chaveCategoria } from '../rules/habito';
import { deChave, hoje, paraChave } from '../utils/datas';
import type { ConclusaoHabito, DadosFormularioHabito, Habito } from '../types/habito';

export function useHabitos() {
  const { usuario, carregando: carregandoUsuario } = useAutenticacao();
  const idUsuario = usuario?.id ?? null;

  const [habitos, setHabitos] = useState<Habito[]>([]);
  const [conclusoes, setConclusoes] = useState<ConclusaoHabito[]>([]);
  const [carregandoDados, setCarregandoDados] = useState(true);

  // Começa vazia e é preenchida no navegador: o servidor e o navegador podem estar em dias diferentes
  const [chaveHoje, setChaveHoje] = useState('');

  // Ids de hábitos com marcação em andamento (evita duplo clique criar duas conclusões)
  const emAndamento = useRef(new Set<string>());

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
      })
      .catch((erro: unknown) => {
        // Como antes: a página continua funcionando (vazia) e o erro aparece no console
        console.error('Não foi possível carregar os hábitos:', erro);
        if (cancelado) return;
        setHabitos([]);
        setConclusoes([]);
      })
      .finally(() => {
        if (!cancelado) setCarregandoDados(false);
      });

    return () => {
      cancelado = true;
    };
  }, [idUsuario]);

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
      return habito;
    },
    [idUsuario]
  );

  return {
    carregando: carregandoUsuario || (idUsuario !== null && carregandoDados),
    chaveHoje,
    habitos,
    conclusoes,
    deHoje,
    foraHoje,
    feitos,
    alternar,
    adicionar,
  };
}
