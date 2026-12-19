package com.infinitycorp.resto.partner;

import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.infinitycorp.resto.common.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.io.IOException;

@RestController
@RequestMapping("/api/admin/reservation-deposit-policy")
public class ReservationDepositPolicyController {
    /** Avoid silently truncating fractional amounts or accepting values outside BIGINT. */
    public static class PaiseDeserializer extends JsonDeserializer<Long> {
        @Override public Long deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            if (parser.currentToken() != JsonToken.VALUE_NUMBER_INT) {
                return (Long) context.handleUnexpectedToken(Long.class, parser);
            }
            return parser.getLongValue();
        }
    }

    @io.swagger.v3.oas.annotations.media.Schema(name="ReservationDepositPolicyUpdate")
    public record Request(@NotNull @Min(0) @JsonDeserialize(using=PaiseDeserializer.class) Long depositPaise) {}
    private final ReservationDepositPolicy policy;

    public ReservationDepositPolicyController(ReservationDepositPolicy policy) { this.policy = policy; }

    @GetMapping public ReservationDepositPolicy.Policy read(@AuthenticationPrincipal AuthUser actor) {
        return policy.read(actor);
    }

    @PutMapping public ReservationDepositPolicy.Policy update(@AuthenticationPrincipal AuthUser actor,
            @Valid @RequestBody Request request) {
        return policy.update(actor, request.depositPaise());
    }
}
