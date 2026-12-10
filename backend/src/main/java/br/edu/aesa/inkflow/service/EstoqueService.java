package br.edu.aesa.inkflow.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import br.edu.aesa.inkflow.domain.model.Material;
import br.edu.aesa.inkflow.domain.model.LoteMaterial;
import br.edu.aesa.inkflow.domain.exception.RegraDeNegocioException;
import br.edu.aesa.inkflow.domain.exception.RecursoNaoEncontradoException;
import br.edu.aesa.inkflow.dto.*;
import br.edu.aesa.inkflow.repository.MaterialRepository;
import br.edu.aesa.inkflow.repository.LoteMaterialRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EstoqueService {

    private static final ZoneId FUSO = ZoneId.of("America/Recife");

    private final MaterialRepository materiais;
    private final LoteMaterialRepository lotes;

    public EstoqueService(
            MaterialRepository materiais,
            LoteMaterialRepository lotes) {

        this.materiais = materiais;
        this.lotes = lotes;
    }

    @Transactional(readOnly = true)
    public List<MaterialResponse> listarMateriais() {
        return materiais.findAllByOrderByNomeAsc()
            .stream()
            .map(this::respostaMaterial)
            .toList();
    }

    @Transactional
    public MaterialResponse cadastrarMaterial(MaterialRequest dados) {

        String nome = dados.nome().trim();

        if (materiais.existsByNomeIgnoreCase(nome)) {
            throw new RegraDeNegocioException(
                "Já existe um material com esse nome");
        }

        Material material = new Material(
            nome,
            dados.unidade().trim(),
            dados.estoqueMinimo()
        );

        return respostaMaterial(materiais.save(material));
    }

    @Transactional(readOnly = true)
    public List<LoteMaterialResponse> listarLotes(Integer materialId) {

        List<LoteMaterial> registros = materialId == null
            ? lotes.findAllByOrderByDataValidadeAsc()
            : lotes.findByMaterial_IdOrderByDataValidadeAsc(materialId);

        return registros.stream()
            .map(this::respostaLote)
            .toList();
    }

    @Transactional
    public LoteMaterialResponse cadastrarLote(LoteMaterialRequest dados) {

        Material material = materiais.findById(dados.materialId())
            .orElseThrow(() ->
                new RecursoNaoEncontradoException(
                    "Material não encontrado"));

        String codigo = dados.codigoLote().trim();

        if (lotes.existsByMaterial_IdAndCodigoLote(
                material.getId(), codigo)) {

            throw new RegraDeNegocioException(
                "Já existe um lote com esse código para o material");
        }

        if (dados.dataValidade().isBefore(LocalDate.now(FUSO))) {
            throw new RegraDeNegocioException(
                "Não é permitido cadastrar um lote vencido");
        }

        LoteMaterial lote = new LoteMaterial(
            material,
            codigo,
            dados.quantidade(),
            dados.dataValidade()
        );

        return respostaLote(lotes.save(lote));
    }

    private MaterialResponse respostaMaterial(Material material) {

        LocalDate hoje = LocalDate.now(FUSO);

        List<LoteMaterial> registros =
            lotes.findByMaterial_IdOrderByDataValidadeAsc(
                material.getId());

        long total = registros.stream()
            .mapToLong(LoteMaterial::getQuantidade)
            .sum();

        long disponivel = registros.stream()
            .filter(lote -> !lote.getDataValidade().isBefore(hoje))
            .mapToLong(LoteMaterial::getQuantidade)
            .sum();

        return new MaterialResponse(
            material.getId(),
            material.getNome(),
            material.getUnidade(),
            material.getEstoqueMinimo(),
            total,
            disponivel,
            disponivel <= material.getEstoqueMinimo()
        );
    }

    private LoteMaterialResponse respostaLote(LoteMaterial lote) {

        boolean vencido =
            lote.getDataValidade().isBefore(LocalDate.now(FUSO));

        return new LoteMaterialResponse(
            lote.getId(),
            lote.getMaterial().getId(),
            lote.getMaterial().getNome(),
            lote.getMaterial().getUnidade(),
            lote.getCodigoLote(),
            lote.getQuantidade(),
            lote.getDataValidade(),
            vencido,
            !vencido && lote.getQuantidade() > 0
        );
    }
}
