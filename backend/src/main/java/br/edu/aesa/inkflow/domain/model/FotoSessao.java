package br.edu.aesa.inkflow.domain.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "foto_sessao")
public class FotoSessao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_foto")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_sessao", nullable = false)
    private Sessao sessao;

    @Column(name = "imagem_url", nullable = false, length = 1000)
    private String imagemUrl;

    @Column(name = "data_cadastro", nullable = false)
    private LocalDateTime dataCadastro;

    protected FotoSessao() {
    }

    public FotoSessao(Sessao sessao, String imagemUrl) {

        if (imagemUrl == null
                || imagemUrl.isBlank()
                || imagemUrl.length() > 1000) {
            throw new IllegalArgumentException(
                    "Informe uma imagem válida.");
        }

        this.sessao = sessao;
        this.imagemUrl = imagemUrl.trim();
        this.dataCadastro = LocalDateTime.now(
                ZoneId.of("America/Recife"));
    }

    public Integer getId() {
        return id;
    }

    public Sessao getSessao() {
        return sessao;
    }

    public String getImagemUrl() {
        return imagemUrl;
    }

    public LocalDateTime getDataCadastro() {
        return dataCadastro;
    }
}