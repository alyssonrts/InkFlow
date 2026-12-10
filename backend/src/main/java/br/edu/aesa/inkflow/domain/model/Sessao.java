
package br.edu.aesa.inkflow.domain.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "sessao")
public class Sessao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_sessao")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_projeto", nullable = false)
    private ProjetoTatuagem projeto;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_sala", nullable = false)
    private Sala sala;

    @Column(name = "data_hora_inicio", nullable = false)
    private LocalDateTime dataHoraInicio;

    @Column(name = "data_hora_fim", nullable = false)
    private LocalDateTime dataHoraFim;

    @Column(name = "status", nullable = false, length = 20)
    private String status;

    @Column(name = "is_retoque", nullable = false)
    private boolean retoque;

    @Column(name = "observacoes", columnDefinition = "TEXT")
    private String observacoes;

    @Column(name = "area_trabalhada", length = 255)
    private String areaTrabalhada;

    @Column(name = "duracao_real_minutos")
    private Integer duracaoRealMinutos;

    @Column(name = "data_realizacao")
    private LocalDateTime dataRealizacao;

    protected Sessao() {
    }

    public Sessao(
            ProjetoTatuagem projeto,
            Sala sala,
            LocalDateTime dataHoraInicio,
            LocalDateTime dataHoraFim,
            boolean retoque,
            String observacoes) {

        if (dataHoraInicio == null
                || dataHoraFim == null
                || !dataHoraFim.isAfter(dataHoraInicio)) {

            throw new IllegalArgumentException(
                    "O horário de término deve ser posterior ao início.");
        }

        this.projeto = projeto;
        this.sala = sala;
        this.dataHoraInicio = dataHoraInicio;
        this.dataHoraFim = dataHoraFim;
        this.status = "AGENDADA";
        this.retoque = retoque;
        this.observacoes = observacoes;
    }    
        // ETAPA 6 - Registrar a execução da sessão
public void registrarRealizacao(
        String areaTrabalhada,
        Integer duracaoRealMinutos,
        String observacoes,
        LocalDateTime dataRealizacao) {

    if (!"AGENDADA".equals(this.status)) {
        throw new IllegalStateException(
                "Somente sessões agendadas podem ser encerradas.");
    }

    if (dataRealizacao == null
            || dataRealizacao.isBefore(this.dataHoraInicio)) {
        throw new IllegalArgumentException(
                "A sessão ainda não pode ser encerrada.");
    }

    if (areaTrabalhada == null
            || areaTrabalhada.isBlank()
            || areaTrabalhada.trim().length() > 255) {
        throw new IllegalArgumentException(
                "Informe uma área trabalhada válida.");
    }

    if (duracaoRealMinutos == null
            || duracaoRealMinutos <= 0) {
        throw new IllegalArgumentException(
                "Informe uma duração real válida.");
    }

    this.areaTrabalhada = areaTrabalhada.trim();
    this.duracaoRealMinutos = duracaoRealMinutos;
    this.observacoes = observacoes;
    this.dataRealizacao = dataRealizacao;
    this.status = "REALIZADA";
}

    public String getAreaTrabalhada() {
    return areaTrabalhada;
    }

    public Integer getDuracaoRealMinutos() {
    return duracaoRealMinutos;
    }

    public LocalDateTime getDataRealizacao() {
    return dataRealizacao;
    }
    

    public Integer getId() {
        return id;
    }

    public ProjetoTatuagem getProjeto() {
        return projeto;
    }

    public Sala getSala() {
        return sala;
    }

    public LocalDateTime getDataHoraInicio() {
        return dataHoraInicio;
    }

    public LocalDateTime getDataHoraFim() {
        return dataHoraFim;
    }

    public String getStatus() {
        return status;
    }

    public boolean isRetoque() {
        return retoque;
    }

    public String getObservacoes() {
        return observacoes;
    }
}
