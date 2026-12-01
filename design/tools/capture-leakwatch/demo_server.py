"""Run the real LeakWatch dashboard for a marketing screenshot on a machine that is not a bench (macOS).

The dashboard reads bench health from Linux paths (/run/netns/<EMU_NS>, /sys/class/net/<port>), which do
not exist on a Mac, so every page would show "Network: down". This wrapper reports an idle, healthy bench
(the emulation namespace up, the DUT port up with carrier) and a neutral host name ("lw-bench-01"
instead of this computer's name), then starts the unmodified dashboard/server.py. Nothing in the
LeakWatch checkout is changed. The data shown is synthetic (run.sh builds it from the repo's fixtures).

usage: SBX_CONF=... python3 demo_server.py LEAKWATCH_CHECKOUT [server.py args...]
"""
import socket
import sys

repo = sys.argv.pop(1)
sys.path.insert(0, f"{repo}/dashboard")
sys.path.insert(0, repo)
socket.gethostname = lambda: "lw-bench-01"

import server  # noqa: E402  (dashboard/server.py, imported as a module so main() runs after patching)

server.net_up = lambda: True
server.port_info = lambda name: {"name": name, "exists": True, "operstate": "up", "carrier": "1",
                                 "speed": "1000", "mac": "02:57:a1:00:00:01"}
sys.argv[0] = f"{repo}/dashboard/server.py"
server.main()
