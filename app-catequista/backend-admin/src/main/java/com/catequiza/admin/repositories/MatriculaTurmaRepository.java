package com.catequiza.admin.repositories;

import com.catequiza.admin.domain.MatriculaTurma;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MatriculaTurmaRepository extends JpaRepository<MatriculaTurma, Long> {
    boolean existsByCatequizandoMatriculaAndTurmaIdAndStatusMatricula(Long matriculaCatequizando, Long turmaId, String statusMatricula);
}
