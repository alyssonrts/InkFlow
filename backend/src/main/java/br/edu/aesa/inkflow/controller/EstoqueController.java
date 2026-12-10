package br.edu.aesa.inkflow.controller;

import java.util.List;

import jakarta.validation.Valid;
import br.edu.aesa.inkflow.dto.*;
import br.edu.aesa.inkflow.service.EstoqueService;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class EstoqueController {

    private final EstoqueService estoque;

    public EstoqueController(EstoqueService estoque) {
        this.estoque = estoque;
    }

    @GetMapping("/materiais")
    public RespostaApi<List<MaterialResponse>> listarMateriais() {
        return RespostaApi.ok(
            estoque.listarMateriais(),
            "Materiais listados com sucesso"
        );
    }

    @PostMapping("/materiais")
    @ResponseStatus(HttpStatus.CREATED)
    public RespostaApi<MaterialResponse> cadastrarMaterial(
            @Valid @RequestBody MaterialRequest dados) {

        return RespostaApi.ok(
            estoque.cadastrarMaterial(dados),
            "Material cadastrado com sucesso"
        );
    }

    @GetMapping("/lotes")
    public RespostaApi<List<LoteMaterialResponse>> listarLotes(
            @RequestParam(name = "materialId", required = false)
            Integer materialId) {

        return RespostaApi.ok(
            estoque.listarLotes(materialId),
            "Lotes listados com sucesso"
        );
    }

    @PostMapping("/lotes")
    @ResponseStatus(HttpStatus.CREATED)
    public RespostaApi<LoteMaterialResponse> cadastrarLote(
            @Valid @RequestBody LoteMaterialRequest dados) {

        return RespostaApi.ok(
            estoque.cadastrarLote(dados),
            "Lote cadastrado com sucesso"
        );
    }
}
