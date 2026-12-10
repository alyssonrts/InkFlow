package br.edu.aesa.inkflow.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.util.List;

public record EncerramentoSessaoRequest(

        @NotBlank(message = "Informe a área trabalhada.")
        @Size(max = 255)
        String areaTrabalhada,

        @NotNull(message = "Informe a duração real.")
        @Positive(message = "A duração deve ser maior que zero.")
        Integer duracaoRealMinutos,

        @Size(max = 2000)
        String observacoes,

        @Size(max = 10)
        List<@NotBlank @Size(max = 1000) String> fotos,

        @NotEmpty(message = "Informe os materiais utilizados.")
        @Size(max = 100)
        List<@NotNull @Valid MaterialUtilizadoRequest> materiais

) {
}