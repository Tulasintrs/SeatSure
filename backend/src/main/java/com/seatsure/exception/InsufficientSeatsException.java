package com.seatsure.exception;

import org.springframework.http.HttpStatus;

public class InsufficientSeatsException extends ApiException {
    public InsufficientSeatsException(String message) {
        super(HttpStatus.CONFLICT, "INSUFFICIENT_SEATS", message);
    }
}
