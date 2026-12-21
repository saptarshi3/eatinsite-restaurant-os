-- Reporting only. Historical transactions remain unchanged.
CREATE VIEW crm_resolved_session_customer AS
WITH legacy AS (
  SELECT restaurant_id,session_id,account_id FROM session_loyalty_nomination
  UNION
  SELECT b.restaurant_id,b.session_id,e.account_id FROM loyalty_bill_earning e
    JOIN bill b ON b.restaurant_id=e.restaurant_id AND b.id=e.bill_id
  UNION
  SELECT b.restaurant_id,b.session_id,r.account_id FROM loyalty_bill_redemption r
    JOIN bill b ON b.restaurant_id=r.restaurant_id AND b.id=r.bill_id
), legacy_unique AS (
  SELECT restaurant_id,session_id,min(account_id::text)::uuid account_id
  FROM legacy GROUP BY restaurant_id,session_id HAVING count(DISTINCT account_id)=1
)
SELECT a.restaurant_id,a.session_id,a.customer_id,'CRM_OTP'::text source,a.version,a.attributed_at
FROM crm_session_attribution a
UNION ALL
SELECT l.restaurant_id,l.session_id,c.id,'LEGACY_LOYALTY'::text,-1::bigint,NULL::timestamptz
FROM legacy_unique l JOIN customer_profile c
  ON c.restaurant_id=l.restaurant_id AND c.loyalty_account_id=l.account_id
WHERE NOT EXISTS (SELECT 1 FROM crm_session_attribution a
  WHERE a.restaurant_id=l.restaurant_id AND a.session_id=l.session_id);

CREATE VIEW crm_visit_financials AS
SELECT a.restaurant_id,a.customer_id,a.session_id,a.source,a.version,a.attributed_at,
  s.started_at,s.status session_status,t.number table_number,
  (SELECT count(*) FROM customer_order o WHERE o.restaurant_id=s.restaurant_id AND o.session_id=s.id) orders,
  b.id bill_id,b.status bill_status,coalesce(b.total_paise,0) bill_value_paise,
  coalesce(p.gross,0) gross_captured_paise,coalesce(p.refunds,0) refunded_paise,
  coalesce(p.gross,0)-coalesce(p.refunds,0) retained_paise,
  CASE WHEN b.status IN ('OPEN','PAYMENT_REQUESTED') THEN greatest(0,b.total_paise-coalesce(p.gross,0)) ELSE 0 END outstanding_paise
FROM crm_resolved_session_customer a
JOIN table_session s ON s.restaurant_id=a.restaurant_id AND s.id=a.session_id
JOIN dining_table t ON t.restaurant_id=s.restaurant_id AND t.id=s.table_id
LEFT JOIN bill b ON b.restaurant_id=s.restaurant_id AND b.session_id=s.id
LEFT JOIN LATERAL (
  SELECT sum(p.amount_paise)::bigint gross,sum(least(p.amount_paise,coalesce(r.refunds,0)))::bigint refunds
  FROM payment p LEFT JOIN LATERAL (
    SELECT sum(r.amount_paise) refunds FROM payment_refund r
    WHERE r.restaurant_id=p.restaurant_id AND r.payment_id=p.id AND r.status='SUCCEEDED'
  ) r ON true
  WHERE p.restaurant_id=b.restaurant_id AND p.bill_id=b.id
    AND p.status IN ('SUCCEEDED','REFUNDED') AND NOT p.captured_unallocated AND b.status<>'VOID'
) p ON true;
GRANT SELECT ON crm_resolved_session_customer,crm_visit_financials TO resto_runtime;
