package br.edu.aesa.inkflow.dto;

import java.time.LocalDate;

public record MaterialUtilizadoResponse(

        Integer loteId,
        String materialNome,
        String codigoLote,
        String unidade,
        Integer quantidade,
        LocalDate dataValidade

) {
}