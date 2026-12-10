package br.edu.aesa.inkflow.controller;

import br.edu.aesa.inkflow.dto.EncerramentoSessaoRequest;
import br.edu.aesa.inkflow.dto.EncerramentoSessaoResponse;
import br.edu.aesa.inkflow.dto.RespostaApi;
import br.edu.aesa.inkflow.service.EncerramentoSessaoService;

import jakarta.validation.Valid;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/sessoes")
public class EncerramentoSessaoController {

    private final EncerramentoSessaoService service;

    public EncerramentoSessaoController(
            EncerramentoSessaoService service) {

        this.service = service;
    }

    @PostMapping("/{id}/encerrar")
    public RespostaApi<EncerramentoSessaoResponse> encerrar(
            @PathVariable Integer id,
            @Valid @RequestBody EncerramentoSessaoRequest request,
            Authentication authentication) {

        EncerramentoSessaoResponse resposta =
                service.encerrar(
                        authentication.getName(),
                        id,
                        request);

        return RespostaApi.ok(
                resposta,
                "Sessão encerrada com sucesso");
    }
}