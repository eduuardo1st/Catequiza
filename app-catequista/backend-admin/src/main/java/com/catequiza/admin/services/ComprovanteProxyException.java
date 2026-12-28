package com.catequiza.admin.services;

import org.springframework.http.HttpStatus;

public class ComprovanteProxyException extends RuntimeException {

    private final HttpStatus status;

    public ComprovanteProxyException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
