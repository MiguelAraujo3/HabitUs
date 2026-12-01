-- Migração 002: Estrutura para o Feed (Postagens, Curtidas e Comentários)

-- 1. Tabela: postagens
-- Publicações feitas pelos usuários no Feed vinculadas a um hábito.
CREATE TABLE IF NOT EXISTS postagens (
    id TEXT PRIMARY KEY,
    id_usuario TEXT NOT NULL,
    id_habito TEXT NOT NULL,
    texto TEXT NOT NULL,
    imagem TEXT DEFAULT NULL,
    data_hora TEXT NOT NULL -- Formato ISO (ex.: '2026-11-28T17:00:00.000Z')
);

CREATE INDEX IF NOT EXISTS idx_postagens_id_usuario ON postagens(id_usuario);
CREATE INDEX IF NOT EXISTS idx_postagens_id_habito ON postagens(id_habito);
CREATE INDEX IF NOT EXISTS idx_postagens_data_hora ON postagens(data_hora);

-- 2. Tabela: curtidas
-- Registro de curtidas de usuários nas postagens do Feed (máximo 1 por usuário em cada postagem).
CREATE TABLE IF NOT EXISTS curtidas (
    id TEXT PRIMARY KEY,
    id_postagem TEXT NOT NULL REFERENCES postagens(id) ON DELETE CASCADE,
    id_usuario TEXT NOT NULL,
    CONSTRAINT uq_curtidas_postagem_usuario UNIQUE (id_postagem, id_usuario)
);

CREATE INDEX IF NOT EXISTS idx_curtidas_id_postagem ON curtidas(id_postagem);
CREATE INDEX IF NOT EXISTS idx_curtidas_id_usuario ON curtidas(id_usuario);

-- 3. Tabela: comentarios
-- Comentários feitos pelos usuários nas postagens do Feed.
CREATE TABLE IF NOT EXISTS comentarios (
    id TEXT PRIMARY KEY,
    id_postagem TEXT NOT NULL REFERENCES postagens(id) ON DELETE CASCADE,
    id_usuario TEXT NOT NULL,
    texto TEXT NOT NULL,
    data_hora TEXT NOT NULL -- Formato ISO (ex.: '2026-11-28T17:00:00.000Z')
);

CREATE INDEX IF NOT EXISTS idx_comentarios_id_postagem ON comentarios(id_postagem);
CREATE INDEX IF NOT EXISTS idx_comentarios_id_usuario ON comentarios(id_usuario);
CREATE INDEX IF NOT EXISTS idx_comentarios_data_hora ON comentarios(data_hora);

-- Permissões de acesso para a chave pública (anon e authenticated)
ALTER TABLE postagens DISABLE ROW LEVEL SECURITY;
ALTER TABLE curtidas DISABLE ROW LEVEL SECURITY;
ALTER TABLE comentarios DISABLE ROW LEVEL SECURITY;
GRANT ALL ON postagens, curtidas, comentarios TO anon, authenticated;
