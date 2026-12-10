package br.edu.aesa.inkflow.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ConclusaoProjetoResponse(

        Integer idProjeto,
        String statusProjeto,
        LocalDateTime dataConclusao,
        long sessoesRealizadas,
        Integer sessoesEstimadas,
        Integer idGarantia,
        LocalDate dataInicioGarantia,
        LocalDate dataLimiteGarantia

) {
}