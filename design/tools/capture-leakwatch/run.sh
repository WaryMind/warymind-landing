#!/usr/bin/env bash
# Re-capture the LeakWatch hero screenshot from the real dashboard (macOS, no Docker, nothing installed).
#
#   design/tools/capture-leakwatch/run.sh /path/to/leakwatch-checkout [--dry-run]
#
# Get a checkout with:  gh repo clone WaryMind/leakwatch /tmp/leakwatch   (private repo)
#
# What it does, all in a temporary directory that is deleted at the end:
#   1. builds six synthetic runs from the repo's own fixtures (tests/make_fixture.py and
#      tests/make_leak_fixture.py), vendor-neutral: the fixtures' Huawei MAC prefix (00:e0:fc), ZTP
#      vendor class and VRP file name are replaced in temporary copies, devices are "SimVendor *-SIM";
#      then analyses them with the repo's analyze.py / leakcheck.py and seals the older five
#   2. starts the unmodified dashboard through demo_server.py (healthy bench status, host "lw-bench-01")
#      with a generated one-time admin password (never printed)
#   3. signs in with headless Chrome and captures the Runs page, English, dark, 960x600 @2x
#   4. writes public/images/screens/leakwatch.webp (1920x1200) and leakwatch-960.webp (960x600)
#      (--dry-run: only writes the PNG to design/shots/screens/leakwatch-capture.png)
#
# Needs: python3 >= 3.11, node >= 22 (built-in WebSocket), Google Chrome, and the landing repo's
# .venv with Pillow for the WebP encode (design/DESIGN.md §9). Afterwards check the hero's keep-out
# corners (design/tools/generators/screens/README.md) before committing.
set -euo pipefail

LW=$(cd "${1:?usage: run.sh LEAKWATCH_CHECKOUT [--dry-run]}" && pwd)
DRY=${2:-}
HERE=$(cd "$(dirname "$0")" && pwd)
ROOT=$(cd "$HERE/../../.." && pwd)
PY_IMG="$ROOT/.venv/bin/python"; [ -x "$PY_IMG" ] || PY_IMG=python3
PORT=${LW_PORT:-18080}
W=$(mktemp -d -t lw-capture)
SRV=""
cleanup() { if [ -n "$SRV" ]; then kill "$SRV" 2>/dev/null; wait "$SRV" 2>/dev/null || true; fi; rm -rf "$W"; }
trap cleanup EXIT
mkdir -p "$W/runs" "$W/etc" "$W/log" "$W/tools" "$W/shots"

# --- 1. vendor-neutral synthetic runs -------------------------------------------------------------
neutral() { sed -e 's/00e0fc/0257a1/g' -e 's/huawei-switch-ztp/simvendor-ztp/g' -e 's/vrpcfg\.cfg/startup.cfg/g' \
                -e 's/"vendor": "TestVendor", "model": "SW-48"/"vendor": "SimVendor", "model": "SW-SIM"/' "$1"; }
neutral "$LW/tests/make_fixture.py" > "$W/tools/make_fixture.py"            # make_leak_fixture imports it
neutral "$LW/tests/make_leak_fixture.py" > "$W/tools/make_leak_fixture.py"
if grep -qi 'huawei\|00e0fc' "$W/tools/make_fixture.py" "$W/tools/make_leak_fixture.py"; then
  echo "fixtures still name a real vendor; update neutral() in run.sh" >&2; exit 1
fi

analyze() {
  python3 "$LW/analyze/analyze.py" "$W/runs/$1" --out "$W/runs/$1-report" > /dev/null 2>&1
  [ -f "$W/runs/$1/canary.json" ] && python3 "$LW/analyze/leakcheck.py" "$W/runs/$1" --out "$W/runs/$1-report" > /dev/null 2>&1
  return 0
}
python3 "$W/tools/make_fixture.py" "$W/runs/20261201T091500Z-SimVendor-SW-SIM" > /dev/null
analyze 20261201T091500Z-SimVendor-SW-SIM
for spec in 20261130T140200Z:AS-SIM:X2:leak 20261129T101000Z:CORE-SIM:X3:clean 20261128T163000Z:BMC-SIM:X4:leak \
            20261127T112000Z:EDGE-SIM:X5:clean 20261126T094500Z:TOR-SIM:X6:leak; do
  IFS=: read -r TS MODEL SER MODE <<< "$spec"
  RID="$TS-SimVendor-$MODEL"
  python3 "$W/tools/make_leak_fixture.py" "$W/runs/$RID" --mode "$MODE" > /dev/null
  analyze "$RID"
  python3 - "$W/runs/$RID/manifest.json" "$RID" "$MODEL" "$SER" <<'EOF'
import json, sys
p, rid, model, serial = sys.argv[1:]
m = json.load(open(p))
m["device"] = {"vendor": "SimVendor", "model": model, "serial": serial, "fw_version": "V2"}
m["run_id"] = rid
json.dump(m, open(p, "w"), indent=1)
EOF
  (cd "$W/runs/$RID" && find . -type f ! -name SHA256SUMS | sort | xargs shasum -a 256 > SHA256SUMS)   # sealed
done
if grep -rqi huawei "$W/runs"; then echo "a run still names a real vendor" >&2; exit 1; fi

# --- 2. dashboard ---------------------------------------------------------------------------------
sed -e "s|^RUNS_DIR=.*|RUNS_DIR=\"$W/runs\"|" -e 's|^LANGUAGE=.*|LANGUAGE="en"|' "$LW/sandbox.conf" > "$W/etc/sandbox.conf"
python3 -c "import secrets; print(secrets.token_urlsafe(32))" > "$W/etc/dashboard.token"
python3 -c "import secrets; print('Lw-' + secrets.token_urlsafe(18))" > "$W/etc/admin.pw"
chmod 600 "$W/etc/dashboard.token" "$W/etc/admin.pw"
SBX_CONF="$W/etc/sandbox.conf" python3 "$HERE/demo_server.py" "$LW" --bind 127.0.0.1 --port "$PORT" \
  --token-file "$W/etc/dashboard.token" --users-file "$W/etc/users.json" --settings-file "$W/etc/dashboard.json" \
  --audit-log "$W/log/audit.jsonl" --ai-file "$W/etc/ai.json" > "$W/log/server.log" 2>&1 &
SRV=$!
for _ in $(seq 1 40); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.25; done
python3 - "$W" "$PORT" <<'EOF'
import http.client, json, sys
W, port = sys.argv[1], int(sys.argv[2])
body = json.dumps({"token": open(f"{W}/etc/dashboard.token").read().strip(), "username": "admin",
                   "password": open(f"{W}/etc/admin.pw").read().strip()})
c = http.client.HTTPConnection("127.0.0.1", port, timeout=20)
c.request("POST", "/api/setup", body=body, headers={"Host": f"127.0.0.1:{port}", "Content-Type": "application/json",
                                                    "X-Leakwatch": "1", "X-Leakwatch-Lang": "en"})
r = c.getresponse(); r.read()
sys.exit(0 if r.status == 200 else f"first-admin setup failed: HTTP {r.status}")
EOF

# --- 3. capture -----------------------------------------------------------------------------------
LW_PORT="$PORT" node "$HERE/capture.mjs" "$W/shots" "$W/etc/admin.pw" "#/runs"
SHOT="$W/shots/runs-dark.png"

# --- 4. write the site files ----------------------------------------------------------------------
if [ "$DRY" = "--dry-run" ]; then
  mkdir -p "$ROOT/design/shots/screens"; cp "$SHOT" "$ROOT/design/shots/screens/leakwatch-capture.png"
  echo "dry run: design/shots/screens/leakwatch-capture.png"; exit 0
fi
"$PY_IMG" - "$SHOT" "$ROOT/public/images/screens" <<'EOF'
import io, sys
from PIL import Image
src = Image.open(sys.argv[1]).convert("RGB")
assert src.size == (1920, 1200), src.size
for img, name, target in ((src, "leakwatch.webp", 170_000),
                          (src.resize((960, 600), Image.LANCZOS), "leakwatch-960.webp", 70_000)):
    for q in (88, 86, 83, 80, 77, 74, 71):
        b = io.BytesIO(); img.save(b, "WEBP", quality=q, method=6)
        if b.tell() <= target: break
    open(f"{sys.argv[2]}/{name}", "wb").write(b.getvalue())
    print(f"wrote public/images/screens/{name} {img.size[0]}x{img.size[1]} q{q} {b.tell()} B")
EOF
