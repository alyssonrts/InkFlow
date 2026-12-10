package br.edu.aesa.inkflow.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record MaterialUtilizadoRequest(

        @NotNull(message = "Informe o lote.")
        @Positive
        Integer loteId,

        @NotNull(message = "Informe a quantidade.")
        @Positive(message = "A quantidade deve ser maior que zero.")
        Integer quantidade

) {
}