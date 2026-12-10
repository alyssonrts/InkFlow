package br.edu.aesa.inkflow.service;

import br.edu.aesa.inkflow.domain.exception.*;
import br.edu.aesa.inkflow.domain.model.*;
import br.edu.aesa.inkflow.dto.*;
import br.edu.aesa.inkflow.repository.*;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import java.time.LocalDateTime;
import java.time.ZoneId;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConclusaoProjetoService {

    private static final ZoneId FUSO =
            ZoneId.of("America/Recife");

    private final UsuarioRepository usuarios;
    private final ProjetoTatuagemRepository projetos;
    private final OrcamentoRepository orcamentos;
    private final SessaoRepository sessoes;
    private final GarantiaRepository garantias;
    private final ParametroNegocioRepository parametros;
    private final JdbcTemplate jdbc;
    private final EntityManager entityManager;

    public ConclusaoProjetoService(
            UsuarioRepository usuarios,
            ProjetoTatuagemRepository projetos,
            OrcamentoRepository orcamentos,
            SessaoRepository sessoes,
            GarantiaRepository garantias,
            ParametroNegocioRepository parametros,
            JdbcTemplate jdbc,
            EntityManager entityManager) {

        this.usuarios = usuarios;
        this.projetos = projetos;
        this.orcamentos = orcamentos;
        this.sessoes = sessoes;
        this.garantias = garantias;
        this.parametros = parametros;
        this.jdbc = jdbc;
        this.entityManager = entityManager;
    }

    @Transactional
    public ConclusaoProjetoResponse concluir(
            String email,
            Integer projetoId) {

        Usuario usuario = usuarios
                .findByEmailIgnoreCase(email)
                .filter(Usuario::isAtivo)
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Usuário não autorizado"));

        // Somente tatuadores podem concluir projetos
        if (usuario.getPerfil() != Perfil.TATUADOR
                || usuario.getTatuador() == null) {

            throw new AccessDeniedException(
                    "Apenas tatuadores podem concluir projetos");
        }

        ProjetoTatuagem projeto = projetos
                .findById(projetoId)
                .orElseThrow(() ->
                        new RecursoNaoEncontradoException(
                                "Projeto não encontrado"));

        // Verificar o responsável pelo projeto
        if (!projeto.getTatuador().getId()
                .equals(usuario.getTatuador().getId())) {

            throw new AccessDeniedException(
                    "Este projeto pertence a outro tatuador");
        }

        // Impedir conclusões simultâneas
        entityManager.refresh(
                projeto,
                LockModeType.PESSIMISTIC_WRITE);

        if (!"EM_CICATRIZACAO".equals(projeto.getStatus())) {

            throw new RegraDeNegocioException(
                    "O projeto não está apto para conclusão");
        }

        Orcamento orcamento = orcamentos
                .findByProjetoId(projetoId)
                .orElseThrow(() ->
                        new RegraDeNegocioException(
                                "Orçamento não encontrado"));

        if (!orcamento.estaTotalmenteAprovado()) {

            throw new RegraDeNegocioException(
                    "O orçamento não está aprovado");
        }

        long realizadas = sessoes
                .countByProjetoIdAndRetoqueFalseAndStatus(
                        projetoId,
                        "REALIZADA");

        long agendadas = sessoes
                .countByProjetoIdAndRetoqueFalseAndStatus(
                        projetoId,
                        "AGENDADA");

        // Todas as sessões devem estar realizadas
        if (orcamento.getSessoesEstimadas() == null
                || orcamento.getSessoesEstimadas() <= 0
                || realizadas < orcamento.getSessoesEstimadas()
                || agendadas > 0) {

            throw new RegraDeNegocioException(
                    "Todas as sessões previstas devem ser realizadas "
                    + "antes da conclusão do projeto");
        }

        // Impedir garantia duplicada
        if (garantias.existsByProjetoId(projetoId)) {

            throw new RegraDeNegocioException(
                    "Este projeto já possui garantia");
        }

        Integer prazoGarantia = parametros
                .findById("PRAZO_GARANTIA_DIAS")
                .orElseThrow(() ->
                        new RegraDeNegocioException(
                                "Prazo de garantia não configurado"))
                .getValor();

        if (prazoGarantia == null || prazoGarantia <= 0) {

            throw new RegraDeNegocioException(
                    "Prazo de garantia inválido");
        }

        LocalDateTime agora = LocalDateTime.now(FUSO);

        String statusAnterior = projeto.getStatus();

        // RF-16 - Conclusão manual do projeto
        projeto.concluirProjeto(agora);

        // RF-17 - Abertura automática da garantia
        Garantia garantia = garantias.save(
                new Garantia(
                        projeto,
                        agora.toLocalDate(),
                        prazoGarantia));

        // Registrar a mudança no histórico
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
            usuario.getId(),
            agora);

        return new ConclusaoProjetoResponse(
                projeto.getId(),
                projeto.getStatus(),
                projeto.getDataConclusao(),
                realizadas,
                orcamento.getSessoesEstimadas(),
                garantia.getId(),
                garantia.getDataInicio(),
                garantia.getDataLimite());
    }
}