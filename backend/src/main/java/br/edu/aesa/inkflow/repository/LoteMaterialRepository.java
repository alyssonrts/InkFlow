package br.edu.aesa.inkflow.repository;

import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;
import br.edu.aesa.inkflow.domain.model.LoteMaterial;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoteMaterialRepository
        extends JpaRepository<LoteMaterial, Integer> {

    List<LoteMaterial> findAllByOrderByDataValidadeAsc();

    List<LoteMaterial> findByMaterial_IdOrderByDataValidadeAsc(
        Integer materialId);

    boolean existsByMaterial_IdAndCodigoLote(
        Integer materialId, String codigoLote);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM LoteMaterial l WHERE l.id = :id")
    Optional<LoteMaterial> buscarParaAtualizacao(
        @Param("id") Integer id);
}
