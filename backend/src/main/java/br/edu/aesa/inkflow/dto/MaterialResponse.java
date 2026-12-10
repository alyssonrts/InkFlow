package br.edu.aesa.inkflow.dto;

public record MaterialResponse(

    Integer id,
    String nome,
    String unidade,
    Integer estoqueMinimo,
    long estoqueTotal,
    long estoqueDisponivel,
    boolean estoqueBaixo

) {
}
