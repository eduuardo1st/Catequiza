package com.catequiza.admin.repositories;

import com.catequiza.admin.domain.Aula;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface AulaRepository extends JpaRepository<Aula, Long> {
    boolean existsByPin(String pin);

    @Query("SELECT a FROM Aula a JOIN FETCH a.turma ORDER BY a.data DESC, a.id DESC")
    List<Aula> findAllComTurmaOrdenadas();
}
