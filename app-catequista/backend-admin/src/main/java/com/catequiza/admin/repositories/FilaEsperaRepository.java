package com.catequiza.admin.repositories;

import com.catequiza.admin.domain.FilaEspera;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FilaEsperaRepository extends JpaRepository<FilaEspera, Long> {
    boolean existsByTallyResponseId(String tallyResponseId);
    Optional<FilaEspera> findByTallyResponseId(String tallyResponseId);
    List<FilaEspera> findAllByOrderByCriadoEmAscIdAsc();
    List<FilaEspera> findAllByOrderByCriadoEmDescIdDesc();
}
