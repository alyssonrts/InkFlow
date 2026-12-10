package br.edu.aesa.inkflow.domain.model;

import jakarta.persistence.*;

@Entity
@Table(name = "material")
public class Material {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_material")
    private Integer id;

    @Column(nullable = false, length = 100)
    private String nome;

    @Column(nullable = false, length = 20)
    private String unidade;

    @Column(name = "estoque_minimo", nullable = false)
    private Integer estoqueMinimo;

    protected Material() {
    }

    public Material(String nome, String unidade, Integer estoqueMinimo) {
        this.nome = nome;
        this.unidade = unidade;
        this.estoqueMinimo = estoqueMinimo;
    }

    public Integer getId() {
        return id;
    }

    public String getNome() {
        return nome;
    }

    public String getUnidade() {
        return unidade;
    }

    public Integer getEstoqueMinimo() {
        return estoqueMinimo;
    }
}
