package br.edu.aesa.inkflow.dto;

import br.edu.aesa.inkflow.domain.model.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record PedidoOrcamentoResponse(
        Integer id,
        String clienteNome,
        Integer tatuadorId,
        String tatuadorNome,
        String descricao,
        String regiaoCorpo,
        String tamanhoAproximado,
        String imagemReferenciaUrl,
        String status,
        LocalDateTime dataAbertura,

        BigDecimal valorTotal,
        Integer sessoesEstimadas,
        Integer duracaoSessaoMinutos,

        Boolean valorAprovado,
        LocalDateTime dataDecisaoValor,

        Boolean desenhoAprovado,
        LocalDateTime dataDecisaoDesenho,
        String desenhoFinalUrl,

        LocalDate dataLibProxima,
        LocalDateTime dataConclusao,

        LocalDate dataInicioGarantia,
        LocalDate dataLimiteGarantia
) {

    public static PedidoOrcamentoResponse de(
            ProjetoTatuagem p,
            Orcamento o) {

        return de(p, o, null);
    }

    public static PedidoOrcamentoResponse de(
            ProjetoTatuagem p,
            Orcamento o,
            Garantia g) {

        return new PedidoOrcamentoResponse(
                p.getId(),
                p.getCliente().getNome(),
                p.getTatuador().getId(),
                p.getTatuador().getNome(),
                p.getDescricao(),
                p.getRegiaoCorpo(),
                p.getTamanhoAproximado(),
                p.getImagemReferenciaUrl(),
                p.getStatus(),
                p.getDataAbertura(),

                o == null ? null : o.getValorTotal(),
                o == null ? null : o.getSessoesEstimadas(),
                o == null ? null : o.getDuracaoSessaoMinutos(),

                o == null ? null : o.getValorAprovado(),
                o == null ? null : o.getDataDecisaoValor(),

                o == null ? null : o.getDesenhoAprovado(),
                o == null ? null : o.getDataDecisaoDesenho(),
                p.getDesenhoFinalUrl(),

                p.getDataLibProxima(),
                p.getDataConclusao(),

                g == null ? null : g.getDataInicio(),
                g == null ? null : g.getDataLimite()
        );
    }
}