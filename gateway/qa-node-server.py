import asyncio,secrets,threading,json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from websockets.asyncio.server import serve
from relay import Relay

async def fixture(reader,writer):
    try:
        await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"),5)
        body=b"APKJET-WISP-QA-OK"
        writer.write(b"HTTP/1.1 200 OK\r\nContent-Length: "+str(len(body)).encode()+b"\r\nConnection: close\r\n\r\n"+body)
        await writer.drain()
    except Exception: pass
    finally: writer.close();await writer.wait_closed()

async def run():
    token=secrets.token_urlsafe(32)
    origin="http://127.0.0.1:4193"
    # localhost test only, not public or attached to game services
    relay=Relay([{"host":"test.apkjet.invalid","port":19091,"address":"127.0.0.1"}],token,origin,test_only=True)
    Path("qa/qa-config.json").write_text(json.dumps({"relay":f"ws://127.0.0.1:19092/wisp/{token}"}))
    http=ThreadingHTTPServer(("127.0.0.1",4193),lambda *args,**kwargs:SimpleHTTPRequestHandler(*args,directory="qa",**kwargs))
    threading.Thread(target=http.serve_forever,daemon=True).start()
    async with await asyncio.start_server(fixture,"127.0.0.1",19091),serve(relay.handler,"127.0.0.1",19092,process_request=lambda c,r: (r.headers.__setitem__("Origin",origin) if not r.headers.get_all("Origin") else None) or relay.authorize(c,r)):
        print("QA ready on local-only port 4193",flush=True)
        await asyncio.Future()
asyncio.run(run())
