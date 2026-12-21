package com.infinitycorp.resto;

import com.infinitycorp.resto.common.Role;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import java.nio.file.*;
import java.time.Instant;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;

/** Opt-in acceptance harness. Owns only Testcontainers fixtures and a random HTTP port. */
class CrmBrowserAcceptanceHarness extends CrmIT {
    @Value("${local.server.port}") int port;

    @Test void serveFixture() throws Exception {
        if(!Boolean.getBoolean("crm2.browser")) return;
        var owner=fixture();
        var manager=staff(owner.restaurantId(),Role.MANAGER);
        UUID customer=UUID.randomUUID(),replacement=UUID.randomUUID(),table=UUID.randomUUID(),session=UUID.randomUUID();
        db.update("INSERT INTO customer_profile(id,restaurant_id,normalized_phone,full_name) VALUES (?,?,'+919000000101','Synthetic CRM2 Customer'),(?,?,'+919000000102','Synthetic Replacement')",
                customer,owner.restaurantId(),replacement,owner.restaurantId());
        db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,91,4,?)",table,owner.restaurantId(),table.toString());
        db.update("INSERT INTO table_session(id,restaurant_id,table_id,status,source) VALUES (?,?,?,'OCCUPIED','WAITER')",session,owner.restaurantId(),table);
        for(int batch=1;batch<=2;batch++)db.update("INSERT INTO customer_order(restaurant_id,session_id,batch_no,placed_by,idempotency_key) VALUES (?,?,?,'WAITER',?)",owner.restaurantId(),session,batch,"browser-order-"+batch);
        UUID bill=UUID.randomUUID(),payment=UUID.randomUUID();
        db.update("INSERT INTO bill(id,restaurant_id,session_id,status,total_paise,paid_at) VALUES (?,?,?,'PAID',50000,now())",bill,owner.restaurantId(),session);
        db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status,paid_at) VALUES (?,?,?,'CASH',50000,'SUCCEEDED',now())",payment,owner.restaurantId(),bill);
        db.update("INSERT INTO payment_refund(restaurant_id,payment_id,amount_paise,reason,idempotency_key,status,requested_by,settled_at) VALUES (?,?,10000,'Synthetic refund','browser-refund','SUCCEEDED',?,now())",owner.restaurantId(),payment,owner.userId());
        Path state=Path.of("../tmp/crm2-browser-state.json");
        var json=new com.fasterxml.jackson.databind.ObjectMapper();
        Files.writeString(state,json.writeValueAsString(Map.of("port",port,"ownerEmail",owner.userId()+"@example.invalid",
                "managerEmail",manager.userId()+"@example.invalid","customerId",customer,"replacementId",replacement,"sessionId",session)));
        Path done=Path.of("../tmp/crm2-browser-done");
        Instant deadline=Instant.now().plusSeconds(1800);
        while(!Files.exists(done)&&Instant.now().isBefore(deadline))Thread.sleep(1000);
        assertThat(Files.exists(done)).as("Browser acceptance completion signal").isTrue();
    }
}
