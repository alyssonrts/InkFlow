package br.edu.aesa.inkflow.domain.model;

import java.time.LocalDate;
import jakarta.persistence.*;
import br.edu.aesa.inkflow.domain.exception.RegraDeNegocioException;

@Entity
@Table(name = "lote_material")
public class LoteMaterial {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_lote")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_material", nullable = false)
    private Material material;

    @Column(name = "codigo_lote", nullable = false, length = 50)
    private String codigoLote;

    @Column(nullable = false)
    private Integer quantidade;

    @Column(name = "data_validade", nullable = false)
    private LocalDate dataValidade;

    protected LoteMaterial() {
    }

    public LoteMaterial(
            Material material,
            String codigoLote,
            Integer quantidade,
            LocalDate dataValidade) {

        this.material = material;
        this.codigoLote = codigoLote;
        this.quantidade = quantidade;
        this.dataValidade = dataValidade;
    }

    public void consumir(int quantidadeUtilizada, LocalDate data) {
        if (quantidadeUtilizada <= 0) {
            throw new RegraDeNegocioException(
                "A quantidade utilizada deve ser positiva");
        }

        if (dataValidade.isBefore(data)) {
            throw new RegraDeNegocioException(
                "Não é permitido utilizar um lote vencido");
        }

        if (quantidadeUtilizada > quantidade) {
            throw new RegraDeNegocioException(
                "Quantidade insuficiente no lote " + codigoLote);
        }

        quantidade -= quantidadeUtilizada;
    }

    public Integer getId() {
        return id;
    }

    public Material getMaterial() {
        return material;
    }

    public String getCodigoLote() {
        return codigoLote;
    }

    public Integer getQuantidade() {
        return quantidade;
    }

    public LocalDate getDataValidade() {
        return dataValidade;
    }
}
