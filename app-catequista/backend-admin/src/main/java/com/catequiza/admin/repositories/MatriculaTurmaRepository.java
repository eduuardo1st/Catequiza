package com.catequiza.admin.repositories;

import com.catequiza.admin.domain.MatriculaTurma;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MatriculaTurmaRepository extends JpaRepository<MatriculaTurma, Long> {
    boolean existsByCatequizandoMatriculaAndTurmaIdAndStatusMatricula(Long matriculaCatequizando, Long turmaId, String statusMatricula);

    @Query("SELECT m FROM MatriculaTurma m JOIN FETCH m.catequizando JOIN FETCH m.turma WHERE UPPER(m.statusMatricula) = 'ATIVA'")
    List<MatriculaTurma> findAllAtivasComCatequizandoETurma();

    @Query("SELECT m FROM MatriculaTurma m JOIN FETCH m.catequizando WHERE m.turma.id = :turmaId AND UPPER(m.statusMatricula) = 'ATIVA'")
    List<MatriculaTurma> findAtivasByTurmaIdComCatequizando(@Param("turmaId") Long turmaId);
}
