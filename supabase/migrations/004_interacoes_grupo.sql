-- Migração 004: Suporte a curtidas e comentários em conclusões de grupo
-- Reutiliza as tabelas `curtidas` e `comentarios`, permitindo vincular cada registro
-- a uma postagem do Feed (`id_postagem`) OU a uma conclusão de grupo (`id_conclusao_grupo`).

-- 1. Curtidas em conclusões de grupo
ALTER TABLE curtidas
    ALTER COLUMN id_postagem DROP NOT NULL;

ALTER TABLE curtidas
    ADD COLUMN IF NOT EXISTS id_conclusao_grupo TEXT REFERENCES conclusoes_grupo(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_curtidas_id_conclusao_grupo
    ON curtidas(id_conclusao_grupo);

CREATE UNIQUE INDEX IF NOT EXISTS uq_curtidas_conclusao_grupo_usuario
    ON curtidas(id_conclusao_grupo, id_usuario)
    WHERE id_conclusao_grupo IS NOT NULL;

ALTER TABLE curtidas
    DROP CONSTRAINT IF EXISTS chk_curtidas_destino;

ALTER TABLE curtidas
    ADD CONSTRAINT chk_curtidas_destino
    CHECK (
        (id_postagem IS NOT NULL AND id_conclusao_grupo IS NULL)
        OR (id_postagem IS NULL AND id_conclusao_grupo IS NOT NULL)
    );

-- 2. Comentários em conclusões de grupo
ALTER TABLE comentarios
    ALTER COLUMN id_postagem DROP NOT NULL;

ALTER TABLE comentarios
    ADD COLUMN IF NOT EXISTS id_conclusao_grupo TEXT REFERENCES conclusoes_grupo(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_comentarios_id_conclusao_grupo
    ON comentarios(id_conclusao_grupo);

ALTER TABLE comentarios
    DROP CONSTRAINT IF EXISTS chk_comentarios_destino;

ALTER TABLE comentarios
    ADD CONSTRAINT chk_comentarios_destino
    CHECK (
        (id_postagem IS NOT NULL AND id_conclusao_grupo IS NULL)
        OR (id_postagem IS NULL AND id_conclusao_grupo IS NOT NULL)
    );
