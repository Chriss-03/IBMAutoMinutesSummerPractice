package com.autominutes.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public record CreateMeetingRequest(
        @NotBlank(message = "Meeting title must not be blank")
        String title,

        @NotNull(message = "Meeting date/time is required")
        LocalDateTime meetingDateTime,

        @NotNull(message = "Meeting duration is required")
        @Min(value = 1, message = "Meeting duration must be at least 1 minute")
        Integer durationMinutes,

        String description
) {
}
