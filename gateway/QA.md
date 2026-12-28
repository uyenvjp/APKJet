# Reproduce local-only QA
Install compatible Python websockets 16 and Node 24+ (JSPI).
Run `python test_relay.py` from this gateway directory.
For the actual guest roundtrip, run the test-only Node server and
`node qa-node.mjs` in the same local network namespace. The test server
stamps a synthetic origin only for the Node test; never deploy it.
For browser QA create a local symlink `ln -s ../../dist/arm qa/arm` and run
`python qa-server.py`. Open http://127.0.0.1:4193/ from that computer.
Do not publish the temporary qa-config.json, which contains a random test token.
