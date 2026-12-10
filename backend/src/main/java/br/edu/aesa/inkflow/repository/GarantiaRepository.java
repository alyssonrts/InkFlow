package br.edu.aesa.inkflow.repository;

import br.edu.aesa.inkflow.domain.model.Garantia;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface GarantiaRepository
        extends JpaRepository<Garantia, Integer> {

    Optional<Garantia> findByProjetoId(Integer projetoId);

    boolean existsByProjetoId(Integer projetoId);
}