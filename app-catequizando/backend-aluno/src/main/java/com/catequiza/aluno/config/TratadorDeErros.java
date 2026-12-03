package com.catequiza.aluno.config;

import jakarta.persistence.EntityNotFoundException;
import java.sql.SQLRecoverableException;
import java.sql.SQLTransientConnectionException;
import java.util.Map;
import org.hibernate.exception.JDBCConnectionException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class TratadorDeErros {

    public static final String MENSAGEM_BANCO_INDISPONIVEL =
            "O banco de dados está iniciando após um período de inatividade. Aguarde alguns segundos e tente novamente.";

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<Map<String, String>> tratarErro404(EntityNotFoundException ex) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "Registro não encontrado.";
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("erro", msg, "message", msg));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> tratarErro400(MethodArgumentNotValidException ex) {
        String msg = ex.getFieldErrors().stream()
                .map(err -> err.getDefaultMessage())
                .filter(m -> m != null && !m.isBlank())
                .findFirst()
                .orElse("Preencha todos os campos obrigatórios corretamente.");
        return ResponseEntity.badRequest()
                .body(Map.of("erro", msg, "message", msg));
    }

    @ExceptionHandler({
            TransientDataAccessException.class,
            DataAccessResourceFailureException.class,
            CannotGetJdbcConnectionException.class,
            CannotCreateTransactionException.class,
            SQLTransientConnectionException.class
    })
    public ResponseEntity<Map<String, String>> tratarErroIndisponibilidadeBanco(Exception ex) {
        return respostaBancoIndisponivel();
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> tratarErroRegraDeNegocio(RuntimeException ex) {
        if (possuiCausaTransitoriaDeConexao(ex)) {
            return respostaBancoIndisponivel();
        }
        String msg = ex.getMessage() != null ? ex.getMessage() : "Erro ao processar solicitação.";
        return ResponseEntity.badRequest()
                .body(Map.of("erro", msg, "message", msg));
    }

    public static boolean possuiCausaTransitoriaDeConexao(Throwable ex) {
        Throwable atual = ex;
        int profundidade = 0;
        while (atual != null && profundidade < 20) {
            if (atual instanceof TransientDataAccessException
                    || atual instanceof DataAccessResourceFailureException
                    || atual instanceof CannotGetJdbcConnectionException
                    || atual instanceof CannotCreateTransactionException
                    || atual instanceof SQLTransientConnectionException
                    || atual instanceof SQLRecoverableException
                    || atual instanceof JDBCConnectionException) {
                return true;
            }
            Throwable proxima = atual.getCause();
            if (proxima == atual) {
                break;
            }
            atual = proxima;
            profundidade++;
        }
        return false;
    }

    private ResponseEntity<Map<String, String>> respostaBancoIndisponivel() {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of(
                        "erro", "Banco de dados temporariamente indisponível",
                        "message", MENSAGEM_BANCO_INDISPONIVEL
                ));
    }
}
