package com.seatsure.dto.response;

import com.seatsure.entity.Role;
import java.time.Instant;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String phone,
        Role role,
        Instant createdAt
) {}
