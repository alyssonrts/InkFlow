package br.edu.aesa.inkflow.service;

import br.edu.aesa.inkflow.domain.model.Garantia;
import br.edu.aesa.inkflow.domain.model.Orcamento;
import br.edu.aesa.inkflow.domain.model.ProjetoTatuagem;
import br.edu.aesa.inkflow.repository.GarantiaRepository;
import br.edu.aesa.inkflow.repository.OrcamentoRepository;
import br.edu.aesa.inkflow.repository.SessaoRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CicatrizacaoService {

    private static final ZoneId FUSO =
            ZoneId.of("America/Recife");

    private final OrcamentoRepository orcamentos;
    private final SessaoRepository sessoes;
    private final GarantiaRepository garantias;
    private final JdbcTemplate jdbc;
    private final EntityManager entityManager;

    public CicatrizacaoService(
            OrcamentoRepository orcamentos,
            SessaoRepository sessoes,
            GarantiaRepository garantias,
            JdbcTemplate jdbc,
            EntityManager entityManager) {

        this.orcamentos = orcamentos;
        this.sessoes = sessoes;
        this.garantias = garantias;
        this.jdbc = jdbc;
        this.entityManager = entityManager;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void atualizarSituacao(ProjetoTatuagem projeto) {

        LocalDate hoje = LocalDate.now(FUSO);

        if ("EM_GARANTIA".equals(projeto.getStatus())) {

            atualizarGarantia(projeto, hoje);
            return;
        }

        if (!"EM_CICATRIZACAO".equals(projeto.getStatus())
                || projeto.getDataLibProxima() == null
                || hoje.isBefore(projeto.getDataLibProxima())) {

            return;
        }

        entityManager.refresh(
                projeto,
                LockModeType.PESSIMISTIC_WRITE);

        if (!"EM_CICATRIZACAO".equals(projeto.getStatus())
                || projeto.getDataLibProxima() == null
                || hoje.isBefore(projeto.getDataLibProxima())) {

            return;
        }

        Orcamento orcamento = orcamentos
                .findByProjetoId(projeto.getId())
                .orElse(null);

        if (orcamento == null
                || !orcamento.estaTotalmenteAprovado()
                || orcamento.getSessoesEstimadas() == null) {

            return;
        }

        long realizadas = sessoes
                .countByProjetoIdAndRetoqueFalseAndStatus(
                        projeto.getId(),
                        "REALIZADA");

        long agendadas = sessoes
                .countByProjetoIdAndRetoqueFalseAndStatus(
                        projeto.getId(),
                        "AGENDADA");

        if (realizadas >= orcamento.getSessoesEstimadas()
                || agendadas > 0) {

            return;
        }

        String statusAnterior = projeto.getStatus();

        projeto.liberarProximoAgendamento(hoje);

        registrarHistorico(projeto, statusAnterior);
    }

    // ETAPA 6 - Vencimento automatico da garantia
    private void atualizarGarantia(
            ProjetoTatuagem projeto,
            LocalDate hoje) {

        entityManager.refresh(
                projeto,
                LockModeType.PESSIMISTIC_WRITE);

        if (!"EM_GARANTIA".equals(projeto.getStatus())) {
            return;
        }

        Garantia garantia = garantias
                .findByProjetoId(projeto.getId())
                .orElse(null);

        if (garantia == null
                || garantia.getDataLimite() == null) {

            return;
        }

        // A garantia permanece valida durante
        // todo o dia da data limite.
        if (!hoje.isAfter(garantia.getDataLimite())) {

            return;
        }

        String statusAnterior = projeto.getStatus();

        projeto.encerrarGarantia();

        registrarHistorico(projeto, statusAnterior);
    }

    // Registrar mudancas automaticas de estado
    private void registrarHistorico(
            ProjetoTatuagem projeto,
            String statusAnterior) {

        if (statusAnterior.equals(projeto.getStatus())) {
            return;
        }

        jdbc.update("""
            INSERT INTO historico_status_projeto
                (id_projeto,
                 status_anterior,
                 status_novo,
                 id_usuario,
                 data_hora)
            VALUES (?, ?, ?, ?, ?)
            """,
            projeto.getId(),
            statusAnterior,
            projeto.getStatus(),
            null,
            LocalDateTime.now(FUSO));
    }
}