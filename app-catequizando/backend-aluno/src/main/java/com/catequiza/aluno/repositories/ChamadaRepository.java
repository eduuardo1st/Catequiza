package com.catequiza.aluno.repositories;

import com.catequiza.aluno.domain.Aula;
import com.catequiza.aluno.domain.Catequizando;
import com.catequiza.aluno.domain.Chamada;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ChamadaRepository extends JpaRepository<Chamada, Long> {

    boolean existsByAulaAndCatequizando(Aula aula, Catequizando catequizando);

    Optional<Chamada> findByAulaAndCatequizando(Aula aula, Catequizando catequizando);
}
