package br.edu.aesa.inkflow.repository;

import br.edu.aesa.inkflow.domain.model.FotoSessao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FotoSessaoRepository
        extends JpaRepository<FotoSessao, Integer> {

    List<FotoSessao> findBySessaoIdOrderByIdAsc(
            Integer sessaoId);
}