package com.infinitycorp.resto.tables.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.sessions.service.SessionService;
import com.infinitycorp.resto.orders.service.OrderService;
import com.infinitycorp.resto.orders.api.OrderDtos;
import com.infinitycorp.resto.billing.service.BillingService;
import com.infinitycorp.resto.billing.api.BillingDtos;
import java.util.*;
@org.springframework.stereotype.Service
public class TableSummaryService {
 @io.swagger.v3.oas.annotations.media.Schema(name="TableSummary")
 public record Summary(UUID tableId,SessionService.State session,String joinCode,List<OrderDtos.Order> orders,BillingDtos.Bill bill) {}
 private final TableService tables;private final SessionService sessions;private final OrderService orders;private final BillingService bills;private final org.springframework.jdbc.core.JdbcTemplate db;
 public TableSummaryService(TableService tables,SessionService sessions,OrderService orders,BillingService bills,org.springframework.jdbc.core.JdbcTemplate db){this.tables=tables;this.sessions=sessions;this.orders=orders;this.bills=bills;this.db=db;}
 public Summary summary(AuthUser user,UUID table){tables.access(user,table);var ids=db.query("SELECT id FROM table_session WHERE table_id=? AND restaurant_id=? AND status<>'CLOSED'",(r,n)->r.getObject(1,UUID.class),table,user.restaurantId());if(ids.isEmpty())return new Summary(table,null,null,List.of(),null);var guest=new GuestSession(ids.getFirst(),table,user.restaurantId());var billIds=db.query("SELECT id FROM bill WHERE session_id=? AND restaurant_id=?",(r,n)->r.getObject(1,UUID.class),guest.sessionId(),user.restaurantId());return new Summary(table,sessions.state(guest),sessions.code(guest),orders.staff(user,table,null),billIds.isEmpty()?null:bills.staff(user,billIds.getFirst()));}
}
