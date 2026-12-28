import asyncio, struct, secrets
from websockets.asyncio.server import serve
from websockets.asyncio.client import connect
from websockets.exceptions import InvalidStatus
from relay import Relay, packet, CONNECT,DATA,CONTINUE,CLOSE
async def echo(r,w):
    try:
        while data:=await r.read(65536):
            w.write(data); await w.drain()
    finally: w.close();await w.wait_closed()

async def run():
    token=secrets.token_urlsafe(32);origin="http://127.0.0.1:4173"
    async with await asyncio.start_server(echo,"127.0.0.1",0) as target:
        port=target.sockets[0].getsockname()[1]
        cfg=[{"host":"test.apkjet.invalid","port":port,"address":"127.0.0.1"}]
        try: Relay(cfg,token,origin)
        except ValueError: pass
        else: raise AssertionError("private target accepted in production")
        relay=Relay(cfg,token,origin,test_only=True)
        async with serve(relay.handler,"127.0.0.1",0,process_request=relay.authorize) as server:
            wsport=server.sockets[0].getsockname()[1];url=f"ws://127.0.0.1:{wsport}/wisp/{token}"
            for bad_url,bad_origin in [(url+"x",origin),(url,"https://example.com")]:
                try:
                    async with connect(bad_url,origin=bad_origin): raise AssertionError("unauthorized")
                except InvalidStatus as e: assert e.response.status_code==403
            async with connect(url,origin=origin) as ws:
                assert (await ws.recv())[:5]==packet(CONTINUE,0)
                def dial(sid,mode,host,p): return packet(CONNECT,sid,struct.pack("<BH",mode,p)+host.encode())
                for sid,mode,host,p in [(1,1,"127.0.0.1",port),(2,2,"test.apkjet.invalid",port),(3,1,"test.apkjet.invalid",port+1),(4,1,"example.com",443)]:
                    await ws.send(dial(sid,mode,host,p));assert await ws.recv()==packet(CLOSE,sid,b"\x48")
                await ws.send(dial(5,1,"test.apkjet.invalid",port))
                data=b"APKJet TCP fixture: " + secrets.token_bytes(24)
                await ws.send(packet(DATA,5,data))
                got=[]
                for _ in range(2): got.append(await asyncio.wait_for(ws.recv(),3))
                assert packet(DATA,5,data) in got
                assert any(x.startswith(packet(CONTINUE,5)) for x in got)
                await ws.send(packet(CLOSE,5,b"\x02"))
            print("PASS: actual WebSocket Wisp handshake, TCP roundtrip, origin/token, strict destination/port, UDP rejected, private IP policy")
asyncio.run(run())
