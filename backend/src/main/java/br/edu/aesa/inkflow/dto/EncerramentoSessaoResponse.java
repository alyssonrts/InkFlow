package br.edu.aesa.inkflow.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record EncerramentoSessaoResponse(

        Integer idSessao,
        Integer idProjeto,
        String statusSessao,
        String statusProjeto,
        String areaTrabalhada,
        Integer duracaoRealMinutos,
        String observacoes,
        LocalDateTime dataRealizacao,
        LocalDate dataLibProxima,
        List<String> fotos,
        List<MaterialUtilizadoResponse> materiais

) {
}