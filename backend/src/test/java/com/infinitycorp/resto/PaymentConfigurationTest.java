package com.infinitycorp.resto;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.infinitycorp.resto.billing.gateway.ConfiguredGateway;
import com.infinitycorp.resto.common.AppException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.UUID;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class PaymentConfigurationTest {
    @Test void missingGatewayCredentialsFailBeforeAnyOrderIsCreated() {
        var db = mock(JdbcTemplate.class);
        var gateway = new ConfiguredGateway(new MockEnvironment(), new ObjectMapper(), db);
        assertThatThrownBy(() -> gateway.create(UUID.randomUUID(), 1000))
                .isInstanceOfSatisfying(AppException.class, error -> {
                    assertThat(error.status().value()).isEqualTo(503);
                    assertThat(error.code()).isEqualTo("PAYMENT_UNAVAILABLE");
                });
        verifyNoInteractions(db);
    }
}
