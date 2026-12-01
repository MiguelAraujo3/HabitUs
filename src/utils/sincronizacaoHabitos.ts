// Avisa as outras abas do mesmo navegador quando os hábitos ou as conclusões mudam.
// Antes isso era feito pelo evento "storage" do localStorage. Como os dados agora ficam no
// Supabase, esse evento não dispara mais, então o aviso é uma mensagem explícita (BroadcastChannel).
//
// Cada chamada de criarSincronizacaoDeHabitos abre o seu próprio canal. O BroadcastChannel nunca
// entrega a mensagem para o canal que a enviou, então quem avisa não se recarrega sozinho.

const NOME_DO_CANAL = 'habitus-habitos';

export interface SincronizacaoDeHabitos {
  avisar: () => void; // chame depois de gravar no banco (marcar, criar, editar, excluir)
  encerrar: () => void; // chame ao desmontar o componente
}

// "aoMudar" roda quando OUTRA aba (ou outro componente) avisa que os dados mudaram.
// Sem suporte a BroadcastChannel, nada acontece e a tela segue funcionando, só sem sincronizar.
export function criarSincronizacaoDeHabitos(aoMudar: () => void): SincronizacaoDeHabitos {
  if (typeof BroadcastChannel === 'undefined') {
    return { avisar: () => {}, encerrar: () => {} };
  }

  const canal = new BroadcastChannel(NOME_DO_CANAL);
  canal.onmessage = () => aoMudar();

  return {
    avisar: () => canal.postMessage('mudou'),
    encerrar: () => canal.close(),
  };
}
