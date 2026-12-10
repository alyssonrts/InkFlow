package br.edu.aesa.inkflow.repository;

import br.edu.aesa.inkflow.domain.model.ItemMaterialSessao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ItemMaterialSessaoRepository
        extends JpaRepository<ItemMaterialSessao, Integer> {

    List<ItemMaterialSessao> findBySessaoIdOrderByIdAsc(
            Integer sessaoId);
}