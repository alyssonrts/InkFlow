package br.edu.aesa.inkflow.controller;

import br.edu.aesa.inkflow.dto.ConclusaoProjetoResponse;
import br.edu.aesa.inkflow.dto.RespostaApi;
import br.edu.aesa.inkflow.service.ConclusaoProjetoService;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/projetos")
public class ConclusaoProjetoController {

    private final ConclusaoProjetoService service;

    public ConclusaoProjetoController(
            ConclusaoProjetoService service) {

        this.service = service;
    }

    @PostMapping("/{id}/concluir")
    public RespostaApi<ConclusaoProjetoResponse> concluir(
            @PathVariable Integer id,
            Authentication authentication) {

        return RespostaApi.ok(
                service.concluir(
                        authentication.getName(),
                        id),
                "Projeto concluído e garantia iniciada com sucesso");
    }
}