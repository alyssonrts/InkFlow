
package br.edu.aesa.inkflow.repository;

import br.edu.aesa.inkflow.domain.model.Sessao;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;

public interface SessaoRepository
        extends JpaRepository<Sessao, Integer> {

    // Listar as sessões de um projeto
    List<Sessao> findByProjetoIdOrderByDataHoraInicioAsc(
            Integer projetoId);

    // Listar as sessões de um tatuador
    List<Sessao> findByProjetoTatuadorIdOrderByDataHoraInicioAsc(
            Integer tatuadorId);

    // Listar as sessões de um cliente
    List<Sessao> findByProjetoClienteIdOrderByDataHoraInicioAsc(
            Integer clienteId);

    // Verificar conflitos de horário na sala
    @Query("""
        SELECT COUNT(s)
        FROM Sessao s
        WHERE s.sala.id = :salaId
          AND s.status <> 'CANCELADA'
          AND s.dataHoraInicio < :fim
          AND s.dataHoraFim > :inicio
        """)
    long contarConflitosSala(
            @Param("salaId") Integer salaId,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim);

    // Verificar conflitos de horário do tatuador
    @Query("""
        SELECT COUNT(s)
        FROM Sessao s
        WHERE s.projeto.tatuador.id = :tatuadorId
          AND s.status <> 'CANCELADA'
          AND s.dataHoraInicio < :fim
          AND s.dataHoraFim > :inicio
        """)
    long contarConflitosTatuador(
            @Param("tatuadorId") Integer tatuadorId,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim);

    // Verificar conflitos de horário do cliente
    @Query("""
        SELECT COUNT(s)
        FROM Sessao s
        WHERE s.projeto.cliente.id = :clienteId
          AND s.status <> 'CANCELADA'
          AND s.dataHoraInicio < :fim
          AND s.dataHoraFim > :inicio
        """)
    long contarConflitosCliente(
            @Param("clienteId") Integer clienteId,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim);

    // Buscar conflitos de disponibilidade em um período
    @Query("""
        SELECT s
        FROM Sessao s
        WHERE s.status <> 'CANCELADA'
          AND s.dataHoraInicio < :fim
          AND s.dataHoraFim > :inicio
          AND (
              s.projeto.cliente.id = :clienteId
              OR s.projeto.tatuador.id = :tatuadorId
              OR s.sala.id = :salaId
          )
        ORDER BY s.dataHoraInicio ASC
        """)
    List<Sessao> buscarConflitosNoPeriodo(
            @Param("clienteId") Integer clienteId,
            @Param("tatuadorId") Integer tatuadorId,
            @Param("salaId") Integer salaId,
            @Param("inicio") LocalDateTime inicio,
            @Param("fim") LocalDateTime fim);

    // Contar sessões normais não canceladas do projeto
    long countByProjetoIdAndRetoqueFalseAndStatusNot(
            Integer projetoId,
            String status);
            
    // Bloquear a sessão durante o encerramento
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT s
        FROM Sessao s
        WHERE s.id = :id
        """)
    Optional<Sessao> buscarParaAtualizacao(
            @Param("id") Integer id);

    // Contar sessões normais realizadas
    long countByProjetoIdAndRetoqueFalseAndStatus(
            Integer projetoId,
            String status);

            // Verificar se existe retoque com determinado status
boolean existsByProjetoIdAndRetoqueTrueAndStatus(
        Integer projetoId,
        String status);

// Contabilizar sessoes de retoque por status
long countByProjetoIdAndRetoqueTrueAndStatus(
        Integer projetoId,
        String status);
        
}
