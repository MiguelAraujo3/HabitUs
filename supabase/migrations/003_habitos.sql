-- Migração 002: Hábitos e conclusões de hábitos (US05)
-- Segue o padrão da 001: ids e datas em TEXT (datas no formato 'AAAA-MM-DD') e id_usuario em TEXT
-- sem chave estrangeira, porque os usuários ainda não estão no banco (o login é local).
-- As regras de validação do banco (CHECKs) espelham src/rules/frequencia.ts e src/rules/habito.ts.

-- 0. Função: confere se a frequência (JSONB) tem um formato válido.
-- Espelha validarFrequencia (src/rules/frequencia.ts):
--   {"tipo": "diaria"}
--   {"tipo": "dias-semana", "dias": [0..6 sem repetir, de 1 a 7 itens], "historico": [...] (opcional)}
--   {"tipo": "vezes-semana", "vezes": inteiro de 1 a 7}
-- É uma função porque o CHECK não aceita subconsulta direto. IMMUTABLE: depende só do argumento.
CREATE OR REPLACE FUNCTION frequencia_habito_valida(frequencia JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    tipo TEXT;
    dias JSONB;
    quantidade INTEGER;
BEGIN
    IF frequencia IS NULL OR jsonb_typeof(frequencia) <> 'object' THEN
        RETURN FALSE;
    END IF;

    tipo := frequencia ->> 'tipo';

    IF tipo = 'diaria' THEN
        RETURN TRUE;
    END IF;

    IF tipo = 'vezes-semana' THEN
        -- COALESCE: se "vezes" não existir, a conta dá NULL, e NULL passaria no CHECK
        RETURN COALESCE(
            jsonb_typeof(frequencia -> 'vezes') = 'number' AND (frequencia ->> 'vezes') ~ '^[1-7]$',
            FALSE
        );
    END IF;

    IF tipo = 'dias-semana' THEN
        dias := frequencia -> 'dias';
        IF dias IS NULL OR jsonb_typeof(dias) <> 'array' THEN
            RETURN FALSE;
        END IF;

        quantidade := jsonb_array_length(dias);
        IF quantidade < 1 OR quantidade > 7 THEN
            RETURN FALSE;
        END IF;

        -- Cada dia é um número inteiro de 0 (domingo) a 6 (sábado)
        IF EXISTS (
            SELECT 1 FROM jsonb_array_elements(dias) AS d(valor)
            WHERE jsonb_typeof(d.valor) <> 'number' OR (d.valor #>> '{}') !~ '^[0-6]$'
        ) THEN
            RETURN FALSE;
        END IF;

        -- Sem dias repetidos
        IF (SELECT count(DISTINCT d.valor) FROM jsonb_array_elements(dias) AS d(valor)) <> quantidade THEN
            RETURN FALSE;
        END IF;

        -- O histórico de trocas de dias é opcional, mas, se existir, é uma lista
        IF jsonb_typeof(frequencia -> 'historico') IS NOT NULL
           AND jsonb_typeof(frequencia -> 'historico') <> 'array' THEN
            RETURN FALSE;
        END IF;

        RETURN TRUE;
    END IF;

    RETURN FALSE;
END;
$$;

-- 1. Tabela: habitos
-- Hábitos de cada usuário (a frequência fica em JSONB, como no objeto Habito do código).
CREATE TABLE IF NOT EXISTS habitos (
    id TEXT PRIMARY KEY,
    id_usuario TEXT NOT NULL,
    nome TEXT NOT NULL,
    categoria TEXT NOT NULL,
    descricao TEXT NOT NULL DEFAULT '',
    frequencia JSONB NOT NULL,
    data_criacao TEXT NOT NULL, -- Formato 'AAAA-MM-DD'
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    -- Só para ordenar: o Postgres não garante a ordem de inserção, e a tela lista os hábitos
    -- na ordem em que foram criados (como era no localStorage). Não faz parte do objeto Habito.
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_habitos_nome CHECK (char_length(btrim(nome)) >= 1 AND char_length(nome) <= 60),
    -- Mesmas chaves de ROTULOS_CATEGORIA (src/rules/habito.ts). Nova categoria = nova migração.
    CONSTRAINT ck_habitos_categoria CHECK (categoria IN (
        'saude', 'esportes', 'estudos', 'leitura', 'alimentacao', 'sono',
        'mental', 'financas', 'organizacao', 'hobbies', 'outros'
    )),
    CONSTRAINT ck_habitos_descricao CHECK (char_length(descricao) <= 200),
    CONSTRAINT ck_habitos_frequencia CHECK (frequencia_habito_valida(frequencia)),
    CONSTRAINT ck_habitos_data_criacao CHECK (data_criacao ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
);

CREATE INDEX IF NOT EXISTS idx_habitos_id_usuario ON habitos(id_usuario);

-- 2. Tabela: conclusoes_habito
-- Dias em que um hábito foi feito. A exclusão do hábito apaga as conclusões dele (CASCADE).
CREATE TABLE IF NOT EXISTS conclusoes_habito (
    id TEXT PRIMARY KEY,
    id_habito TEXT NOT NULL REFERENCES habitos(id) ON DELETE CASCADE,
    data TEXT NOT NULL, -- Formato 'AAAA-MM-DD'
    CONSTRAINT ck_conclusoes_habito_data CHECK (data ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
    -- No máximo uma conclusão por hábito por dia. Esta restrição também serve de índice
    -- para buscar as conclusões de um hábito (id_habito é a primeira coluna).
    CONSTRAINT uq_conclusoes_habito_dia UNIQUE (id_habito, data)
);

CREATE INDEX IF NOT EXISTS idx_conclusoes_habito_data ON conclusoes_habito(data);

-- 3. Permissões (RLS)
-- O RLS fica LIGADO. Como o login do app é local (não usa o Supabase Auth), o banco ainda não
-- sabe quem é o usuário e não dá para restringir cada hábito ao dono.
--
-- POLICIES PROVISÓRIAS (decisão da equipe, enquanto o desenvolvimento não termina): liberam
-- ler, criar, editar e excluir para quem usa a chave pública (anon) ou está logado no Supabase
-- (authenticated). É o mesmo acesso que as tabelas da 001 já têm (sem RLS). ATENÇÃO: qualquer
-- pessoa com a chave pública do app consegue ler, alterar e apagar os hábitos de TODOS os usuários.
-- Não use estas policies em produção com dados reais.
ALTER TABLE habitos ENABLE ROW LEVEL SECURITY;
ALTER TABLE conclusoes_habito ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS habitos_provisorio_acesso_total ON habitos;
CREATE POLICY habitos_provisorio_acesso_total ON habitos
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS conclusoes_habito_provisorio_acesso_total ON conclusoes_habito;
CREATE POLICY conclusoes_habito_provisorio_acesso_total ON conclusoes_habito
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

-- Quando o login migrar para o Supabase Auth: apague as policies provisórias e crie as definitivas
-- (cada usuário só enxerga e mexe nos próprios hábitos). Modelo previsto, que pressupõe
-- id_usuario = id do usuário no Supabase Auth, convertido para texto:
--
-- DROP POLICY habitos_provisorio_acesso_total ON habitos;
-- DROP POLICY conclusoes_habito_provisorio_acesso_total ON conclusoes_habito;
--
-- CREATE POLICY habitos_do_dono ON habitos
--     FOR ALL
--     TO authenticated
--     USING (id_usuario = auth.uid()::text)
--     WITH CHECK (id_usuario = auth.uid()::text);
--
-- CREATE POLICY conclusoes_habito_do_dono ON conclusoes_habito
--     FOR ALL
--     TO authenticated
--     USING (EXISTS (
--         SELECT 1 FROM habitos h
--         WHERE h.id = conclusoes_habito.id_habito AND h.id_usuario = auth.uid()::text
--     ))
--     WITH CHECK (EXISTS (
--         SELECT 1 FROM habitos h
--         WHERE h.id = conclusoes_habito.id_habito AND h.id_usuario = auth.uid()::text
--     ));
