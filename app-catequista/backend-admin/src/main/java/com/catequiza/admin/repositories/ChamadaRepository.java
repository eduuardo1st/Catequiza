package com.catequiza.admin.repositories;

import com.catequiza.admin.domain.Chamada;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ChamadaRepository extends JpaRepository<Chamada, Long> {
    List<Chamada> findByAulaId(Long aulaId);

    List<Chamada> findByAulaTurmaId(Long turmaId);

    List<Chamada> findByCatequizandoMatricula(Long matricula);

    Optional<Chamada> findByAulaIdAndCatequizandoMatricula(Long aulaId, Long matricula);

    @Query("SELECT c FROM Chamada c JOIN FETCH c.catequizando JOIN FETCH c.aula")
    List<Chamada> findAllComCatequizandoEAula();

    @Query("SELECT c FROM Chamada c JOIN FETCH c.catequizando WHERE c.aula.id = :aulaId")
    List<Chamada> findByAulaIdComCatequizando(@Param("aulaId") Long aulaId);
}
