// Foto da conclusão (US20 / Task #77).
// FileReader -> data URL; canvas -> reduzir/comprimir (JPEG ~800px / qualidade ~0.7);
// objetivo: caber com folga (localStorage ~5MB; também menor payload no Supabase).
// Sem dependências novas. Funções pequenas/testáveis. Não salva sozinho; só produz data URL.

// Rejeita se não for imagem. `arquivo` pode ser null (não anexado) -> erro 'foto'.
export function validarFoto(arquivo: File | Blob | null | undefined): { ok: true } | { ok: false; motivo: string } {
  if (!arquivo) return { ok: false, motivo: 'Foto não anexada (obrigatória).' };
  const tipo = (arquivo as File).type ?? '';
  if (!tipo.startsWith('image/')) return { ok: false, motivo: 'Arquivo que não é imagem.' };
  return { ok: true };
}

// lerImagem(arquivo) -> data URL original (readAsDataURL). FileReader.
export function lerImagem(arquivo: File | Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (!arquivo || (arquivo.size ?? 0) === 0) {
      reject(new Error('Foto não anexada (obrigatória).'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const resultado = reader.result;
      if (typeof resultado === 'string') resolve(resultado);
      else reject(new Error('Não foi possível ler a imagem.'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Falha ao ler a imagem.'));
    reader.readAsDataURL(arquivo);
  });
}

function carregarImagem(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Imagem inválida ou corrompida.'));
    img.src = dataUrl;
  });
}

// reduzirImagem(dataUrl, larguraMax, qualidade) -> data URL comprimido.
// Mantém proporção; só reduz se largura > larguraMax; JPEG qualidade. Fundo branco (JPEG sem alpha).
export async function reduzirImagem(
  dataUrl: string,
  larguraMax = 800,
  qualidade = 0.7
): Promise<string> {
  const img = await carregarImagem(dataUrl);

  const larguraOriginal = img.naturalWidth || img.width || larguraMax;
  const alturaOriginal = img.naturalHeight || img.height || larguraMax;

  const escala = larguraOriginal > larguraMax ? larguraMax / larguraOriginal : 1;
  const largura = Math.max(1, Math.round(larguraOriginal * escala));
  const altura = Math.max(1, Math.round(alturaOriginal * escala));

  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível.');

  ctx.fillStyle = '#ffffff'; // JPEG sem transparência
  ctx.fillRect(0, 0, largura, altura);
  ctx.drawImage(img, 0, 0, largura, altura);

  // JPEG reduzido; ~800px / 0.7 costuma ficar << 5MB e bem < payload.
  return canvas.toDataURL('image/jpeg', qualidade);
}

// Conveniência: ler + validar + reduzir. `arquivo` imagem. Devolve data URL reduzida.
export async function lerEreduzirImagem(
  arquivo: File,
  larguraMax = 800,
  qualidade = 0.7
): Promise<string> {
  const validacao = validarFoto(arquivo);
  if (!validacao.ok) throw new Error(validacao.motivo);
  const dataUrl = await lerImagem(arquivo);
  return reduzirImagem(dataUrl, larguraMax, qualidade);
}
