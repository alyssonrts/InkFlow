package br.edu.aesa.inkflow.dto;

import java.time.LocalDate;
import jakarta.validation.constraints.*;

public record LoteMaterialRequest(

    @NotNull
    @Positive
    Integer materialId,

    @NotBlank
    @Size(max = 50)
    String codigoLote,

    @NotNull
    @Positive
    Integer quantidade,

    @NotNull
    LocalDate dataValidade

) {
}
