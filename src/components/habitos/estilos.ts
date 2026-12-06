// Classes do Tailwind da página Hábitos (strings fixas, escritas por extenso para o Tailwind encontrá-las).

// Cores de cada categoria. As chaves e os rótulos vêm de ROTULOS_CATEGORIA (rules/habito.ts).
export const CORES_CATEGORIA: Record<string, string> = {
  saude: 'bg-red-100 text-red-800',
  esportes: 'bg-lime-100 text-lime-900',
  estudos: 'bg-blue-100 text-blue-800',
  leitura: 'bg-purple-100 text-purple-800',
  alimentacao: 'bg-red-100 text-red-800',
  sono: 'bg-blue-100 text-blue-800',
  mental: 'bg-purple-100 text-purple-800',
  financas: 'bg-lime-100 text-lime-900',
  organizacao: 'bg-cyan-100 text-cyan-800',
  hobbies: 'bg-cyan-100 text-cyan-800',
  outros: 'bg-gray-200 text-gray-700',
};

export const CLASSE_BTN_NOVO =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-2xl ' +
  'bg-brand-blue px-5 py-3 text-base font-semibold text-white transition-colors ' +
  'hover:bg-(--azul-escuro) active:scale-[.98]';

// Formulário e modal
export const CLASSE_CAMPO =
  'w-full rounded-xl border border-(--line) bg-white px-4 py-3 text-base text-brand-dark ' +
  'focus:border-brand-blue focus:outline-2 focus:outline-brand-blue aria-invalid:border-(--chama-ink) ' +
  'disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500';
export const CLASSE_ERRO = 'mt-1.5 text-sm text-(--chama-ink)';
export const CLASSE_BTN_PRIMARIO =
  'flex-1 cursor-pointer rounded-xl bg-brand-blue px-5 py-3 text-base font-semibold text-white ' +
  'transition-colors hover:bg-(--azul-escuro) disabled:cursor-default disabled:opacity-60';
export const CLASSE_BTN_PERIGO =
  'flex-1 cursor-pointer rounded-xl bg-(--chama-ink) px-5 py-3 text-base font-semibold text-white ' +
  'transition hover:brightness-90 disabled:cursor-default disabled:opacity-60';
export const CLASSE_BTN_SECUNDARIO =
  'cursor-pointer rounded-xl border border-(--line) bg-white px-5 py-3 text-base font-semibold ' +
  'transition-colors hover:bg-brand-ice';
export const CLASSE_MODAL =
  'm-auto max-h-[92vh] w-[min(32.5rem,92vw)] overflow-y-auto rounded-2xl bg-brand-ice p-0 ' +
  'text-brand-dark shadow-2xl backdrop:bg-black/45';

// Opção de frequência (radio dentro de um label): destaca quando está marcada
export const CLASSE_OPCAO_FREQ =
  'flex cursor-pointer items-center gap-3 rounded-xl border border-(--line) bg-white px-4 py-3 ' +
  'text-base font-semibold has-[:checked]:border-brand-blue has-[:checked]:bg-(--lima-suave)';
// Botão redondo de dia da semana / de meta semanal (o input fica escondido e o "peer" desenha o estado)
export const CLASSE_CHIP =
  'flex size-11 select-none items-center justify-center rounded-full border border-(--line) bg-white ' +
  'text-sm font-semibold transition-colors peer-checked:border-brand-blue peer-checked:bg-brand-blue ' +
  'peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ' +
  'peer-focus-visible:outline-brand-blue';

// Lista
export const CLASSE_CHECK =
  'grid size-12 shrink-0 cursor-pointer place-items-center rounded-full border-2 p-0 ' +
  'text-brand-dark transition-colors active:scale-95';
export const CLASSE_CHECK_FEITO = `${CLASSE_CHECK} border-(--lima) bg-(--lima)`;
export const CLASSE_CHECK_PENDENTE = `${CLASSE_CHECK} border-brand-blue bg-transparent hover:bg-brand-ice`;
export const CLASSE_ITEM =
  'relative flex items-start gap-4 border-b border-(--line) px-4 py-4 last:border-b-0';
export const CLASSE_ITEM_FEITO =
  `${CLASSE_ITEM} bg-(--lima-suave) before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-(--lima)`;

// Botões de editar e excluir do cartão (ícones)
export const CLASSE_BTN_ACAO =
  'inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-brand-light-gray ' +
  'transition-colors hover:bg-(--line) hover:text-brand-dark';
export const CLASSE_BTN_ACAO_PERIGO =
  'inline-flex size-9 cursor-pointer items-center justify-center rounded-lg text-brand-light-gray ' +
  'transition-colors hover:bg-(--chama-bg) hover:text-(--chama-ink)';
