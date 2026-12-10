package br.edu.aesa.inkflow.service;

import br.edu.aesa.inkflow.domain.model.*;
import br.edu.aesa.inkflow.domain.exception.*;
import br.edu.aesa.inkflow.dto.*;
import br.edu.aesa.inkflow.repository.*;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeMap;
import java.util.Map;

@Service
public class EncerramentoSessaoService {

    private static final ZoneId FUSO =
            ZoneId.of("America/Recife");

    private final SessaoRepository sessoes;
    private final UsuarioRepository usuarios;
    private final LoteMaterialRepository lotes;
    private final ParametroNegocioRepository parametros;
    private final ItemMaterialSessaoRepository itens;
    private final FotoSessaoRepository fotos;
    private final MovimentacaoEstoqueRepository movimentacoes;
    private final JdbcTemplate jdbc;
    private final EntityManager entityManager;

    public EncerramentoSessaoService(
            SessaoRepository sessoes,
            UsuarioRepository usuarios,
            LoteMaterialRepository lotes,
            ParametroNegocioRepository parametros,
            ItemMaterialSessaoRepository itens,
            FotoSessaoRepository fotos,
            MovimentacaoEstoqueRepository movimentacoes,
            JdbcTemplate jdbc,
            EntityManager entityManager) {

        this.sessoes = sessoes;
        this.usuarios = usuarios;
        this.lotes = lotes;
        this.parametros = parametros;
        this.itens = itens;
        this.fotos = fotos;
        this.movimentacoes = movimentacoes;
        this.jdbc = jdbc;
        this.entityManager = entityManager;
    }

    @Transactional
    public EncerramentoSessaoResponse encerrar(
            String email,
            Integer sessaoId,
            EncerramentoSessaoRequest req) {

        Usuario usuario = usuarios.findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new AccessDeniedException(
                                "Usuário não encontrado"));

        if (!usuario.isAtivo()
                || usuario.getPerfil() != Perfil.TATUADOR
                || usuario.getTatuador() == null) {

            throw new AccessDeniedException(
                    "Somente tatuadores podem encerrar sessões");
        }

        // Bloquear a sessão para impedir encerramento duplicado
        Sessao sessao = sessoes
                .buscarParaAtualizacao(sessaoId)
                .orElseThrow(() ->
                        new RecursoNaoEncontradoException(
                                "Sessão não encontrada"));

        ProjetoTatuagem projeto = sessao.getProjeto();

        // Verificar se a sessão pertence ao tatuador
        if (!projeto.getTatuador().getId()
                .equals(usuario.getTatuador().getId())) {

            throw new AccessDeniedException(
                    "Esta sessão pertence a outro tatuador");
        }

        entityManager.refresh(
                projeto, LockModeType.PESSIMISTIC_WRITE);

        if (!"AGENDADA".equals(sessao.getStatus())) {
            throw new RegraDeNegocioException(
                    "Esta sessão não está agendada");
        }

        boolean retoque = sessao.isRetoque();

        if (retoque) {
            if (!"EM_GARANTIA".equals(projeto.getStatus())
                    && !"CONCLUIDO".equals(projeto.getStatus())) {
                throw new RegraDeNegocioException(
                        "O projeto não permite execução de retoque");
            }
        } else if (!"SESSAO_AGENDADA".equals(projeto.getStatus())) {
            throw new RegraDeNegocioException(
                    "O projeto não possui sessão pendente de realização");
        }

        LocalDateTime agora = LocalDateTime.now(FUSO);
        LocalDate hoje = agora.toLocalDate();

        if (agora.isBefore(sessao.getDataHoraInicio())) {
            throw new RegraDeNegocioException(
                    "Não é permitido encerrar uma sessão futura");
        }

        LocalDate dataLiberacao = null;
        if (!retoque) {
            // Consultar prazo de cicatrização configurado
            Integer prazo = parametros
                    .findById("PRAZO_CICATRIZACAO_DIAS")
                    .orElseThrow(() ->
                            new RegraDeNegocioException(
                                    "Prazo de cicatrização não configurado"))
                    .getValor();

            if (prazo == null || prazo <= 0) {
                throw new RegraDeNegocioException(
                        "Prazo de cicatrização inválido");
            }

            dataLiberacao = hoje.plusDays(prazo);

        }

        // Validar os materiais informados
        if (req.materiais() == null
                || req.materiais().isEmpty()) {

            throw new RegraDeNegocioException(
                    "Informe os materiais utilizados");
        }

        // Agrupar quantidades por lote e ordenar os bloqueios
        Map<Integer, Integer> quantidades = new TreeMap<>();

        for (MaterialUtilizadoRequest item : req.materiais()) {

            if (item == null
                    || item.loteId() == null
                    || item.loteId() <= 0
                    || item.quantidade() == null
                    || item.quantidade() <= 0) {

                throw new RegraDeNegocioException(
                        "Material ou quantidade inválida");
            }

            try {
                quantidades.merge(
                        item.loteId(),
                        item.quantidade(),
                        Math::addExact);

            } catch (ArithmeticException e) {
                throw new RegraDeNegocioException(
                        "Quantidade de material acima do limite");
            }
        }

        List<MaterialUtilizadoResponse> materiaisUtilizados =
                new ArrayList<>();

        // Realizar a baixa automática do estoque
        for (Map.Entry<Integer, Integer> registro
                : quantidades.entrySet()) {

            Integer loteId = registro.getKey();
            Integer quantidade = registro.getValue();

            LoteMaterial lote = lotes
                    .buscarParaAtualizacao(loteId)
                    .orElseThrow(() ->
                            new RecursoNaoEncontradoException(
                                    "Lote não encontrado: " + loteId));

            Integer saldoAnterior = lote.getQuantidade();

            // Valida vencimento e quantidade disponível
            lote.consumir(quantidade, hoje);

            Integer saldoPosterior = lote.getQuantidade();

            // Registrar vínculo entre sessão e lote
            itens.save(new ItemMaterialSessao(
                    sessao,
                    lote,
                    quantidade));

            // Registrar histórico da baixa
            movimentacoes.save(new MovimentacaoEstoque(
                    lote,
                    sessao,
                    "SAIDA",
                    quantidade,
                    saldoAnterior,
                    saldoPosterior,
                    "Consumo na sessão " + sessao.getId()));

            materiaisUtilizados.add(
                    new MaterialUtilizadoResponse(
                            lote.getId(),
                            lote.getMaterial().getNome(),
                            lote.getCodigoLote(),
                            lote.getMaterial().getUnidade(),
                            quantidade,
                            lote.getDataValidade()));
        }

        // Registrar fotografias
        List<String> imagensRegistradas = new ArrayList<>();

        if (req.fotos() != null) {

            for (String imagem : req.fotos()) {

                if (imagem == null
                        || !imagem.matches(
                            "^/uploads/[a-zA-Z0-9_-]+\\.(jpg|jpeg|png)$")) {

                    throw new RegraDeNegocioException(
                            "Informe uma imagem enviada pelo sistema");
                }

                fotos.save(new FotoSessao(sessao, imagem));

                imagensRegistradas.add(imagem);
            }
        }

        String observacoes = req.observacoes();

        if (observacoes != null) {
            observacoes = observacoes.trim();

            if (observacoes.isBlank()) {
                observacoes = null;
            }
        }

        // Registrar a realização da sessão
        sessao.registrarRealizacao(
                req.areaTrabalhada(),
                req.duracaoRealMinutos(),
                observacoes,
                agora);

        if (!retoque) {
            String statusAnterior = projeto.getStatus();

            // Iniciar cicatrização
            projeto.iniciarCicatrizacao(dataLiberacao);

            // Registrar histórico de mudança de status
            jdbc.update("""
                    INSERT INTO historico_status_projeto
                        (id_projeto, status_anterior, status_novo,
                         id_usuario, data_hora)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    projeto.getId(),
                    statusAnterior,
                    projeto.getStatus(),
                    usuario.getId(),
                    agora);

        }

        // Retornar os dados da sessão encerrada
        return new EncerramentoSessaoResponse(
                sessao.getId(),
                projeto.getId(),
                sessao.getStatus(),
                projeto.getStatus(),
                sessao.getAreaTrabalhada(),
                sessao.getDuracaoRealMinutos(),
                sessao.getObservacoes(),
                sessao.getDataRealizacao(),
                projeto.getDataLibProxima(),
                imagensRegistradas,
                materiaisUtilizados);
    }
}