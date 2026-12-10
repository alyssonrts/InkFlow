package br.edu.aesa.inkflow.dto;

import java.time.LocalDate;

public record LoteMaterialResponse(

    Integer id,
    Integer materialId,
    String materialNome,
    String unidade,
    String codigoLote,
    Integer quantidade,
    LocalDate dataValidade,
    boolean vencido,
    boolean disponivel

) {
}
