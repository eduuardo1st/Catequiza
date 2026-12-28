package com.catequiza.admin.config;

import com.catequiza.admin.services.ComprovanteProxyException;
import jakarta.persistence.EntityNotFoundException;
import java.sql.SQLRecoverableException;
import java.sql.SQLTransientConnectionException;
import java.util.List;
import java.util.Map;
import org.hibernate.exception.JDBCConnectionException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class TratadorDeErros {

    public static final String MENSAGEM_BANCO_INDISPONIVEL =
            "O banco de dados está iniciando após um período de inatividade. Aguarde alguns segundos e tente novamente.";

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<Map<String, String>> tratarErro404(EntityNotFoundException ex) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "Registro não encontrado no banco de dados.";
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("erro", "Recurso não encontrado", "message", msg));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> tratarErro400(MethodArgumentNotValidException ex) {
        List<DadosErroValidacao> erros = ex.getFieldErrors().stream()
                .map(DadosErroValidacao::new)
                .toList();
        return ResponseEntity.badRequest()
                .body(Map.of(
                        "erro", "Dados inválidos na requisição",
                        "message", "Verifique os campos obrigatórios informados.",
                        "campos", erros
                ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> tratarErroIntegridade(DataIntegrityViolationException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of(
                        "erro", "Conflito de integridade de dados",
                        "message", "Operação violou uma restrição de unicidade ou vínculo no banco de dados (ex: CPF ou registro já existente)."
                ));
    }

    @ExceptionHandler(ComprovanteProxyException.class)
    public ResponseEntity<Map<String, String>> tratarErroProxyComprovante(ComprovanteProxyException ex) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "Não foi possível visualizar o comprovante.";
        return ResponseEntity.status(ex.getStatus())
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
        String msg = ex.getMessage() != null ? ex.getMessage() : "Erro ao processar a solicitação.";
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

    public record DadosErroValidacao(String campo, String mensagem) {
        public DadosErroValidacao(FieldError erro) {
            this(erro.getField(), erro.getDefaultMessage());
        }
    }
}
