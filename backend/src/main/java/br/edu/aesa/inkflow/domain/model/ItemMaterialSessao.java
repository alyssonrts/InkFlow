package br.edu.aesa.inkflow.domain.model;

import jakarta.persistence.*;

@Entity
@Table(name = "item_material_sessao")
public class ItemMaterialSessao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_item")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_sessao", nullable = false)
    private Sessao sessao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_lote", nullable = false)
    private LoteMaterial lote;

    @Column(nullable = false)
    private Integer quantidade;

    protected ItemMaterialSessao() {
    }

    public ItemMaterialSessao(
            Sessao sessao,
            LoteMaterial lote,
            Integer quantidade) {

        if (quantidade == null || quantidade <= 0) {
            throw new IllegalArgumentException(
                    "A quantidade deve ser maior que zero.");
        }

        this.sessao = sessao;
        this.lote = lote;
        this.quantidade = quantidade;
    }

    public Integer getId() {
        return id;
    }

    public Sessao getSessao() {
        return sessao;
    }

    public LoteMaterial getLote() {
        return lote;
    }

    public Integer getQuantidade() {
        return quantidade;
    }
}