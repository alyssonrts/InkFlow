package br.edu.aesa.inkflow.domain.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "garantia")
public class Garantia {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_garantia")
    private Integer id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "id_projeto",
            nullable = false,
            unique = true)
    private ProjetoTatuagem projeto;

    @Column(name = "data_inicio", nullable = false)
    private LocalDate dataInicio;

    @Column(name = "data_limite", nullable = false)
    private LocalDate dataLimite;

    protected Garantia() {
    }

    public Garantia(
            ProjetoTatuagem projeto,
            LocalDate dataInicio,
            Integer prazoDias) {

        if (projeto == null) {
            throw new IllegalArgumentException(
                    "Projeto obrigatório");
        }

        if (dataInicio == null) {
            throw new IllegalArgumentException(
                    "Data de início obrigatória");
        }

        if (prazoDias == null || prazoDias <= 0) {
            throw new IllegalArgumentException(
                    "Prazo de garantia inválido");
        }

        this.projeto = projeto;
        this.dataInicio = dataInicio;
        this.dataLimite = dataInicio.plusDays(prazoDias);
    }

    public boolean estaVigente(LocalDate data) {

        return data != null
                && !data.isBefore(dataInicio)
                && !data.isAfter(dataLimite);
    }

    public Integer getId() {
        return id;
    }

    public ProjetoTatuagem getProjeto() {
        return projeto;
    }

    public LocalDate getDataInicio() {
        return dataInicio;
    }

    public LocalDate getDataLimite() {
        return dataLimite;
    }
}