package br.edu.aesa.inkflow.domain.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "movimentacao_estoque")
public class MovimentacaoEstoque {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_movimentacao")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_lote", nullable = false)
    private LoteMaterial lote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_sessao")
    private Sessao sessao;

    @Column(nullable = false, length = 20)
    private String tipo;

    @Column(nullable = false)
    private Integer quantidade;

    @Column(name = "saldo_anterior", nullable = false)
    private Integer saldoAnterior;

    @Column(name = "saldo_posterior", nullable = false)
    private Integer saldoPosterior;

    @Column(length = 255)
    private String motivo;

    @Column(name = "data_movimentacao", nullable = false)
    private LocalDateTime dataMovimentacao;

    protected MovimentacaoEstoque() {
    }

    public MovimentacaoEstoque(
            LoteMaterial lote,
            Sessao sessao,
            String tipo,
            Integer quantidade,
            Integer saldoAnterior,
            Integer saldoPosterior,
            String motivo) {

        if (!"ENTRADA".equals(tipo)
                && !"SAIDA".equals(tipo)) {
            throw new IllegalArgumentException(
                    "Tipo de movimentação inválido.");
        }

        if (quantidade == null || quantidade <= 0) {
            throw new IllegalArgumentException(
                    "Quantidade inválida.");
        }

        if (saldoAnterior == null || saldoAnterior < 0
                || saldoPosterior == null || saldoPosterior < 0) {
            throw new IllegalArgumentException(
                    "Saldo de estoque inválido.");
        }

        long saldoEsperado = "ENTRADA".equals(tipo)
                ? (long) saldoAnterior + quantidade
                : (long) saldoAnterior - quantidade;

        if (saldoEsperado != saldoPosterior) {
            throw new IllegalArgumentException(
                    "Saldo incompatível com a movimentação.");
        }

        this.lote = lote;
        this.sessao = sessao;
        this.tipo = tipo;
        this.quantidade = quantidade;
        this.saldoAnterior = saldoAnterior;
        this.saldoPosterior = saldoPosterior;
        this.motivo = motivo;
        this.dataMovimentacao = LocalDateTime.now(
                ZoneId.of("America/Recife"));
    }

    public Integer getId() {
        return id;
    }

    public LoteMaterial getLote() {
        return lote;
    }

    public Sessao getSessao() {
        return sessao;
    }

    public String getTipo() {
        return tipo;
    }

    public Integer getQuantidade() {
        return quantidade;
    }

    public Integer getSaldoAnterior() {
        return saldoAnterior;
    }

    public Integer getSaldoPosterior() {
        return saldoPosterior;
    }

    public String getMotivo() {
        return motivo;
    }

    public LocalDateTime getDataMovimentacao() {
        return dataMovimentacao;
    }
}