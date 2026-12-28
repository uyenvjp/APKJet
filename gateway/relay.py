"""APKJet scoped Wisp-v1 TCP relay. No unrestricted proxy, DNS forwarding or UDP."""
import asyncio, hmac, ipaddress, json, os, struct, time
from dataclasses import dataclass
from websockets.asyncio.server import serve
from websockets.http11 import Response
from websockets.datastructures import Headers

CONNECT,DATA,CONTINUE,CLOSE=1,2,3,4
CREDIT=16
MAX_FRAME=65541
MAX_STREAMS=8
MAX_BYTES=128*1024*1024
SESSION_SECONDS=900
IDLE_SECONDS=90

def packet(kind, sid, payload=b""):
    return struct.pack("<BI", kind,sid)+payload

def close_packet(sid,code):
    return packet(CLOSE,sid,bytes([code]))

@dataclass(frozen=True)
class Route:
    address:str
    port:int

class Relay:
    def __init__(self, routes, token, origin, *, test_only=False):
        if len(token)<32: raise ValueError("token must contain at least 32 characters")
        if not origin: raise ValueError("exact origin required")
        self.token=token; self.origin=origin
        self.routes={}
        for row in routes:
            host=row["host"].lower().rstrip(".")
            port=int(row["port"]); addr=ipaddress.ip_address(row["address"])
            if not (1<=port<=65535) or not host or "*" in host:
                raise ValueError("invalid exact route")
            if not test_only and not addr.is_global:
                raise ValueError("production route must be a public, pinned address")
            self.routes[(host,port)]=Route(str(addr),port)
        if not self.routes: raise ValueError("no approved destinations")
        self.active=0

    def authorize(self, conn, request):
        path=request.path
        # A private random route is bearer authorization; never log URLs or traffic.
        good_path=hmac.compare_digest(path,"/wisp/"+self.token)
        origins=request.headers.get_all("Origin")
        if not good_path or origins!=[self.origin] or self.active>=2:
            return Response(403,"Forbidden",Headers([("Content-Length","0")]),b"")
        return None

    async def handler(self,ws):
        if self.active>=2:
            await ws.close(1008);return
        self.active+=1
        streams={}; used=set(); tasks=set()
        total=0; send_lock=asyncio.Lock()
        async def send(data):
            nonlocal total
            total+=len(data)
            if total>MAX_BYTES: await ws.close(1008);return
            async with send_lock: await ws.send(data)
        async def stop(sid, code=None):
            state=streams.pop(sid,None)
            if state:
                state[1].close()
                try: await asyncio.wait_for(state[1].wait_closed(),2)
                except Exception: pass
                if code is not None: await send(close_packet(sid,code))
        async def pump(sid, reader):
            code=2
            try:
                while chunk:=await asyncio.wait_for(reader.read(65536), IDLE_SECONDS):
                    await send(packet(DATA,sid,chunk))
            except asyncio.TimeoutError: code=71
            except (OSError,ConnectionError): code=3
            finally: await stop(sid,code)
        try:
            async with asyncio.timeout(SESSION_SECONDS):
                await send(packet(CONTINUE,0,struct.pack("<I",CREDIT)))
                while True:
                    msg=await asyncio.wait_for(ws.recv(),IDLE_SECONDS)
                    if not isinstance(msg,bytes) or len(msg)<5 or len(msg)>MAX_FRAME:
                        await ws.close(1008);break
                    total+=len(msg)
                    if total>MAX_BYTES: await ws.close(1008);break
                    kind,sid=struct.unpack_from("<BI",msg); body=msg[5:]
                    if sid==0: await ws.close(1008);break
                    if kind==CONNECT:
                        if sid in used or len(used)>=1024 or len(body)<4:
                            await ws.close(1008);break
                        used.add(sid)
                        mode,port=struct.unpack_from("<BH",body)
                        try: host=body[3:].decode("ascii").lower().rstrip(".")
                        except UnicodeError: host=""
                        route=self.routes.get((host,port))
                        if mode!=1 or not route or len(streams)>=MAX_STREAMS:
                            await send(close_packet(sid,72));continue
                        try:
                            reader,writer=await asyncio.wait_for(asyncio.open_connection(route.address,route.port),5)
                        except (OSError,asyncio.TimeoutError):
                            await send(close_packet(sid,68));continue
                        streams[sid]=(reader,writer)
                        task=asyncio.create_task(pump(sid,reader));tasks.add(task)
                        task.add_done_callback(tasks.discard)
                    elif kind==DATA and sid in streams:
                        writer=streams[sid][1]
                        try:
                            writer.write(body)
                            await asyncio.wait_for(writer.drain(),10)
                            await send(packet(CONTINUE,sid,struct.pack("<I",CREDIT)))
                        except (OSError,asyncio.TimeoutError): await stop(sid,3)
                    elif kind==CLOSE:
                        await stop(sid)
                    elif kind!=DATA: await ws.close(1008);break
                    # Late DATA for rejected/closed streams is ignored.
        except (asyncio.TimeoutError,Exception):
            pass
        finally:
            for sid in list(streams): await stop(sid)
            for task in list(tasks): task.cancel()
            if tasks: await asyncio.gather(*list(tasks),return_exceptions=True)
            self.active-=1

async def main():
    token=os.environ["APKJET_RELAY_TOKEN"]
    cfg=json.loads(os.environ["APKJET_RELAY_ROUTES"])
    relay=Relay(cfg,token,os.environ["APKJET_RELAY_ORIGIN"])
    # Production listener is loopback only, behind authenticated HTTPS/WSS ingress.
    async with serve(relay.handler,"127.0.0.1",int(os.environ.get("APKJET_RELAY_PORT","8765")),
        process_request=relay.authorize,max_size=MAX_FRAME,max_queue=8,ping_interval=20,ping_timeout=10):
        print("APKJet restricted relay listening on loopback",flush=True)
        await asyncio.Future()
if __name__=="__main__": asyncio.run(main())
