import { exigirLogin } from '../components/auth';
import { criarCabecalhoPagina } from '../components/ui';

export async function iniciarPaginaCriarGrupo(): Promise<void> {
  const autorizado = await exigirLogin();

  if (autorizado) {
    document
      .querySelector('#cabecalho')
      ?.replaceChildren(
        criarCabecalhoPagina({ titulo: 'Criar grupo', voltarPara: 'grupos.html' })
      );
  }
}
