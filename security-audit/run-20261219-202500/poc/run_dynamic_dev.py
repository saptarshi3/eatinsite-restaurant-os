"""Bounded Dynamic Security Test Suite (DEV profile + targeted confirmations).
Strictly loopback-only (127.0.0.1:18081) against isolated disposable containers.
"""

# === DISPOSABLE ENVIRONMENT SAFETY GUARD (MANDATORY) ===
import os as _audit_os
import sys as _audit_sys
import urllib.parse as _audit_urlparse

def _enforce_disposable_guard(target_url: str) -> None:
    allow_flag = ("--disposable" in _audit_sys.argv) or (_audit_os.environ.get("AUDIT_ALLOW_DISPOSABLE") == "1")
    if not allow_flag:
        raise SystemExit(
            "REFUSED: Disposable environment opt-in required. "
            "Pass --disposable or set AUDIT_ALLOW_DISPOSABLE=1 only against an isolated local test instance."
        )
    _parsed = _audit_urlparse.urlparse(target_url)
    if _parsed.hostname not in ("127.0.0.1", "localhost", "::1"):
        raise SystemExit(
            f"REFUSED: Target host {_parsed.hostname!r} is not loopback (127.0.0.1 / localhost / ::1). "
            "Audit PoC scripts refuse to contact remote or non-disposable hosts."
        )
# === END SAFETY GUARD ===

_enforce_disposable_guard(_audit_os.environ.get("AUDIT_BASE_URL", "http://127.0.0.1:18081"))
if "--disposable" in _audit_sys.argv:
    _audit_sys.argv.remove("--disposable")

import concurrent.futures
import datetime
import hashlib
import hmac
import json
import os
import secrets
import subprocess
import time
import urllib.parse
import uuid
import requests

BASE_URL = os.environ.get("AUDIT_BASE_URL", "http://127.0.0.1:18081").rstrip("/")
PG_CONTAINER = os.environ.get("AUDIT_PG_CONTAINER", "audit-dyn-rerun-pg-dev")
PG_NONDEV = os.environ.get("AUDIT_PG_NONDEV_CONTAINER", "audit-dyn-rerun-pg")
PG_DB = os.environ.get("AUDIT_PG_DB", "audit_app_dev")
PG_USER = os.environ.get("AUDIT_PG_USER", "audit_migrator")
REDIS_CONTAINER = os.environ.get("AUDIT_REDIS_CONTAINER", "audit-dyn-rerun-redis")
REDIS_PW = os.environ.get("AUDIT_REDIS_PW", "[REDACTED]-disposable-redis-pw")
WEBHOOK_SECRET = os.environ.get("AUDIT_WEBHOOK_SECRET", "[REDACTED]-disposable-webhook-secret-dev")
PUBLIC_ORIGIN = "http://127.0.0.1:15173"

assert urllib.parse.urlparse(BASE_URL).hostname in ("127.0.0.1", "localhost")
OUT_DIR = os.environ.get("AUDIT_OUT_DIR", os.path.join(os.environ.get("TEMP", "/tmp"), "infinitycorp-audit-rerun"))
RESULTS = []

def rec(tid, cat, m, ep, st, exp, act, fref=None, req_s="", resp_s=""):
    RESULTS.append({
        "id": tid, "category": cat, "method": m, "endpoint": ep,
        "env_profile": "dev", "status": st, "expected": exp, "actual": act,
        "sanitized_request": req_s, "sanitized_response": (resp_s or "")[:300],
        "finding_ref": fref
    })
    print(f"[{st:10s}] {tid:22s} {m:6s} {ep} -> {act}")

def psql(sql, container=PG_CONTAINER, db=PG_DB):
    r = subprocess.run(["docker", "exec", container, "psql", "-U", PG_USER, "-d", db, "-v", "ON_ERROR_STOP=1", "-Atc", sql],
                       capture_output=True, text=True, timeout=15)
    if r.returncode != 0:
        raise RuntimeError(f"psql err: {r.stderr.strip()}")
    return r.stdout.strip()

def redis_cmd(*args):
    return subprocess.run(["docker", "exec", "-e", f"REDISCLI_AUTH={REDIS_PW}", REDIS_CONTAINER, "redis-cli", *args],
                          capture_output=True, text=True, timeout=15).stdout.strip()

def sha256_hex(s): return hashlib.sha256(s.encode()).hexdigest()

def sign_wh(raw_bytes):
    return hmac.new(WEBHOOK_SECRET.encode(), raw_bytes, hashlib.sha256).hexdigest()

def req(m, p, headers=None, json_body=None, data=None, cookies=None):
    return requests.request(m, BASE_URL + p, headers=headers or {}, json=json_body, data=data, cookies=cookies, allow_redirects=False, timeout=10)

def mk_rest(label):
    rid = str(uuid.uuid4())
    psql(f"INSERT INTO restaurant(id,name) VALUES ('{rid}','{label}');")
    return rid

def mk_user(rid, role, label):
    # Note: in dev profile require-owner-mfa=false!
    uid = str(uuid.uuid4())
    email = f"{label}-{uid[:6]}@audit.invalid"
    phone = "+919" + str(int(uid.replace("-", "")[:9], 16) % 1000000000).zfill(9)
    tok = secrets.token_urlsafe(32)
    pw = "Audit-Pass-2026!"
    psql(f"INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES ('{uid}','{rid}','{role}','{label}','{email}','{phone}','INVITED');")
    psql(f"INSERT INTO password_token(user_id,restaurant_id,token_hash,purpose,expires_at) VALUES ('{uid}','{rid}','{sha256_hex(tok)}','INVITE',now()+interval '1 hour');")
    req("POST", "/api/auth/set-password", json_body={"token": tok, "newPassword": pw})
    lr = req("POST", "/api/auth/login", json_body={"identifier": email, "password": pw})
    if lr.status_code != 200:
        raise RuntimeError(f"dev login failed {label}: {lr.status_code} {lr.text}")
    rt = lr.cookies.get("rt")
    if not rt:
        for part in lr.headers.get("Set-Cookie", "").split(";"):
            if part.strip().startswith("rt="):
                rt = part.strip()[3:]
    return {"id": uid, "email": email, "pw": pw, "role": role, "rid": rid, "token": lr.json()["accessToken"], "rt": rt}

def main():
    # Clear isolated Redis rate limits before starting dev tests
    redis_cmd("FLUSHDB")

    # 1. DEV demo seed check (dev vs non-dev)
    demo_id = "00000000-0000-0000-0000-000000000001"
    dev_demo = psql(f"SELECT count(*) FROM restaurant WHERE id='{demo_id}';")
    dev_owner_state = psql(f"SELECT status || ':' || COALESCE(password_hash IS NULL, true)::text FROM app_user WHERE restaurant_id='{demo_id}' AND role='OWNER';")
    nondev_demo = psql(f"SELECT count(*) FROM restaurant WHERE id='{demo_id}';", container=PG_NONDEV, db="audit_app_nondev")
    rec("DEV-DEMO-SEED", "K", "DB", "R__demo_seed.sql",
        "PASS" if dev_demo == "1" and nondev_demo == "0" and dev_owner_state == "INVITED:true" else "FAIL",
        "Demo seed only in dev; owner INVITED with NULL password_hash",
        f"dev={dev_demo} nondev={nondev_demo} ownerState={dev_owner_state}")

    # 2. Setup Rest A & Rest B
    rid_a = mk_rest("Dev Rest A")
    rid_b = mk_rest("Dev Rest B")
    owner_a = mk_user(rid_a, "OWNER", "ownA")
    owner_b = mk_user(rid_b, "OWNER", "ownB")
    ah = lambda u: {"Authorization": f"Bearer {u['token']}"}

    # 3. Swagger/OpenAPI in dev profile (still behind auth? check!)
    r_api_anon = req("GET", "/v3/api-docs")
    r_api_auth = req("GET", "/v3/api-docs", headers=ah(owner_a))
    r_sw_anon = req("GET", "/swagger-ui/index.html")
    rec("DEV-SWAGGER", "H", "GET", "/v3/api-docs & /swagger-ui/index.html",
        "PARTIAL" if r_api_anon.status_code == 200 else "PASS",
        "OpenAPI gated or dev-only",
        f"apiDocsAnon={r_api_anon.status_code} apiDocsAuth={r_api_auth.status_code} swaggerAnon={r_sw_anon.status_code}")

    # 4. Refresh rotation & replay (proper Set-Cookie parsing across multiple cookies)
    t_ref = mk_user(rid_a, "WAITER", "tRefDev")
    r1 = req("POST", "/api/auth/refresh", headers={"Origin": PUBLIC_ORIGIN}, cookies={"rt": t_ref["rt"]})
    new_rt = r1.cookies.get("rt")
    r_rep = req("POST", "/api/auth/refresh", headers={"Origin": PUBLIC_ORIGIN}, cookies={"rt": t_ref["rt"]})
    r_new = req("POST", "/api/auth/refresh", headers={"Origin": PUBLIC_ORIGIN}, cookies={"rt": new_rt}) if new_rt else None
    rec("AUTH-REF-REPLAY-DEV", "A", "POST", "/api/auth/refresh",
        "PASS" if r1.status_code == 200 and r_rep.status_code == 401 and r_new and r_new.status_code == 401 else "FAIL",
        "rot=200 replay=401 newAfterReplay=401",
        f"rot={r1.status_code} replay={r_rep.status_code} newAfterReplay={r_new.status_code if r_new else None}")

    # Create tables & menu
    t1 = req("POST", "/api/admin/tables", headers=ah(owner_a), json_body={"number": 1, "capacity": 4, "section": "M"}).json()["id"]
    t2 = req("POST", "/api/admin/tables", headers=ah(owner_a), json_body={"number": 2, "capacity": 4, "section": "M"}).json()["id"]
    t3 = req("POST", "/api/admin/tables", headers=ah(owner_a), json_body={"number": 3, "capacity": 4, "section": "M"}).json()["id"]
    t4 = req("POST", "/api/admin/tables", headers=ah(owner_a), json_body={"number": 4, "capacity": 4, "section": "M"}).json()["id"]
    t1_qr = psql(f"SELECT qr_token FROM dining_table WHERE id='{t1}';")
    t2_qr = psql(f"SELECT qr_token FROM dining_table WHERE id='{t2}';")
    t3_qr = psql(f"SELECT qr_token FROM dining_table WHERE id='{t3}';")
    t4_qr = psql(f"SELECT qr_token FROM dining_table WHERE id='{t4}';")
    cat = req("POST", "/api/admin/menu-categories", headers=ah(owner_a), json_body={"name": "Mains", "sortOrder": 0, "active": True}).json()["id"]
    item = req("POST", "/api/admin/menu-items", headers=ah(owner_a), json_body={
        "categoryId": cat, "name": "DevDish", "description": "d", "pricePaise": 10000, "taxRateBp": 500,
        "vegType": "VEG", "spiceLevel": 0, "mainNutrient": "NONE", "allergens": "", "prepMinutes": 5, "sortOrder": 0
    }).json()["id"]

    # 5. BIZ-001: Table free bypasses PENDING online payment check!
    gt1 = req("GET", f"/api/public/t/{t1_qr}").json()["guestToken"]
    sid1 = psql(f"SELECT id FROM table_session WHERE table_id='{t1}' AND status<>'CLOSED';")
    req("POST", "/api/session/orders", headers={"X-Session-Token": gt1, "Idempotency-Key": str(uuid.uuid4())},
        json_body={"items": [{"menuItemId": item, "qty": 1, "expectedUnitPricePaise": 10000}]})
    b1 = req("POST", "/api/session/bill/request", headers={"X-Session-Token": gt1}).json()
    pstart1 = req("POST", "/api/session/payments/start", headers={"X-Session-Token": gt1}, json_body={"amountPaise": 10500})
    pid1 = pstart1.json()["paymentId"]
    rfree = req("POST", f"/api/tables/{t1}/free", headers=ah(owner_a), json_body={"writeOffReason": "audit-biz-001"})
    rsim1 = req("POST", f"/api/session/payments/{pid1}/simulate", headers={"X-Session-Token": gt1}, json_body={"captured": True})
    p1_db = psql(f"SELECT status || ':' || captured_unallocated::text FROM payment WHERE id='{pid1}';")
    b1_db = psql(f"SELECT status FROM bill WHERE id='{b1['id']}';")
    # Also simulate via signed webhook if simulate rejected on closed session!
    gwo1 = pstart1.json()["gatewayOrderId"]
    if rsim1.status_code != 200:
        wh1 = json.dumps({"event": "payment.captured", "payload": {"payment": {"entity": {"id": "pay_biz001_1", "order_id": gwo1, "amount": 10500, "currency": "INR", "status": "captured"}}}}).encode()
        rw1 = req("POST", "/api/webhooks/payment", data=wh1, headers={"Content-Type": "application/json", "X-Razorpay-Signature": sign_wh(wh1)})
        p1_db = psql(f"SELECT status || ':' || captured_unallocated::text FROM payment WHERE id='{pid1}';")
        wh_info = f"wh={rw1.status_code}"
    else:
        wh_info = f"sim={rsim1.status_code}"
    rec("BIZ-001-FREE-PENDING", "D", "POST", "/api/tables/{id}/free",
        "FAIL" if rfree.status_code == 200 and b1_db == "WRITTEN_OFF" else "PASS",
        "409 PAYMENTS_EXIST when online payment is PENDING",
        f"start={pstart1.status_code} free={rfree.status_code} bill={b1_db} {wh_info} pay={p1_db}",
        "BIZ-001", "", f"free={rfree.text}")

    # 6. BIZ-012: Second HMAC-signed capture overwrites gateway_payment_id on unallocated payment!
    wh2_a = json.dumps({"event": "payment.captured", "payload": {"payment": {"entity": {"id": "pay_biz012_first", "order_id": gwo1, "amount": 10500, "currency": "INR", "status": "captured"}}}}).encode()
    wh2_b = json.dumps({"event": "payment.captured", "payload": {"payment": {"entity": {"id": "pay_biz012_second", "order_id": gwo1, "amount": 10500, "currency": "INR", "status": "captured"}}}}).encode()
    rw2a = req("POST", "/api/webhooks/payment", data=wh2_a, headers={"Content-Type": "application/json", "X-Razorpay-Signature": sign_wh(wh2_a)})
    rw2b = req("POST", "/api/webhooks/payment", data=wh2_b, headers={"Content-Type": "application/json", "X-Razorpay-Signature": sign_wh(wh2_b)})
    gw_pid_after = psql(f"SELECT COALESCE(gateway_payment_id,'NULL') FROM payment WHERE id='{pid1}';")
    rec("BIZ-012-OVERWRITE", "D", "POST", "/api/webhooks/payment",
        "FAIL" if gw_pid_after == "pay_biz012_second" else "PASS",
        "First gateway_payment_id preserved on second capture",
        f"wh1={rw2a.status_code} wh2={rw2b.status_code} gateway_payment_id={gw_pid_after}",
        "BIZ-012")

    # 7. BIZ-020: Dev payment simulate flips dev_gateway_order.state after SUCCEEDED + CONC-REFUND!
    gt2 = req("GET", f"/api/public/t/{t2_qr}").json()["guestToken"]
    req("POST", "/api/session/orders", headers={"X-Session-Token": gt2, "Idempotency-Key": str(uuid.uuid4())},
        json_body={"items": [{"menuItemId": item, "qty": 1, "expectedUnitPricePaise": 10000}]})
    req("POST", "/api/session/bill/request", headers={"X-Session-Token": gt2})
    ps2 = req("POST", "/api/session/payments/start", headers={"X-Session-Token": gt2}, json_body={"amountPaise": 10500}).json()
    pid2 = ps2["paymentId"]; gwo2 = ps2["gatewayOrderId"]
    rs_ok = req("POST", f"/api/session/payments/{pid2}/simulate", headers={"X-Session-Token": gt2}, json_body={"captured": True})
    rs_flip = req("POST", f"/api/session/payments/{pid2}/simulate", headers={"X-Session-Token": gt2}, json_body={"captured": False})
    dev_state = psql(f"SELECT state FROM dev_gateway_order WHERE order_id='{gwo2}';")
    pay2_state = psql(f"SELECT status FROM payment WHERE id='{pid2}';")
    rec("BIZ-020-SIM-FLIP", "D", "POST", "/api/session/payments/{id}/simulate",
        "FAIL" if dev_state == "FAILED" and pay2_state == "SUCCEEDED" else "PASS",
        "Simulate rejects flip after capture",
        f"sim1={rs_ok.status_code} sim2={rs_flip.status_code} dev_state={dev_state} payment_status={pay2_state}",
        "BIZ-020")

    # Concurrent 5 refunds on pid2 (amount 10500)
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
        futs = [ex.submit(req, "POST", f"/api/admin/payments/{pid2}/refund",
                          headers={**ah(owner_a), "Idempotency-Key": str(uuid.uuid4())},
                          json_body={"amountPaise": 10500, "reason": "conc-refund"})
                for _ in range(5)]
        rf_res = [f.result() for f in futs]
    ok_rf = sum(1 for r in rf_res if r.status_code in (200, 201))
    rf_cnt = psql(f"SELECT count(*) FROM payment_refund WHERE payment_id='{pid2}';")
    rec("CONC-REFUND", "O", "POST", "/api/admin/payments/{id}/refund",
        "PASS" if ok_rf == 1 and rf_cnt == "1" else "FAIL",
        "Exactly 1 refund created, 4 fail (409)",
        f"ok={ok_rf} dbCount={rf_cnt} statuses={[r.status_code for r in rf_res]}")

    # 8. BIZ-003 Action B: Pre-CAPTCHA phone OTP quota burn!
    inv = req("POST", "/api/admin/invite-code/rotate", headers=ah(owner_a)).json()
    inv_code = inv.get("inviteCode") or inv.get("code")
    bad_caps = [req("POST", "/api/staff/otp/send", json_body={"phone": "+919999900001", "inviteCode": inv_code, "captcha": "bad-captcha"}).status_code for _ in range(4)]
    good_cap = req("POST", "/api/staff/otp/send", json_body={"phone": "+919999900001", "inviteCode": inv_code, "captcha": "development-only"})
    rec("BIZ-003-PRECAP", "I", "POST", "/api/staff/otp/send",
        "FAIL" if good_cap.status_code == 429 else "PASS",
        "Valid captcha succeeds (202) after failed captchas",
        f"4bad={bad_caps} validAfter={good_cap.status_code}",
        "BIZ-003", "", good_cap.text)

    # 9. BIZ-005 exact 409 body inspection & IDOR-16 with Idempotency-Key & IDOR-10 body!
    pka1 = req("POST", "/api/admin/partner-keys", headers=ah(owner_a), json_body={"label": "A1", "scopes": ["AVAILABILITY_READ", "HOLD_CREATE"]}).json()["secret"]
    pka2 = req("POST", "/api/admin/partner-keys", headers=ah(owner_a), json_body={"label": "A2", "scopes": ["AVAILABILITY_READ", "HOLD_CREATE"]}).json()["secret"]
    start_at = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=5)).strftime("%Y-%m-%dT18:00:00Z")
    rh = req("POST", "/api/partner/reservations", headers={"X-Partner-Key": pka1},
             json_body={"guestName": "G", "guestPhone": "+919876543210", "partySize": 2, "startAt": start_at, "durationMinutes": 90, "tableId": t3})
    rid_res = rh.json().get("id") or rh.json().get("reservationId")
    rcx = req("POST", f"/api/partner/reservations/{rid_res}/cancel", headers={"X-Partner-Key": pka2}, json_body={"reason": "cross-partner"})
    rec("BIZ-005-EXACT", "D", "POST", "/api/partner/reservations/{id}/cancel",
        "FAIL" if rcx.status_code in (200, 204) else "PASS",
        "403/404 cross-partner rejected",
        f"hold={rh.status_code} cancel={rcx.status_code}",
        "BIZ-005", "", rcx.text)

    # IDOR-10 & IDOR-16 with Idempotency-Key
    loy_b = req("POST", "/api/admin/loyalty/accounts", headers=ah(owner_b), json_body={"phone": "+919000000055"}).json()["id"]
    r_idor16 = req("POST", f"/api/admin/loyalty/accounts/{loy_b}/adjustments",
                   headers={**ah(owner_a), "Idempotency-Key": str(uuid.uuid4())},
                   json_body={"pointsDelta": 100, "reason": "idor"})
    rec("IDOR-16-WITH-IDEM", "B", "POST", "/api/admin/loyalty/accounts/{id}/adjustments",
        "PASS" if r_idor16.status_code in (403, 404) else "FAIL",
        "404 cross-tenant loyalty adjustment",
        f"HTTP {r_idor16.status_code}", None, "", r_idor16.text)

    gt3 = req("GET", f"/api/public/t/{t3_qr}").json()["guestToken"]
    req("POST", "/api/session/orders", headers={"X-Session-Token": gt3, "Idempotency-Key": str(uuid.uuid4())},
        json_body={"items": [{"menuItemId": item, "qty": 1, "expectedUnitPricePaise": 10000}]})
    bill_a3 = psql(f"SELECT id FROM bill WHERE restaurant_id='{rid_a}' ORDER BY created_at DESC LIMIT 1;")
    r_idor10 = req("GET", f"/api/admin/bills/{bill_a3}/revisions", headers=ah(owner_b))
    rec("IDOR-10-BODY", "B", "GET", "/api/admin/bills/{id}/revisions",
        "PARTIAL" if r_idor10.status_code == 200 and r_idor10.json() == [] else ("PASS" if r_idor10.status_code in (403, 404) else "FAIL"),
        "404 preferred; empty [] returns no cross-tenant data",
        f"HTTP {r_idor10.status_code} body={r_idor10.text[:80]}", "AUTH-012", "", r_idor10.text)

    # 10. BIZ-010: Huge expiryDays -> settlement 500!
    req("PUT", "/api/admin/loyalty/policy", headers=ah(owner_a), json_body={
        "enabled": True, "earnSpendPaise": 10000, "earnPoints": 10,
        "redeemPoints": 10, "redeemValuePaise": 1000, "expiryMode": "DAYS", "expiryDays": 200000000
    })
    loy_a = req("POST", "/api/admin/loyalty/accounts", headers=ah(owner_a), json_body={"phone": "+919000000044"}).json()["id"]
    sid3 = psql(f"SELECT id FROM table_session WHERE table_id='{t3}' AND status<>'CLOSED';")
    # Insert nomination directly via synthetic dev setup (mimicking verified OTP link on guest session)
    psql(f"INSERT INTO session_loyalty_nomination(restaurant_id,session_id,device_id,account_id) VALUES ('{rid_a}','{sid3}','{uuid.uuid4()}','{loy_a}');")
    b3 = req("POST", "/api/session/bill/request", headers={"X-Session-Token": gt3}).json()
    rsettle = req("POST", f"/api/bills/{b3['id']}/payments", headers={**ah(owner_a), "Idempotency-Key": str(uuid.uuid4())},
                  json_body={"method": "CASH", "amountPaise": b3["duePaise"], "reference": "biz010"})
    rec("BIZ-010-SETTLE-500", "D", "POST", "/api/bills/{id}/payments",
        "FAIL" if rsettle.status_code >= 500 else "PASS",
        "Settlement succeeds (expiryDays validated on PUT)",
        f"HTTP {rsettle.status_code}", "BIZ-010", "", rsettle.text)

    # 11. AUTH-002: Heartbeat refreshes last_activity_at on BROWSING session
    gt4 = req("GET", f"/api/public/t/{t4_qr}").json()["guestToken"]
    sid4 = psql(f"SELECT id FROM table_session WHERE table_id='{t4}' AND status<>'CLOSED';")
    psql(f"UPDATE table_session SET last_activity_at=now()-interval '9 minutes' WHERE id='{sid4}';")
    rhb = req("POST", "/api/session/heartbeat", headers={"X-Session-Token": gt4})
    age_s = psql(f"SELECT EXTRACT(EPOCH FROM (now()-last_activity_at))::int FROM table_session WHERE id='{sid4}';")
    rec("AUTH-002-HEARTBEAT", "C", "POST", "/api/session/heartbeat",
        "FAIL" if rhb.status_code in (200, 204) and int(age_s) < 10 else "PASS",
        "Idle expiry should not be indefinitely reset without cap",
        f"HTTP {rhb.status_code} newIdleAgeSeconds={age_s}", "AUTH-002")

    # 12. DB immutability fixup checks with exact column names
    for q, label in [
        ("UPDATE loyalty_transaction SET kind='EARN' WHERE false", "DB-IMM-LOY-TX-UPD"),
        ("UPDATE gateway_capture SET payment_id=NULL WHERE false", "DB-IMM-GWCAP-UPD"),
    ]:
        r = subprocess.run(["docker", "exec", PG_NONDEV, "psql", "-U", PG_USER, "-d", "audit_app_nondev",
                            "-v", "ON_ERROR_STOP=1", "-c", f"BEGIN; SET LOCAL ROLE resto_runtime; {q}; ROLLBACK;"],
                           capture_output=True, text=True, timeout=10)
        denied = "permission denied" in r.stderr.lower()
        rec(label, "K", "SQL", label, "PASS" if r.returncode != 0 and denied else "FAIL",
            "42501 permission denied", r.stderr.strip().splitlines()[0] if r.stderr else "ALLOWED")

    out = os.path.join(OUT_DIR, "dev-results.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump(RESULTS, f, indent=2)
    cnt = {}
    for x in RESULTS:
        cnt[x["status"]] = cnt.get(x["status"], 0) + 1
    print(f"=== DEV SUITE DONE: {len(RESULTS)} tests | {cnt} | saved {out} ===")

if __name__ == "__main__":
    main()
