-- ETAPA 6 - Execução de sessões e controle de estoque

ALTER TABLE sessao
    ADD COLUMN area_trabalhada VARCHAR(255),
    ADD COLUMN duracao_real_minutos INTEGER
        CHECK (duracao_real_minutos > 0),
    ADD COLUMN data_realizacao TIMESTAMP;

-- Fotografias das sessões realizadas

CREATE TABLE foto_sessao (
    id_foto SERIAL PRIMARY KEY,
    id_sessao INTEGER NOT NULL
        REFERENCES sessao(id_sessao),
    imagem_url VARCHAR(1000) NOT NULL,
    data_cadastro TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_foto_sessao
    ON foto_sessao(id_sessao);

-- Histórico de movimentações de estoque

CREATE TABLE movimentacao_estoque (
    id_movimentacao SERIAL PRIMARY KEY,
    id_lote INTEGER NOT NULL
        REFERENCES lote_material(id_lote),
    id_sessao INTEGER
        REFERENCES sessao(id_sessao),
    tipo VARCHAR(20) NOT NULL
        CHECK (tipo IN ('ENTRADA', 'SAIDA')),
    quantidade INTEGER NOT NULL
        CHECK (quantidade > 0),
    saldo_anterior INTEGER NOT NULL
        CHECK (saldo_anterior >= 0),
    saldo_posterior INTEGER NOT NULL
        CHECK (saldo_posterior >= 0),
    motivo VARCHAR(255),
    data_movimentacao TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_movimentacao_lote
    ON movimentacao_estoque(id_lote);

CREATE INDEX idx_movimentacao_sessao
    ON movimentacao_estoque(id_sessao);

CREATE INDEX idx_item_material_sessao
    ON item_material_sessao(id_sessao);

CREATE INDEX idx_item_material_lote
    ON item_material_sessao(id_lote);