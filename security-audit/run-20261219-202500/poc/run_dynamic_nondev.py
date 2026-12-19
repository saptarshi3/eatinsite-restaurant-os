"""Bounded Dynamic Security Test Suite (NON-DEV profile) for isolated audit env.
Safety guard: refuses to run unless target host is loopback (127.0.0.1 / localhost).
All credentials/data are synthetic audit-only values. No external hosts contacted.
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

_enforce_disposable_guard(_audit_os.environ.get("AUDIT_BASE_URL", "http://127.0.0.1:18080"))
if "--disposable" in _audit_sys.argv:
    _audit_sys.argv.remove("--disposable")

import base64
import concurrent.futures
import datetime
import hashlib
import hmac
import json
import os
import secrets
import socket
import struct
import subprocess
import sys
import time
import urllib.parse
import uuid
import requests

BASE_URL = os.environ.get("AUDIT_BASE_URL", "http://127.0.0.1:18080").rstrip("/")
PG_CONTAINER = os.environ.get("AUDIT_PG_CONTAINER", "audit-dyn-20261219-pg")
PG_DB = os.environ.get("AUDIT_PG_DB", "audit_app_nondev")
PG_USER = os.environ.get("AUDIT_PG_USER", "audit_migrator")
REDIS_CONTAINER = os.environ.get("AUDIT_REDIS_CONTAINER", "audit-dyn-20261219-redis")
REDIS_PW = os.environ.get("AUDIT_REDIS_PW", "[REDACTED]-disposable-redis-pw")
WEBHOOK_SECRET = os.environ.get("AUDIT_WEBHOOK_SECRET", "[REDACTED]-disposable-webhook-secret")
PUBLIC_ORIGIN = "http://127.0.0.1:15173"
PROFILE = "non-dev"

parsed = urllib.parse.urlparse(BASE_URL)
if parsed.hostname not in ("127.0.0.1", "localhost"):
    raise SystemExit(f"REFUSED: target {BASE_URL} is not loopback disposable environment")

OUT_DIR = os.environ.get("AUDIT_OUT_DIR", os.path.join(os.environ.get("TEMP", "/tmp"), "infinitycorp-audit-rerun"))
RESULTS = []

def record(tid, cat, method, endpoint, status, expected, actual, req_summary="", resp_summary="", finding_ref=None):
    RESULTS.append({
        "id": tid,
        "category": cat,
        "endpoint": endpoint,
        "method": method,
        "env_profile": PROFILE,
        "status": status,
        "expected": expected,
        "actual": actual,
        "sanitized_request": req_summary,
        "sanitized_response": resp_summary,
        "finding_ref": finding_ref,
    })
    print(f"[{status:10s}] {tid:12s} {method:6s} {endpoint} -> {actual}")

def psql(sql):
    r = subprocess.run(
        ["docker", "exec", PG_CONTAINER, "psql", "-U", PG_USER, "-d", PG_DB, "-v", "ON_ERROR_STOP=1", "-Atc", sql],
        capture_output=True, text=True, timeout=15
    )
    if r.returncode != 0:
        raise RuntimeError(f"psql failed: {r.stderr.strip()} | SQL={sql[:120]}")
    return r.stdout.strip()

def redis_cmd(*args):
    r = subprocess.run(
        ["docker", "exec", "-e", f"REDISCLI_AUTH={REDIS_PW}", REDIS_CONTAINER, "redis-cli", *args],
        capture_output=True, text=True, timeout=15
    )
    return r.stdout.strip()

def sha256_hex(s):
    return hashlib.sha256(s.encode("utf-8")).hexdigest()

def req(method, path, headers=None, json_body=None, data=None, files=None, cookies=None, allow_redirects=False, timeout=10):
    url = BASE_URL + path
    h = dict(headers or {})
    return requests.request(method, url, headers=h, json=json_body, data=data, files=files, cookies=cookies, allow_redirects=allow_redirects, timeout=timeout)

def safe_body(r, limit=300):
    try:
        ct = r.headers.get("Content-Type", "")
        if "pdf" in ct or "png" in ct or "octet-stream" in ct:
            return f"<{ct}, {len(r.content)} bytes>"
        return r.text[:limit].replace("\n", " ")
    except Exception:
        return "<unreadable>"

def redact_headers(h):
    out = {}
    for k, v in (h or {}).items():
        if k.lower() in ("authorization", "x-session-token", "x-partner-key", "cookie"):
            out[k] = "[REDACTED]"
        else:
            out[k] = v
    return out

def create_staff_and_login(rid, role, label):
    uid = str(uuid.uuid4())
    email = f"{label}-{uid[:8]}@audit.invalid"
    phone = "+919" + str(int(uid.replace("-", "")[:9], 16) % 1000000000).zfill(9)
    raw_tok = secrets.token_urlsafe(32)
    pw = "Audit-Pass-2026!"
    psql(f"INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES ('{uid}','{rid}','{role}','{label}','{email}','{phone}','INVITED');")
    psql(f"INSERT INTO password_token(user_id,restaurant_id,token_hash,purpose,expires_at) VALUES ('{uid}','{rid}','{sha256_hex(raw_tok)}','INVITE',now()+interval '1 hour');")
    r = req("POST", "/api/auth/set-password", json_body={"token": raw_tok, "newPassword": pw})
    assert r.status_code in (200, 204), f"set-password failed {r.status_code}: {r.text}"
    # Disable MFA requirement for this synthetic user? No, non-dev requires OWNER MFA — enroll TOTP directly!
    otp = None
    if role == "OWNER":
        # Generate a fake 20-byte seed and encrypt using MFA_ENCRYPTION_KEY (32 zero bytes)
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
        pass
    return {"id": uid, "email": email, "phone": phone, "password": pw, "role": role, "rid": rid}

def totp_code(seed_bytes, step=None):
    if step is None:
        step = int(time.time()) // 30
    msg = struct.pack(">Q", step)
    dig = hmac.new(seed_bytes, msg, hashlib.sha1).digest()
    off = dig[-1] & 0x0F
    code = (struct.unpack(">I", dig[off:off+4])[0] & 0x7FFFFFFF) % 1000000
    return f"{code:06d}"

def encrypt_mfa_seed_zero_key(seed_bytes):
    # Check if cryptography is installed; if not, compute AES-256-GCM? Use fallback check.
    try:
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM
        nonce = secrets.token_bytes(12)
        ct = AESGCM(bytes(32)).encrypt(nonce, seed_bytes, None)
        return base64.b64encode(nonce + ct).decode()
    except ImportError:
        return None

def seed_staff_login_with_opt_mfa(rid, role, label):
    uid = str(uuid.uuid4())
    email = f"{label}-{uid[:8]}@audit.invalid"
    phone = "+919" + str(int(uid.replace("-", "")[:9], 16) % 1000000000).zfill(9)
    raw_tok = secrets.token_urlsafe(32)
    pw = "Audit-Pass-2026!"
    psql(f"INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES ('{uid}','{rid}','{role}','{label}','{email}','{phone}','INVITED');")
    psql(f"INSERT INTO password_token(user_id,restaurant_id,token_hash,purpose,expires_at) VALUES ('{uid}','{rid}','{sha256_hex(raw_tok)}','INVITE',now()+interval '1 hour');")
    r = req("POST", "/api/auth/set-password", json_body={"token": raw_tok, "newPassword": pw})
    assert r.status_code in (200, 204), f"set-password failed {r.status_code}: {r.text}"
    seed = None
    if role == "OWNER":
        seed = secrets.token_bytes(20)
        enc = encrypt_mfa_seed_zero_key(seed)
        if enc:
            psql(f"UPDATE app_user SET mfa_secret='{enc}' WHERE id='{uid}';")
        else:
            # Fallback: test MFA enforcement failure separately; here use MANAGER if cryptography unavailable
            return {"id": uid, "email": email, "phone": phone, "password": pw, "role": role, "rid": rid, "token": None, "rt": None, "mfa_seed": None}
    body = {"identifier": email, "password": pw}
    if seed:
        body["otp"] = totp_code(seed)
    lr = req("POST", "/api/auth/login", json_body=body)
    assert lr.status_code == 200, f"login failed for {role}: {lr.status_code} {lr.text}"
    data = lr.json()
    return {
        "id": uid, "email": email, "phone": phone, "password": pw, "role": role, "rid": rid,
        "token": data["accessToken"], "rt": lr.cookies.get("rt"), "mfa_seed": seed
    }

def ws_raw_exchange(origin, connect_headers, frames_after_connect, timeout=4.0):
    """Minimal RFC6455 + STOMP 1.2 client using stdlib socket."""
    s = socket.create_connection(("127.0.0.1", parsed.port or 80), timeout=timeout)
    try:
        key = base64.b64encode(secrets.token_bytes(16)).decode()
        lines = [
            f"GET /ws HTTP/1.1",
            f"Host: 127.0.0.1:{parsed.port or 80}",
            f"Upgrade: websocket",
            f"Connection: Upgrade",
            f"Sec-WebSocket-Key: {key}",
            f"Sec-WebSocket-Version: 13",
        ]
        if origin is not None:
            lines.append(f"Origin: {origin}")
        req_bytes = ("\r\n".join(lines) + "\r\n\r\n").encode("utf-8")
        s.sendall(req_bytes)
        resp = b""
        while b"\r\n\r\n" not in resp:
            chunk = s.recv(4096)
            if not chunk:
                break
            resp += chunk
        head = resp.split(b"\r\n\r\n", 1)[0].decode("utf-8", "replace")
        first_line = head.splitlines()[0] if head else ""
        if "101" not in first_line:
            return {"http": first_line, "frames": []}

        def send_text(msg):
            payload = msg.encode("utf-8")
            mask = secrets.token_bytes(4)
            header = bytearray([0x81])
            n = len(payload)
            if n < 126:
                header.append(0x80 | n)
            elif n < 65536:
                header.append(0x80 | 126)
                header.extend(struct.pack("!H", n))
            else:
                header.append(0x80 | 127)
                header.extend(struct.pack("!Q", n))
            masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
            s.sendall(bytes(header) + mask + masked)

        def recv_frames(wait_s=1.2):
            s.settimeout(wait_s)
            out = []
            buf = resp.split(b"\r\n\r\n", 1)[1] if b"\r\n\r\n" in resp else b""
            deadline = time.time() + wait_s
            while time.time() < deadline:
                if len(buf) >= 2:
                    b0, b1 = buf[0], buf[1]
                    opcode = b0 & 0x0F
                    plen = b1 & 0x7F
                    idx = 2
                    if plen == 126:
                        if len(buf) < 4:
                            pass
                        else:
                            plen = struct.unpack("!H", buf[2:4])[0]; idx = 4
                    elif plen == 127:
                        if len(buf) < 10:
                            pass
                        else:
                            plen = struct.unpack("!Q", buf[2:10])[0]; idx = 10
                    if len(buf) >= idx + plen:
                        data = buf[idx:idx+plen]
                        buf = buf[idx+plen:]
                        if opcode == 1:
                            out.append(data.decode("utf-8", "replace"))
                        elif opcode == 8:
                            out.append("<WS_CLOSE>")
                            return out
                        continue
                try:
                    chunk = s.recv(4096)
                    if not chunk:
                        out.append("<TCP_EOF>")
                        break
                    buf += chunk
                except socket.timeout:
                    break
            return out

        stomp_connect = "CONNECT\naccept-version:1.2\nhost:localhost\n"
        for k, v in (connect_headers or {}).items():
            stomp_connect += f"{k}:{v}\n"
        stomp_connect += "\n\x00"
        send_text(stomp_connect)
        frames = recv_frames(0.8)
        for f in frames_after_connect:
            send_text(f)
        if frames_after_connect:
            frames.extend(recv_frames(0.9))
        return {"http": first_line, "frames": frames}
    finally:
        s.close()

def main():
    print(f"=== DYNAMIC NON-DEV SUITE: {BASE_URL} ===")
    # Check if cryptography is available for OWNER MFA; verify login works
    has_crypto = False
    try:
        import cryptography  # noqa
        has_crypto = True
    except ImportError:
        pass
    print(f"has_cryptography={has_crypto}")

    # 1. Seed Restaurant A and Restaurant B
    rid_a = str(uuid.uuid4())
    rid_b = str(uuid.uuid4())
    psql(f"INSERT INTO restaurant(id,name,prices_include_tax) VALUES ('{rid_a}','Audit Rest A',false), ('{rid_b}','Audit Rest B',false);")

    # Test OWNER login without MFA in non-dev first!
    o_a_no_mfa = str(uuid.uuid4())
    o_a_email = f"owner-nomfa-{o_a_no_mfa[:8]}@audit.invalid"
    o_a_tok = secrets.token_urlsafe(32)
    psql(f"INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES ('{o_a_no_mfa}','{rid_a}','OWNER','Owner NoMfa','{o_a_email}','+919111100001','INVITED');")
    psql(f"INSERT INTO password_token(user_id,restaurant_id,token_hash,purpose,expires_at) VALUES ('{o_a_no_mfa}','{rid_a}','{sha256_hex(o_a_tok)}','INVITE',now()+interval '1 hour');")
    req("POST", "/api/auth/set-password", json_body={"token": o_a_tok, "newPassword": "Audit-Pass-2026!"})
    r_mfa = req("POST", "/api/auth/login", json_body={"identifier": o_a_email, "password": "Audit-Pass-2026!"})
    record("AUTH-MFA-01", "A", "POST", "/api/auth/login",
           "PASS" if r_mfa.status_code in (401, 403) else "FAIL",
           "OWNER without enrolled MFA rejected in non-dev",
           f"HTTP {r_mfa.status_code}",
           "OWNER login without otp/mfa_secret", safe_body(r_mfa), "AUTH-014")

    # Actually let's use MANAGER as primary admin if cryptography isn't available for AES-GCM,
    # and ALSO enroll real OWNER with encrypted seed if cryptography IS available.
    if has_crypto:
        # Remove o_a_no_mfa so uq_one_owner allows real owner
        psql(f"DELETE FROM password_token WHERE user_id='{o_a_no_mfa}'; DELETE FROM app_user WHERE id='{o_a_no_mfa}';")
        owner_a = seed_staff_login_with_opt_mfa(rid_a, "OWNER", "ownerA")
        owner_b = seed_staff_login_with_opt_mfa(rid_b, "OWNER", "ownerB")
        admin_a = owner_a
        admin_b = owner_b
    else:
        mgr_a = seed_staff_login_with_opt_mfa(rid_a, "MANAGER", "mgrA")
        mgr_b = seed_staff_login_with_opt_mfa(rid_b, "MANAGER", "mgrB")
        admin_a = mgr_a
        admin_b = mgr_b
        owner_a = mgr_a
        owner_b = mgr_b

    waiter_a1 = seed_staff_login_with_opt_mfa(rid_a, "WAITER", "waiterA1")
    waiter_a2 = seed_staff_login_with_opt_mfa(rid_a, "WAITER", "waiterA2")
    cashier_a = seed_staff_login_with_opt_mfa(rid_a, "CASHIER", "cashierA")
    waiter_b = seed_staff_login_with_opt_mfa(rid_b, "WAITER", "waiterB")

    def auth_h(u):
        return {"Authorization": f"Bearer {u['token']}"}

    # --- SECTION 1: Transport, Headers, Actuator, OpenAPI, Path Normalization ---
    r_health = req("GET", "/actuator/health")
    hdrs = {k.lower(): v for k, v in r_health.headers.items()}
    missing_sec = [h for h in ("content-security-policy", "referrer-policy", "strict-transport-security", "permissions-policy") if h not in hdrs]
    present_sec = {h: hdrs.get(h) for h in ("x-content-type-options", "x-frame-options", "cache-control", "pragma", "content-security-policy", "referrer-policy", "strict-transport-security")}
    record("HDR-01", "H", "GET", "/actuator/health",
           "PARTIAL" if missing_sec else "PASS",
           "Security headers present; health exposes no details",
           f"HTTP {r_health.status_code}; missing={missing_sec}",
           "GET /actuator/health", f"body={safe_body(r_health)} headers={present_sec}", "INF-003")

    for act_ep in ("/actuator/env", "/actuator/beans", "/actuator/mappings", "/actuator/heapdump", "/actuator/metrics"):
        ra = req("GET", act_ep, headers=auth_h(admin_a))
        record(f"ACT-{act_ep.split('/')[-1].upper()}", "H", "GET", act_ep,
               "PASS" if ra.status_code in (401, 403, 404) else "FAIL",
               "Not exposed (401/403/404)", f"HTTP {ra.status_code}",
               f"GET {act_ep} as admin", safe_body(ra))

    for doc_ep in ("/v3/api-docs", "/swagger-ui/index.html"):
        rd = req("GET", doc_ep, headers=auth_h(admin_a))
        record(f"DOC-{doc_ep.replace('/','_').strip('_')[:12]}", "H", "GET", doc_ep,
               "PASS" if rd.status_code in (403, 404) else "FAIL",
               "Disabled in non-dev (403/404)", f"HTTP {rd.status_code}",
               f"GET {doc_ep} as admin", safe_body(rd))

    # CORS check with evil origin
    rcors = req("OPTIONS", "/api/auth/me", headers={"Origin": "https://evil.invalid", "Access-Control-Request-Method": "GET"})
    acao = rcors.headers.get("Access-Control-Allow-Origin")
    record("CORS-01", "H", "OPTIONS", "/api/auth/me",
           "PASS" if acao != "https://evil.invalid" and acao != "*" else "FAIL",
           "Evil origin not reflected or wildcarded", f"HTTP {rcors.status_code} ACAO={acao}",
           "Origin: https://evil.invalid", f"headers={dict(rcors.headers)}")

    # HTTP TRACE method
    rtrace = req("TRACE", "/api/auth/me")
    record("HTTP-TRACE-01", "H", "TRACE", "/api/auth/me",
           "PASS" if rtrace.status_code in (400, 403, 405, 501) else "FAIL",
           "TRACE rejected", f"HTTP {rtrace.status_code}", "TRACE /api/auth/me", safe_body(rtrace))

    # Path normalization probes on /api/auth/refresh
    for idx, pth in enumerate(["/api/auth//refresh", "/api/auth/./refresh", "/api/auth/refresh;x=1", "/api/auth/refresh/", "/API/AUTH/refresh"]):
        rp = req("POST", pth, headers={"Origin": "https://evil.invalid"})
        record(f"PATH-NORM-0{idx+1}", "H", "POST", pth,
               "PASS" if rp.status_code in (400, 403, 404, 405) else "FAIL",
               "Blocked/Origin-denied (400/403/404/405)", f"HTTP {rp.status_code}",
               f"POST {pth} Origin=https://evil.invalid", safe_body(rp), "AUTH-013")

    # --- SECTION 2: JWT, Origin/CSRF, Refresh Replay, Logout (AUTH-003) ---
    # alg=none JWT
    b64u = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()
    none_hdr = b64u(b'{"alg":"none","typ":"JWT"}')
    none_pay = b64u(json.dumps({"sub": admin_a["id"], "rid": rid_a, "role": "OWNER", "tv": 0, "typ": "reg", "exp": int(time.time()) + 3600}).encode())
    none_jwt = f"{none_hdr}.{none_pay}."
    rn = req("GET", "/api/auth/me", headers={"Authorization": f"Bearer {none_jwt}"})
    record("JWT-ALG-NONE", "A", "GET", "/api/auth/me",
           "PASS" if rn.status_code == 401 else "FAIL", "401 Unauthorized", f"HTTP {rn.status_code}",
           "Bearer <alg=none>", safe_body(rn))

    # Tampered payload claim with valid signature part
    parts = admin_a["token"].split(".")
    pl = json.loads(base64.urlsafe_b64decode(parts[1] + "=="))
    pl["rid"] = rid_b
    tampered = f"{parts[0]}.{b64u(json.dumps(pl).encode())}.{parts[2]}"
    rtamp = req("GET", "/api/auth/me", headers={"Authorization": f"Bearer {tampered}"})
    record("JWT-TAMPER", "A", "GET", "/api/auth/me",
           "PASS" if rtamp.status_code == 401 else "FAIL", "401 Unauthorized", f"HTTP {rtamp.status_code}",
           "Tampered rid claim JWT", safe_body(rtamp))

    # Origin checks on refresh & logout
    for idx, org in enumerate([None, "null", f"{PUBLIC_ORIGIN}.evil.example", "https://127.0.0.1:15173"]):
        hdr = {"Origin": org} if org is not None else {}
        ro = req("POST", "/api/auth/refresh", headers=hdr)
        record(f"CSRF-ORIG-0{idx+1}", "A", "POST", "/api/auth/refresh",
               "PASS" if ro.status_code == 403 else "FAIL", "403 ORIGIN_DENIED", f"HTTP {ro.status_code}",
               f"Origin={org!r}", safe_body(ro))

    # Refresh rotation & replay on a throwaway session
    throw = seed_staff_login_with_opt_mfa(rid_a, "WAITER", "throwLogout")
    # Note: app enforces Origin == PUBLIC_ORIGIN (defaults to http://localhost:5173 if app.public-origin not bound)
    ref_origin = PUBLIC_ORIGIN
    rref1 = req("POST", "/api/auth/refresh", headers={"Origin": ref_origin}, cookies={"rt": throw["rt"]})
    if rref1.status_code == 403:
        # Check default localhost:5173 fallback if env property didn't override
        ref_origin = "http://localhost:5173"
        rref1 = req("POST", "/api/auth/refresh", headers={"Origin": ref_origin}, cookies={"rt": throw["rt"]})
    new_rt = rref1.cookies.get("rt")
    rref_replay = req("POST", "/api/auth/refresh", headers={"Origin": ref_origin}, cookies={"rt": throw["rt"]})
    rref_new_after_replay = req("POST", "/api/auth/refresh", headers={"Origin": ref_origin}, cookies={"rt": new_rt}) if new_rt else None
    record("AUTH-REF-REPLAY", "A", "POST", "/api/auth/refresh",
           "PASS" if rref1.status_code == 200 and rref_replay.status_code in (401, 403) and (rref_new_after_replay and rref_new_after_replay.status_code == 401) else "PARTIAL",
           "Rotate ok (200), replay rejected (401), family revoked (401)",
           f"rot={rref1.status_code} replay={rref_replay.status_code} newAfterReplay={rref_new_after_replay.status_code if rref_new_after_replay else None} originUsed={ref_origin}",
           "refresh rotation + replay", safe_body(rref_replay))

    # AUTH-003: Single-device logout leaves access JWT valid!
    throw2 = seed_staff_login_with_opt_mfa(rid_a, "WAITER", "throwSingleOut")
    rlo = req("POST", "/api/auth/logout?all=false", headers={"Authorization": f"Bearer {throw2['token']}", "Origin": ref_origin}, cookies={"rt": throw2["rt"]})
    rme_after = req("GET", "/api/auth/me", headers={"Authorization": f"Bearer {throw2['token']}"})
    record("AUTH-003-LOGOUT", "A", "POST", "/api/auth/logout?all=false",
           "FAIL" if rme_after.status_code == 200 else "PASS",
           "Access JWT revoked immediately (401)",
           f"logout={rlo.status_code}, /me after logout={rme_after.status_code}",
           "logout?all=false then GET /api/auth/me with old access JWT", safe_body(rme_after), "AUTH-003")

    # Logout all=true check
    throw3 = seed_staff_login_with_opt_mfa(rid_a, "WAITER", "throwAllOut")
    rlo_all = req("POST", "/api/auth/logout?all=true", headers={"Authorization": f"Bearer {throw3['token']}", "Origin": ref_origin}, cookies={"rt": throw3["rt"]})
    rme_all = req("GET", "/api/auth/me", headers={"Authorization": f"Bearer {throw3['token']}"})
    record("AUTH-LOGOUT-ALL", "A", "POST", "/api/auth/logout?all=true",
           "PASS" if rlo_all.status_code in (200, 204) and rme_all.status_code == 401 else "FAIL",
           "Access JWT revoked immediately (401)",
           f"logout={rlo_all.status_code}, /me after logout={rme_all.status_code}",
           "logout?all=true then GET /api/auth/me", safe_body(rme_all))

    # --- SECTION 3: Setup Synthetic Entities for Tenant A and B ---
    t_a1 = req("POST", "/api/admin/tables", headers=auth_h(admin_a), json_body={"number": 1, "capacity": 4, "section": "Main"}).json()
    t_a2 = req("POST", "/api/admin/tables", headers=auth_h(admin_a), json_body={"number": 2, "capacity": 4, "section": "Main"}).json()
    t_b1 = req("POST", "/api/admin/tables", headers=auth_h(admin_b), json_body={"number": 1, "capacity": 4, "section": "Main"}).json()
    ta1_id = t_a1["id"] if isinstance(t_a1, dict) else t_a1
    ta2_id = t_a2["id"] if isinstance(t_a2, dict) else t_a2
    tb1_id = t_b1["id"] if isinstance(t_b1, dict) else t_b1
    ta1_qr = psql(f"SELECT qr_token FROM dining_table WHERE id='{ta1_id}';")
    ta2_qr = psql(f"SELECT qr_token FROM dining_table WHERE id='{ta2_id}';")
    tb1_qr = psql(f"SELECT qr_token FROM dining_table WHERE id='{tb1_id}';")

    # Assign waiter_a1 to table A1
    req("PUT", f"/api/admin/tables/{ta1_id}/waiter", headers=auth_h(admin_a), json_body={"waiterId": waiter_a1["id"]})

    # Menu categories & items
    cat_a = req("POST", "/api/admin/menu-categories", headers=auth_h(admin_a), json_body={"name": "Mains", "sortOrder": 0, "active": True}).json()
    cat_b = req("POST", "/api/admin/menu-categories", headers=auth_h(admin_b), json_body={"name": "MainsB", "sortOrder": 0, "active": True}).json()
    cat_a_id = cat_a["id"] if isinstance(cat_a, dict) else cat_a
    cat_b_id = cat_b["id"] if isinstance(cat_b, dict) else cat_b
    item_a1 = req("POST", "/api/admin/menu-items", headers=auth_h(admin_a), json_body={
        "categoryId": cat_a_id, "name": "Audit Curry", "description": "desc",
        "pricePaise": 10000, "taxRateBp": 500, "vegType": "VEG", "spiceLevel": 1,
        "mainNutrient": "PROTEIN", "allergens": "", "prepMinutes": 10, "sortOrder": 0
    }).json()
    item_a_csv = req("POST", "/api/admin/menu-items", headers=auth_h(admin_a), json_body={
        "categoryId": cat_a_id, "name": "=1+1\nline2", "description": "csv probe",
        "pricePaise": 5000, "taxRateBp": 500, "vegType": "VEG", "spiceLevel": 0,
        "mainNutrient": "NONE", "allergens": "", "prepMinutes": 5, "sortOrder": 1
    }).json()
    item_a_emoji = req("POST", "/api/admin/menu-items", headers=auth_h(admin_a), json_body={
        "categoryId": cat_a_id, "name": "Test Pizza \U0001f355", "description": "emoji probe",
        "pricePaise": 5000, "taxRateBp": 500, "vegType": "VEG", "spiceLevel": 0,
        "mainNutrient": "NONE", "allergens": "", "prepMinutes": 5, "sortOrder": 2
    }).json()
    item_b1 = req("POST", "/api/admin/menu-items", headers=auth_h(admin_b), json_body={
        "categoryId": cat_b_id, "name": "B Dish", "description": "desc",
        "pricePaise": 10000, "taxRateBp": 500, "vegType": "VEG", "spiceLevel": 0,
        "mainNutrient": "NONE", "allergens": "", "prepMinutes": 10, "sortOrder": 0
    }).json()
    ia1_id = item_a1["id"] if isinstance(item_a1, dict) else item_a1
    iacsv_id = item_a_csv["id"] if isinstance(item_a_csv, dict) else item_a_csv
    iaemo_id = item_a_emoji["id"] if isinstance(item_a_emoji, dict) else item_a_emoji
    ib1_id = item_b1["id"] if isinstance(item_b1, dict) else item_b1

    # --- SECTION 4: AUTH-001 Guest Session Pre-Hijacking (BROWSING -> OCCUPIED) ---
    rscan1 = req("GET", f"/api/public/t/{ta1_qr}")
    gt1 = rscan1.json()["guestToken"]
    sid1 = rscan1.json()["session"]["id"]
    rjcode = req("GET", "/api/session/join-code", headers={"X-Session-Token": gt1})
    old_jcode = rjcode.text
    rseat = req("POST", f"/api/tables/{ta1_id}/seat", headers=auth_h(admin_a), json_body={"partySize": 2, "holdOnly": False})
    # Staff places assisted order for seated diners
    ro_assist = req("POST", f"/api/tables/{ta1_id}/orders",
                    headers={**auth_h(admin_a), "Idempotency-Key": str(uuid.uuid4())},
                    json_body={"items": [{"menuItemId": ia1_id, "qty": 1, "notes": "seated-private", "expectedUnitPricePaise": 10000}]})
    rreplay_sess = req("GET", "/api/session", headers={"X-Session-Token": gt1})
    rreplay_ord = req("GET", "/api/session/orders", headers={"X-Session-Token": gt1})
    rreplay_bill = req("GET", "/api/session/bill", headers={"X-Session-Token": gt1})
    new_jcode_db = psql(f"SELECT join_code FROM table_session WHERE id='{sid1}';")
    record("AUTH-001-PREHIJACK", "C", "GET", "/api/session/orders",
           "FAIL" if rreplay_ord.status_code == 200 and "seated-private" in rreplay_ord.text else "PASS",
           "Pre-seating guestToken invalidated (401) after staff seat()",
           f"seat={rseat.status_code} oldJcode={old_jcode[:20]} dbJcode={new_jcode_db} replaySess={rreplay_sess.status_code} replayOrd={rreplay_ord.status_code} replayBill={rreplay_bill.status_code} leakedOrder={'seated-private' in rreplay_ord.text}",
           "Scan BROWSING -> GET join-code -> staff seat() -> replay old guestToken",
           safe_body(rreplay_ord), "AUTH-001")

    # Also test WebSocket subscription with pre-seating token gt1 & unauthorized topics!
    ws_unauth = ws_raw_exchange(ref_origin, {}, [])
    record("WS-UNAUTH", "G", "WS", "/ws",
           "PASS" if not any(f.startswith("CONNECTED") for f in ws_unauth["frames"]) else "FAIL",
           "Unauthenticated STOMP CONNECT rejected",
           f"http={ws_unauth['http']} frames={ws_unauth['frames'][:2]}",
           "CONNECT without auth headers", str(ws_unauth["frames"][:2]))

    ws_evil_orig = ws_raw_exchange("https://evil.invalid", {"Authorization": f"Bearer {admin_a['token']}"}, [])
    record("WS-CSWSH-ORIGIN", "G", "WS", "/ws",
           "PASS" if "403" in ws_evil_orig["http"] or not ws_evil_orig["http"].startswith("HTTP/1.1 101") else "FAIL",
           "Foreign Origin rejected on handshake (403)",
           f"http={ws_evil_orig['http']}", "Origin: https://evil.invalid", ws_evil_orig["http"])

    ws_guest_staff = ws_raw_exchange(
        ref_origin, {"X-Session-Token": gt1},
        [f"SUBSCRIBE\nid:s1\ndestination:/topic/restaurant.{rid_a}.tables\n\n\x00",
         f"SUBSCRIBE\nid:s2\ndestination:/topic/restaurant.{rid_a}.admin\n\n\x00",
         f"SEND\ndestination:/topic/session.{sid1}\n\npwn\x00"]
    )
    record("WS-GUEST-STAFF-SUB", "G", "WS", "/ws",
           "PASS" if any("ERROR" in f or "<WS_CLOSE>" in f or "<TCP_EOF>" in f for f in ws_guest_staff["frames"]) else "FAIL",
           "Guest blocked from staff topics and SEND",
           f"http={ws_guest_staff['http']} frames={[f[:60] for f in ws_guest_staff['frames'][:4]]}",
           "Guest SUBSCRIBE restaurant.*.tables/.admin + SEND", str([f[:80] for f in ws_guest_staff["frames"][:4]]))

    ws_waiter_cross = ws_raw_exchange(
        ref_origin, {"Authorization": f"Bearer {waiter_a1['token']}"},
        [f"SUBSCRIBE\nid:s1\ndestination:/topic/restaurant.{rid_b}.tables\n\n\x00"]
    )
    record("WS-CROSS-TENANT-SUB", "G", "WS", "/ws",
           "PASS" if any("ERROR" in f or "<WS_CLOSE>" in f or "<TCP_EOF>" in f for f in ws_waiter_cross["frames"]) else "FAIL",
           "Cross-tenant topic subscription rejected",
           f"http={ws_waiter_cross['http']} frames={[f[:60] for f in ws_waiter_cross['frames'][:3]]}",
           "Waiter A SUBSCRIBE restaurant B tables", str([f[:80] for f in ws_waiter_cross["frames"][:3]]))

    # --- SECTION 5: Guest Session Concurrent Scan, QR Rotation, Join-Code Lockout ---
    # Concurrent 8 scans on table A2 (FREE)
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        futs = [ex.submit(req, "GET", f"/api/public/t/{ta2_qr}") for _ in range(8)]
        scan_res = [f.result() for f in futs]
    open_cnt_a2 = psql(f"SELECT count(*) FROM table_session WHERE table_id='{ta2_id}' AND status<>'CLOSED';")
    record("SESS-CONC-SCAN", "C", "GET", "/api/public/t/{qr}",
           "PASS" if open_cnt_a2 == "1" else "FAIL",
           "Exactly 1 open session created", f"openSessions={open_cnt_a2} statuses={[r.status_code for r in scan_res]}",
           "8 concurrent scans on FREE table A2", f"open_cnt={open_cnt_a2}")

    # QR Rotation check (AUTH-009)
    gt_a2 = scan_res[0].json()["guestToken"]
    rrot = req("POST", f"/api/admin/tables/{ta2_id}/rotate-qr", headers=auth_h(admin_a))
    rold_qr = req("GET", f"/api/public/t/{ta2_qr}")
    rgt_after_rot = req("GET", "/api/session", headers={"X-Session-Token": gt_a2})
    ta2_qr_new = psql(f"SELECT qr_token FROM dining_table WHERE id='{ta2_id}';")
    record("AUTH-009-QR-ROT", "C", "POST", f"/api/admin/tables/{ta2_id}/rotate-qr",
           "PARTIAL" if rold_qr.status_code == 404 and rgt_after_rot.status_code == 200 else ("PASS" if rold_qr.status_code == 404 else "FAIL"),
           "Old QR returns 404; ideally old guestTokens considered",
           f"rot={rrot.status_code} oldQr={rold_qr.status_code} existingGuestToken={rgt_after_rot.status_code}",
           "Rotate QR then retry old QR & old guestToken", f"oldQr={rold_qr.status_code} gt={rgt_after_rot.status_code}", "AUTH-009")

    # Join-code lockout DoS (AUTH-004 / BIZ-014)
    jcode_statuses = []
    for i in range(5):
        rj = req("POST", f"/api/public/t/{ta1_qr}/join", json_body={"code": "AAAAAA"}, headers={"X-Forwarded-For": f"198.51.100.{i+1}"})
        jcode_statuses.append(rj.status_code)
    rj_real = req("POST", f"/api/public/t/{ta1_qr}/join", json_body={"code": new_jcode_db}, headers={"X-Forwarded-For": "198.51.100.99"})
    record("AUTH-004-JOIN-DOS", "C", "POST", "/api/public/t/{qr}/join",
           "FAIL" if rj_real.status_code == 429 else "PASS",
           "Valid join code from different IP succeeds",
           f"5bad={jcode_statuses} validAfter={rj_real.status_code}",
           "5 bad join codes + 1 valid code with spoofed XFF", safe_body(rj_real), "AUTH-004")

    # --- SECTION 6: Money, Order Tampering, Idempotency (BIZ-009), Discount (BIZ-011), Cancel after SERVED (BIZ-021), CSV (BIZ-006), PDF Emoji (BIZ-013) ---
    # Price & tax tampering
    rtamp_price = req("POST", "/api/session/orders/quote", headers={"X-Session-Token": gt1},
                      json_body={"items": [{"menuItemId": ia1_id, "qty": 1, "expectedUnitPricePaise": 1}]})
    rtamp_tax = req("POST", "/api/session/orders/quote", headers={"X-Session-Token": gt1},
                    json_body={"items": [{"menuItemId": ia1_id, "qty": 1, "expectedUnitPricePaise": 10000, "expectedTaxRateBp": 0}]})
    rneg_qty = req("POST", "/api/session/orders/quote", headers={"X-Session-Token": gt1},
                   json_body={"items": [{"menuItemId": ia1_id, "qty": -1, "expectedUnitPricePaise": 10000}]})
    rzero_qty = req("POST", "/api/session/orders/quote", headers={"X-Session-Token": gt1},
                    json_body={"items": [{"menuItemId": ia1_id, "qty": 0, "expectedUnitPricePaise": 10000}]})
    rforeign_item = req("POST", "/api/session/orders/quote", headers={"X-Session-Token": gt1},
                        json_body={"items": [{"menuItemId": ib1_id, "qty": 1, "expectedUnitPricePaise": 10000}]})
    record("ORD-TAMPER-01", "D", "POST", "/api/session/orders/quote",
           "PASS" if all(r.status_code in (400, 404, 409) for r in (rtamp_price, rtamp_tax, rneg_qty, rzero_qty, rforeign_item)) else "FAIL",
           "All rejected (400/404/409)",
           f"price={rtamp_price.status_code} tax={rtamp_tax.status_code} neg={rneg_qty.status_code} zero={rzero_qty.status_code} foreign={rforeign_item.status_code}",
           "Tampered price/tax, -1/0 qty, Restaurant B item", "")

    # BIZ-009: Idempotency-Key payload mismatch
    idem_k = "audit-idem-" + str(uuid.uuid4())[:12]
    ridem1 = req("POST", "/api/session/orders", headers={"X-Session-Token": gt1, "Idempotency-Key": idem_k},
                 json_body={"items": [{"menuItemId": ia1_id, "qty": 1, "expectedUnitPricePaise": 10000}]})
    ridem2 = req("POST", "/api/session/orders", headers={"X-Session-Token": gt1, "Idempotency-Key": idem_k},
                 json_body={"items": [{"menuItemId": iacsv_id, "qty": 2, "expectedUnitPricePaise": 5000}]})
    same_id = (ridem1.status_code in (200, 201) and ridem2.status_code in (200, 201) and ridem1.json().get("id") == ridem2.json().get("id"))
    record("BIZ-009-IDEM", "D", "POST", "/api/session/orders",
           "FAIL" if same_id else "PASS",
           "409 IDEMPOTENCY_CONFLICT on different payload with same key",
           f"req1={ridem1.status_code} req2={ridem2.status_code} returnedSameOrder={same_id}",
           "Same Idempotency-Key with 1x ia1 then 2x iacsv", safe_body(ridem2), "BIZ-009")

    # Concurrent duplicate orders (5 parallel with same Idempotency-Key)
    idem_conc = "audit-conc-" + str(uuid.uuid4())[:12]
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
        futs = [ex.submit(req, "POST", "/api/session/orders",
                          headers={"X-Session-Token": gt1, "Idempotency-Key": idem_conc},
                          json_body={"items": [{"menuItemId": iacsv_id, "qty": 1, "expectedUnitPricePaise": 5000},
                                               {"menuItemId": iaemo_id, "qty": 1, "expectedUnitPricePaise": 5000}]})
                for _ in range(5)]
        ord_res = [f.result() for f in futs]
    dup_cnt = psql(f"SELECT count(*) FROM customer_order WHERE idempotency_key='{idem_conc}';")
    record("CONC-ORD-01", "O", "POST", "/api/session/orders",
           "PASS" if dup_cnt == "1" else "FAIL",
           "Exactly 1 order created for 5 concurrent retries",
           f"dbCount={dup_cnt} statuses={[r.status_code for r in ord_res]}",
           "5 concurrent POST /api/session/orders same Idempotency-Key", "")

    # BIZ-002: Unbounded Redis cache key creation via ?locale=
    locale_before = redis_cmd("KEYS", f"menu-localized:{rid_a}:*")
    for i in range(1, 21):
        req("GET", f"/api/session/menu?locale=zz-a{i:03d}", headers={"X-Session-Token": gt1})
    locale_after = redis_cmd("KEYS", f"menu-localized:{rid_a}:*")
    keys_list = [k for k in locale_after.splitlines() if k.strip()]
    sample_ttl = redis_cmd("TTL", keys_list[0]) if keys_list else "none"
    record("BIZ-002-LOCALE", "I", "GET", "/api/session/menu?locale=zz-a0XX",
           "FAIL" if len(keys_list) >= 15 else "PASS",
           "At most enabled locales + default cached (<=2 keys)",
           f"redisKeysCreated={len(keys_list)} sampleTTL={sample_ttl}s",
           "20 requests with distinct invalid BCP-47 locales", f"keys={keys_list[:3]}...", "BIZ-002")

    # BIZ-021: Order cancel after SERVED
    ord_id = ridem1.json()["id"]
    req("PATCH", f"/api/orders/{ord_id}/status", headers=auth_h(admin_a), json_body={"status": "ACCEPTED"})
    req("PATCH", f"/api/orders/{ord_id}/status", headers=auth_h(admin_a), json_body={"status": "PREPARING"})
    req("PATCH", f"/api/orders/{ord_id}/status", headers=auth_h(admin_a), json_body={"status": "READY"})
    req("PATCH", f"/api/orders/{ord_id}/status", headers=auth_h(admin_a), json_body={"status": "SERVED"})
    rcanc1 = req("PATCH", f"/api/orders/{ord_id}/status", headers=auth_h(admin_a), json_body={"status": "CANCELLED", "reason": "after served"})
    rcanc2 = req("PATCH", f"/api/orders/{ord_id}/status", headers=auth_h(admin_a), json_body={"status": "CANCELLED", "reason": "repeat"})
    record("BIZ-021-CANCEL", "D", "PATCH", f"/api/orders/{ord_id}/status",
           "FAIL" if rcanc1.status_code == 200 else "PASS",
           "SERVED -> CANCELLED blocked (409)",
           f"cancel1={rcanc1.status_code} cancel2={rcanc2.status_code}",
           "Admin cancel after SERVED, then repeat", f"c1={safe_body(rcanc1)} c2={safe_body(rcanc2)}", "BIZ-021")

    # Bill lookup for A1 + BIZ-011 excessive discount test on a separate order on A2
    bill_a1_id = psql(f"SELECT id FROM bill WHERE session_id='{sid1}';")
    rpay_sim_nondev = req("POST", f"/api/session/payments/{uuid.uuid4()}/simulate", headers={"X-Session-Token": gt1}, json_body={"captured": True})
    record("PAY-SIM-NONDEV", "D", "POST", "/api/session/payments/{id}/simulate",
           "PASS" if rpay_sim_nondev.status_code in (403, 404, 503) else "FAIL",
           "Disabled in non-dev (403/404/503)",
           f"HTTP {rpay_sim_nondev.status_code}", "simulate in non-dev profile", safe_body(rpay_sim_nondev))

    # Webhook signature tests (non-dev)
    rwh_nosig = req("POST", "/api/webhooks/payment", data=b'{"event":"payment.captured"}', headers={"Content-Type": "application/json"})
    rwh_badsig = req("POST", "/api/webhooks/payment", data=b'{"event":"payment.captured"}', headers={"Content-Type": "application/json", "X-Razorpay-Signature": "0"*64})
    record("WH-SIG-NONDEV", "D", "POST", "/api/webhooks/payment",
           "PASS" if rwh_nosig.status_code in (400, 401, 403, 503) and rwh_badsig.status_code in (400, 401, 403, 503) else "FAIL",
           "Missing/invalid signature rejected",
           f"nosig={rwh_nosig.status_code} badsig={rwh_badsig.status_code}",
           "Unsigned and forged-sig webhook POST", f"nosig={safe_body(rwh_nosig)} badsig={safe_body(rwh_badsig)}")

    # BIZ-011: Excessive discountPaise on bill A1? Wait — let's use A2 so we keep A1 for CSV + PDF emoji!
    r_ord_a2 = req("POST", "/api/session/orders", headers={"X-Session-Token": gt_a2, "Idempotency-Key": str(uuid.uuid4())},
                   json_body={"items": [{"menuItemId": ia1_id, "qty": 1, "expectedUnitPricePaise": 10000}]})
    sid_a2 = psql(f"SELECT id FROM table_session WHERE table_id='{ta2_id}' AND status<>'CLOSED';")
    bill_a2_id = psql(f"SELECT id FROM bill WHERE session_id='{sid_a2}';")
    rdisc = req("POST", f"/api/bills/{bill_a2_id}/request", headers=auth_h(admin_a), json_body={"discountPaise": 999999999})
    b2_status_db = psql(f"SELECT status || ':' || total_paise FROM bill WHERE id='{bill_a2_id}';")
    record("BIZ-011-DISCOUNT", "D", "POST", f"/api/bills/{bill_a2_id}/request",
           "FAIL" if rdisc.status_code == 200 and b2_status_db.startswith("PAID:") else "PASS",
           "Reject discount > bill amount (400/409)",
           f"HTTP {rdisc.status_code} db={b2_status_db}",
           "discountPaise=999999999 on 10500 paise bill", safe_body(rdisc), "BIZ-011")

    # Request bill A1 & run 5 concurrent full CASH payments to verify no overpayment
    req("POST", f"/api/bills/{bill_a1_id}/request", headers=auth_h(admin_a), json_body={"discountPaise": 0})
    due_a1 = req("GET", f"/api/bills/{bill_a1_id}", headers=auth_h(admin_a)).json()["duePaise"]
    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as ex:
        futs = [ex.submit(req, "POST", f"/api/bills/{bill_a1_id}/payments",
                          headers={**auth_h(admin_a), "Idempotency-Key": str(uuid.uuid4())},
                          json_body={"method": "CASH", "amountPaise": due_a1, "reference": f"conc-{i}"})
                for i in range(5)]
        pay_res = [f.result() for f in futs]
    ok_pays = sum(1 for r in pay_res if r.status_code in (200, 201))
    record("CONC-PAY-01", "O", "POST", f"/api/bills/{bill_a1_id}/payments",
           "PASS" if ok_pays == 1 else "FAIL",
           "Exactly 1 payment succeeds, 4 fail (409)",
           f"ok={ok_pays} statuses={[r.status_code for r in pay_res]}",
           f"5 concurrent full CASH payments ({due_a1} paise)", "")

    # BIZ-006: CSV formula injection newline bypass
    rcsv = req("GET", "/api/admin/reports/items?from=2026-01-01&to=2026-12-31", headers={**auth_h(admin_a), "Accept": "text/csv"})
    csv_vuln = ("=1+1" in rcsv.text and "'=1+1" not in rcsv.text)
    has_eq = "=1+1" in rcsv.text
    has_esc = "'=1+1" in rcsv.text
    record("BIZ-006-CSV", "E", "GET", "/api/admin/reports/items",
           "FAIL" if csv_vuln else ("PASS" if has_esc else "PARTIAL"),
           "Cell prefixed with single quote ('=1+1)",
           f"HTTP {rcsv.status_code} unescapedEq={has_eq} escaped={has_esc}",
           "Accept: text/csv on report with item '=1+1\\nline2'", safe_body(rcsv), "BIZ-006")

    # BIZ-013: PDF receipt emoji crash
    bill_a1_paid = req("GET", f"/api/bills/{bill_a1_id}", headers=auth_h(admin_a)).json()
    receipt_tok = bill_a1_paid["receiptUrl"].rsplit("/", 1)[-1]
    rpdf = req("GET", f"/api/public/receipts/{receipt_tok}/pdf")
    record("BIZ-013-PDF-EMOJI", "E", "GET", "/api/public/receipts/{token}/pdf",
           "FAIL" if rpdf.status_code >= 500 else "PASS",
           "200 OK valid PDF (emoji sanitized)",
           f"HTTP {rpdf.status_code}",
           "Fetch PDF receipt containing U+1F355 pizza emoji", safe_body(rpdf), "BIZ-013")

    # BIZ-010: Huge LoyaltyPolicy.expiryDays
    rloy_pol = req("PUT", "/api/admin/loyalty/policy", headers=auth_h(admin_a), json_body={
        "enabled": True, "earnSpendPaise": 10000, "earnPoints": 10,
        "redeemPoints": 10, "redeemValuePaise": 1000, "expiryMode": "DAYS", "expiryDays": 200000000
    })
    record("BIZ-010-LOY-EXP", "D", "PUT", "/api/admin/loyalty/policy",
           "FAIL" if rloy_pol.status_code == 200 else "PASS",
           "Reject absurd expiryDays (400)",
           f"HTTP {rloy_pol.status_code}",
           "expiryMode=DAYS, expiryDays=200000000", safe_body(rloy_pol), "BIZ-010")

    # --- SECTION 7: Partner Keys & Cross-Partner Reservation Mutation (BIZ-005) ---
    pk_a1 = req("POST", "/api/admin/partner-keys", headers=auth_h(admin_a), json_body={"label": "PKA1", "scopes": ["AVAILABILITY", "HOLD_CREATE"]}).json()["key"]
    pk_a2 = req("POST", "/api/admin/partner-keys", headers=auth_h(admin_a), json_body={"label": "PKA2", "scopes": ["AVAILABILITY", "HOLD_CREATE"]}).json()["key"]
    pk_b1 = req("POST", "/api/admin/partner-keys", headers=auth_h(admin_b), json_body={"label": "PKB1", "scopes": ["AVAILABILITY", "HOLD_CREATE"]}).json()["key"]
    start_at = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=2)).strftime("%Y-%m-%dT18:00:00Z")
    rhold = req("POST", "/api/partner/reservations", headers={"X-Partner-Key": pk_a1},
                json_body={"guestName": "Audit Guest", "guestPhone": "+919876543210", "partySize": 2, "startAt": start_at, "durationMinutes": 90, "tableId": ta1_id})
    res_id = rhold.json().get("reservationId") or rhold.json().get("id")
    # Cross-partner cancel (SAME restaurant, DIFFERENT partner key!)
    rcanc_pk = req("POST", f"/api/partner/reservations/{res_id}/cancel", headers={"X-Partner-Key": pk_a2}, json_body={"reason": "cross-partner"})
    record("BIZ-005-XPARTNER", "D", "POST", f"/api/partner/reservations/{res_id}/cancel",
           "FAIL" if rcanc_pk.status_code in (200, 204) else "PASS",
           "403/404 when Partner Key B cancels Partner Key A booking in same restaurant",
           f"hold={rhold.status_code} crossPartnerCancel={rcanc_pk.status_code}",
           "PK_A2 cancels PK_A1 reservation", safe_body(rcanc_pk), "BIZ-005")

    # Cross-tenant partner reservation access
    rcanc_xt = req("POST", f"/api/partner/reservations/{res_id}/cancel", headers={"X-Partner-Key": pk_b1}, json_body={"reason": "cross-tenant"})
    record("PARTNER-XTENANT", "B", "POST", "/api/partner/reservations/{id}/cancel",
           "PASS" if rcanc_xt.status_code in (403, 404) else "FAIL",
           "404/403 cross-tenant partner key", f"HTTP {rcanc_xt.status_code}",
           "PK_B1 attempts cancel of Rest A reservation", safe_body(rcanc_xt))

    # --- SECTION 8: Cross-Tenant IDOR Matrix (Restaurant A -> Restaurant B UUIDs) ---
    # Seed a Restaurant B table summary, order, bill, loyalty account, partner key ID, staff ID
    tb_scan = req("GET", f"/api/public/t/{tb1_qr}").json()["guestToken"]
    req("POST", "/api/session/orders", headers={"X-Session-Token": tb_scan, "Idempotency-Key": str(uuid.uuid4())},
        json_body={"items": [{"menuItemId": ib1_id, "qty": 1, "expectedUnitPricePaise": 10000}]})
    ord_b_id = psql(f"SELECT id FROM customer_order WHERE restaurant_id='{rid_b}' LIMIT 1;")
    bill_b_id = psql(f"SELECT id FROM bill WHERE restaurant_id='{rid_b}' LIMIT 1;")
    pk_b_id = psql(f"SELECT id FROM partner_key WHERE restaurant_id='{rid_b}' LIMIT 1;")
    # Create a loyalty account for Restaurant B
    loy_b_resp = req("POST", "/api/admin/loyalty/accounts", headers=auth_h(admin_b), json_body={"phone": "+919000000088"})
    loy_b_id = loy_b_resp.json().get("id") if loy_b_resp.status_code in (200, 201) else str(uuid.uuid4())
    # Create a service request for Restaurant B
    sr_b_id = req("POST", "/api/session/service-requests", headers={"X-Session-Token": tb_scan}, json_body={"type": "CALL_WAITER", "message": "B help"}).json().get("id")

    idor_checks = [
        ("PUT", f"/api/admin/tables/{tb1_id}", {"number": 9, "capacity": 4, "section": "X"}),
        ("GET", f"/api/admin/tables/{tb1_id}/qr.png", None),
        ("POST", f"/api/admin/tables/{tb1_id}/rotate-qr", None),
        ("GET", f"/api/tables/{tb1_id}/summary", None),
        ("POST", f"/api/tables/{tb1_id}/free", {"writeOffReason": "idor"}),
        ("PATCH", f"/api/orders/{ord_b_id}/status", {"status": "CANCELLED", "reason": "idor"}),
        ("GET", f"/api/bills/{bill_b_id}", None),
        ("GET", f"/api/bills/{bill_b_id}/payments", None),
        ("POST", f"/api/bills/{bill_b_id}/write-off", {"reason": "idor"}),
        ("GET", f"/api/admin/bills/{bill_b_id}/revisions", None),
        ("GET", f"/api/admin/staff/{waiter_b['id']}/document", None),
        ("PATCH", f"/api/admin/staff/{waiter_b['id']}/suspend", None),
        ("POST", f"/api/admin/partner-keys/{pk_b_id}/rotate", None),
        ("DELETE", f"/api/admin/partner-keys/{pk_b_id}", None),
        ("GET", f"/api/admin/loyalty/accounts/{loy_b_id}", None),
        ("POST", f"/api/admin/loyalty/accounts/{loy_b_id}/adjustments", {"pointsDelta": 100, "reason": "idor"}),
        ("POST", f"/api/service-requests/{sr_b_id}/ack", None),
        ("PUT", f"/api/admin/menu-items/{ib1_id}", {"categoryId": cat_a_id, "name": "Hacked", "description": "", "pricePaise": 1, "taxRateBp": 0, "vegType": "VEG", "spiceLevel": 0, "mainNutrient": "NONE", "allergens": "", "prepMinutes": 1, "sortOrder": 0}),
        ("DELETE", f"/api/admin/menu-categories/{cat_b_id}", None),
        ("POST", "/api/shifts/start", {"waiterId": waiter_b["id"]}),
    ]
    for i, (m, ep, body) in enumerate(idor_checks):
        ri = req(m, ep, headers=auth_h(admin_a), json_body=body)
        record(f"IDOR-{i+1:02d}", "B", m, ep,
               "PASS" if ri.status_code in (403, 404) else "FAIL",
               "404/403 cross-tenant access denied", f"HTTP {ri.status_code}",
               f"Rest A admin -> Rest B resource", safe_body(ri))

    # --- SECTION 9: Vertical Escalation & Wrong Principal Type ---
    esc_checks = [
        ("ESC-WAITER-ADMIN", waiter_a1, "GET", "/api/admin/staff", None),
        ("ESC-WAITER-WRITEOFF", waiter_a1, "POST", f"/api/bills/{bill_a2_id}/write-off", {"reason": "esc"}),
        ("ESC-WAITER-KITCHEN", waiter_a1, "GET", "/api/kitchen/orders", None),
        ("ESC-CASHIER-ADMIN", cashier_a, "POST", "/api/admin/partner-keys", {"label": "evil", "scopes": ["AVAILABILITY"]}),
        ("ESC-CASHIER-MENU", cashier_a, "POST", "/api/admin/menu-categories", {"name": "evil", "sortOrder": 0, "active": True}),
        ("ESC-WAITER-UNASSIGNED-TBL", waiter_a2, "GET", f"/api/tables/{ta1_id}/summary", None),
    ]
    for tid, usr, m, ep, body in esc_checks:
        re = req(m, ep, headers=auth_h(usr), json_body=body)
        record(tid, "B", m, ep,
               "PASS" if re.status_code in (403, 404) else "FAIL",
               "403/404 vertical/horizontal denied", f"HTTP {re.status_code}",
               f"{usr['role']} -> {m} {ep}", safe_body(re))

    # Wrong principal types
    rwp1 = req("GET", "/api/admin/tables", headers={"Authorization": f"Bearer {gt1}"})
    rwp2 = req("GET", "/api/session", headers={"X-Session-Token": admin_a["token"]})
    rwp3 = req("GET", "/api/admin/tables", headers={"X-Partner-Key": pk_a1})
    record("PRIN-CONFUSION", "B", "GET", "/api/admin/tables & /api/session",
           "PASS" if all(r.status_code in (401, 403) for r in (rwp1, rwp2, rwp3)) else "FAIL",
           "401/403 on mismatched principal token types",
           f"guestAsBearer={rwp1.status_code} staffAsGuest={rwp2.status_code} partnerOnAdmin={rwp3.status_code}",
           "Cross-use guest/staff/partner credentials", "")

    # --- SECTION 10: BIZ-003 OTP invalid invite rate limit + Upload probes ---
    otp_inv_codes = []
    for i in range(15):
        ro = req("POST", "/api/staff/otp/send", json_body={"phone": "+919999900099", "inviteCode": f"bad-invite-{i}", "captcha": "dummy"})
        otp_inv_codes.append(ro.status_code)
    record("BIZ-003-OTPINV", "I", "POST", "/api/staff/otp/send",
           "FAIL" if 429 not in otp_inv_codes else "PASS",
           "Rate limited (429) on repeated invalid invite lookups",
           f"statuses={sorted(set(otp_inv_codes))} count429={otp_inv_codes.count(429)}",
           "15 invalid inviteCode requests", "")

    # File upload probes (menu image upload with fake PNG/SVG/HTML/traversal)
    for fname, ctype, content, tid in [
        ("evil.svg", "image/svg+xml", b"<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>", "UPL-SVG"),
        ("evil.html", "text/html", b"<html><script>alert(1)</script></html>", "UPL-HTML"),
        ("../../etc/passwd.png", "image/png", b"not-a-real-png-MZ-bytes", "UPL-TRAV-MAGIC"),
    ]:
        ru = req("POST", f"/api/admin/menu-items/{ia1_id}/image", headers=auth_h(admin_a), files={"file": (fname, content, ctype)})
        record(tid, "F", "POST", f"/api/admin/menu-items/{ia1_id}/image",
               "PASS" if ru.status_code in (400, 415) else "FAIL",
               "Rejected (400/415) before storage", f"HTTP {ru.status_code}",
               f"filename={fname} ct={ctype} size={len(content)}", safe_body(ru))

    # --- SECTION 11: Injection probes & Login rate-limit + XFF ---
    rsqli = req("GET", "/api/admin/menu-items", headers=auth_h(admin_a))
    rl_codes = []
    for i in range(7):
        rl = req("POST", "/api/auth/login", headers={"X-Forwarded-For": f"198.51.100.{10+i}"},
                 json_body={"identifier": waiter_a2["email"], "password": "wrong-password-123"})
        rl_codes.append(rl.status_code)
    rl_valid_after = req("POST", "/api/auth/login", headers={"X-Forwarded-For": "198.51.100.250"},
                         json_body={"identifier": waiter_a2["email"], "password": waiter_a2["password"]})
    record("AUTH-LOCKOUT-XFF", "A", "POST", "/api/auth/login",
           "PASS" if rl_valid_after.status_code in (401, 423, 429) else "FAIL",
           "Account locked after 5 bad logins despite spoofed X-Forwarded-For",
           f"bad={rl_codes} validAfter={rl_valid_after.status_code}",
           "7 wrong logins w/ varying XFF then valid login", safe_body(rl_valid_after))

    # XSS / CRLF non-destructive probe in request ID header
    try:
        rcrlf = req("GET", "/api/session", headers={"X-Request-Id": "safe\r\nX-Injected: yes"})
        record("INJ-CRLF-RID", "E", "GET", "/api/session",
               "PASS" if "X-Injected" not in rcrlf.headers else "FAIL",
               "CRLF rejected/sanitized", f"HTTP {rcrlf.status_code} echoedRid={rcrlf.headers.get('X-Request-Id')!r}",
               "X-Request-Id with CRLF", "")
    except Exception as e:
        # Send raw HTTP CRLF probe directly via socket so we actually test server behavior!
        try:
            with socket.create_connection(("127.0.0.1", parsed.port or 80), timeout=3) as sock:
                sock.sendall(b"GET /api/session HTTP/1.1\r\nHost: 127.0.0.1\r\nX-Request-Id: safe%0d%0aX-Injected:yes\r\nConnection: close\r\n\r\n")
                raw_resp = sock.recv(4096).decode("utf-8", "replace")
            first_l = raw_resp.splitlines()[0] if raw_resp else ""
            inj = "\r\nX-Injected:" in raw_resp
            record("INJ-CRLF-RID", "E", "GET", "/api/session",
                   "FAIL" if inj else "PASS",
                   "Encoded CRLF not decoded into response header",
                   f"{first_l} injectedHeader={inj}",
                   "Raw GET with X-Request-Id: safe%0d%0aX-Injected:yes", raw_resp[:200].replace("\r\n", " | "))
        except Exception as e2:
            record("INJ-CRLF-RID", "E", "GET", "/api/session", "NOT TESTED", "CRLF rejected", str(e2), "", "")
    rxss = req("POST", "/api/admin/menu-categories", headers=auth_h(admin_a), json_body={"name": "<script>audit</script>", "sortOrder": 5, "active": False})
    record("INJ-XSS-JSON", "E", "POST", "/api/admin/menu-categories",
           "PASS" if "application/json" in rxss.headers.get("Content-Type", "") else "PARTIAL",
           "Stored as JSON string; JSON Content-Type returned (no HTML reflection)",
           f"HTTP {rxss.status_code} ct={rxss.headers.get('Content-Type')}",
           "name='<script>audit</script>'", safe_body(rxss))

    # Save results
    out_file = os.path.join(OUT_DIR, "nondev-results.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(RESULTS, f, indent=2)
    counts = {}
    for r in RESULTS:
        counts[r["status"]] = counts.get(r["status"], 0) + 1
    print(f"\n=== NON-DEV COMPLETE: {len(RESULTS)} tests | {counts} | saved {out_file} ===")

if __name__ == "__main__":
    main()
