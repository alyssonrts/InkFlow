package br.edu.aesa.inkflow.dto;

import jakarta.validation.constraints.*;

public record MaterialRequest(

    @NotBlank
    @Size(max = 100)
    String nome,

    @NotBlank
    @Size(max = 20)
    String unidade,

    @NotNull
    @PositiveOrZero
    Integer estoqueMinimo

) {
}
