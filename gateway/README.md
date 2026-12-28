# APKJet V4 network prototype
Development only. APKJet V3 remains offline and unchanged. This relay is **not**
an open proxy: every production route requires a specific hostname, port, and
pinned public IP provided by the authorized game operator. UDP is denied.
The WebSocket listener is loopback only, with an exact Origin, private
high-entropy session token, and connection, byte, time and stream limits.
No application authentication is bypassed; TLS bytes are forwarded unchanged.
Never publish a token in the APKJet static source, logs, or URL links.
A production WSS ingress and short-lived server-issued per-session token
are required; do not configure an unrestricted proxy or expose a raw listener.

Local QA (Python 3.12, websockets 16):
    python test_relay.py

The non-browser test fixture starts a local-only HTTP server + relay and
boots the real unkernel Linux WASM guest via Node. Run in one shell/network
namespace. The fixture alone accepts a synthetic Origin for non-browser Node;
production relay always validates actual Origin. The QA guest successfully
retrieved APKJET-WISP-QA-OK over Wisp and denied a different port.
Chrome network QA was not verified because the cloud browser could not reach
the local fixture. No game account was used; no remote game traffic or VPS
changes occurred.

Configuration placeholders (not credentials):
- APKJET_RELAY_TOKEN = strong random secret, not checked into source.
- APKJET_RELAY_ORIGIN = exact owner-only APKJet origin.
- APKJET_RELAY_ROUTES = JSON list with host, port, address; explicit approved
  game endpoint(s) only. IP address requires public routing, pinned against DNS
  changes; revalidate with operator before approving updates.
- APKJET_RELAY_PORT = local listener (default 8765).

Required for remote acceptance: verified test VPS/SSH or Shellway, confirmed
game endpoints, isolated ingress with TLS and authentication, scoped token,
actual browser guest roundtrip, then actual game login with test account and
confirmed Unity gameplay. No game server settings should be changed.
