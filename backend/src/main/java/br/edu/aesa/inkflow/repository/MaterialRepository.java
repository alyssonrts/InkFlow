package br.edu.aesa.inkflow.repository;

import java.util.List;
import br.edu.aesa.inkflow.domain.model.Material;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MaterialRepository
        extends JpaRepository<Material, Integer> {

    List<Material> findAllByOrderByNomeAsc();

    boolean existsByNomeIgnoreCase(String nome);
}
