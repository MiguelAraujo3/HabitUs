'use client';

interface ProgressoDoDiaProps {
  feitos: number;
  total: number;
}

export function ProgressoDoDia({ feitos, total }: ProgressoDoDiaProps) {
  const pct = total ? Math.round((feitos / total) * 100) : 0;

  return (
    <section className="rounded-2xl bg-brand-dark px-5 pt-5 pb-6 text-white" aria-labelledby="progresso-rotulo">
      <p id="progresso-rotulo" className="mb-1.5 text-base text-(--trilho)">
        Progresso de hoje
      </p>
      <p className="mb-4 text-3xl font-bold tracking-tight" aria-live="polite">
        {feitos} de {total} feitos
      </p>
      <div
        className="h-2 overflow-hidden rounded-full bg-brand-light-gray"
        role="progressbar"
        aria-labelledby="progresso-rotulo"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        {/* Largura dinâmica: precisa ser inline */}
        <div
          className="h-full rounded-full bg-(--lima) transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </section>
  );
}
