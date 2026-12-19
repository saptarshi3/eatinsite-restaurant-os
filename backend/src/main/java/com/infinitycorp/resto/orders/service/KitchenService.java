package com.infinitycorp.resto.orders.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.orders.api.OrderDtos.*;
import com.infinitycorp.resto.realtime.DomainEvent;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.context.ApplicationEventPublisher;
import java.util.*;
@Service
public class KitchenService {
 private final JdbcTemplate db;private final OrderService orders;private final AuditService audit;private final ApplicationEventPublisher events;
 public KitchenService(JdbcTemplate db,OrderService orders,AuditService audit,ApplicationEventPublisher events){this.db=db;this.orders=orders;this.audit=audit;this.events=events;}
 public List<Order> queue(AuthUser u){admin(u);return orders.staff(u,null,null).stream().filter(o->!Set.of("SERVED","CANCELLED").contains(o.status())).limit(200).toList();}
 @Transactional public void item(AuthUser u,UUID id,Status next){
  admin(u);var meta=db.queryForList("SELECT i.order_id,o.session_id FROM order_item i JOIN customer_order o ON o.id=i.order_id AND o.restaurant_id=i.restaurant_id WHERE i.id=? AND i.restaurant_id=?",id,u.restaurantId());if(meta.isEmpty())throw AppException.notFound("Kitchen item");UUID sid=(UUID)meta.getFirst().get("session_id"),order=(UUID)meta.getFirst().get("order_id");
  db.queryForList("SELECT id FROM table_session WHERE id=? AND restaurant_id=? FOR UPDATE",sid,u.restaurantId());
  String old=db.queryForObject("SELECT status FROM order_item WHERE id=? AND restaurant_id=? FOR UPDATE",String.class,id,u.restaurantId());
  String expected=switch(old){case "PLACED"->"ACCEPTED";case "ACCEPTED"->"PREPARING";case "PREPARING"->"READY";case "READY"->"SERVED";default->"";};if(!expected.equals(next.name()))throw AppException.conflict("BAD_TRANSITION","Invalid kitchen transition; use cancellation endpoint with reason");
  db.update("UPDATE order_item SET status=? WHERE id=? AND restaurant_id=?",next.name(),id,u.restaurantId());
  orders.refreshStatus(u.restaurantId(),order);
  audit.log(u,"KITCHEN_ITEM_"+next,"order_item",id.toString(),Map.of());events.publishEvent(new DomainEvent.OrderChanged(u.restaurantId(),sid,order));
 }
 private void admin(AuthUser u){if(!u.isAdmin())throw AppException.forbidden("Kitchen requires owner or manager");}
}
