package br.edu.aesa.inkflow.repository;

import br.edu.aesa.inkflow.domain.model.MovimentacaoEstoque;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MovimentacaoEstoqueRepository
        extends JpaRepository<MovimentacaoEstoque, Integer> {

    List<MovimentacaoEstoque>
            findByLoteIdOrderByDataMovimentacaoDesc(
                    Integer loteId);

    List<MovimentacaoEstoque>
            findBySessaoIdOrderByIdAsc(
                    Integer sessaoId);
}