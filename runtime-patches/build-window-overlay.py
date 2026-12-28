#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Apply the source-equivalent Activity window lookup fix to the pinned open-source Shiraz framework.
This edits the emulator framework ONLY, never the installed APK. The exact original DEX method,
method refs, header and jar hash are checked prior to rewriting; all unrelated DEX bytes are preserved.
The runtime should use interpreter mode and remove only its stale framework precompilation.
"""
import argparse, hashlib, struct, zlib, zipfile
from pathlib import Path
BASE='d420b602053b5777e697b6b9a6b910af3766e797cbe182fc3865bfb726816cbd'
parser=argparse.ArgumentParser()
parser.add_argument('framework',type=Path)
parser.add_argument('output',type=Path)
args=parser.parse_args()
assert args.framework!=args.output
assert hashlib.sha256(args.framework.read_bytes()).hexdigest()==BASE,'unexpected framework revision'
def patch(data):
 d=bytearray(data); u=lambda p:struct.unpack_from('<I',d,p)[0]; h=lambda p:struct.unpack_from('<H',d,p)[0]
 assert d[:4]==b'dex\n'
 def leb(p):
  v=s=0
  while True:
   t=d[p];p+=1;v|=(t&127)<<s
   if not t&128:return v,p
   s+=7
 strs=[]
 for i in range(u(56)):
  p=u(u(60)+4*i);_,p=leb(p);strs.append(bytes(d[p:d.index(0,p)]).decode('utf8','replace'))
 typ=[strs[u(u(68)+4*i)] for i in range(u(64))]
 def proto(i):
  p=u(76)+12*i; ret=typ[u(p+4)];params=u(p+8)
  return ret, tuple(typ[h(params+4+2*k)] for k in range(u(params))) if params else ()
 meth=[]
 for i in range(u(88)):
  p=u(92)+8*i;meth.append((typ[h(p)],strs[u(p+4)],proto(h(p+2))))
 activity='Landroid/app/Activity;';window='Landroid/view/Window;';view='Landroid/view/View;'
 find=meth.index((activity,'findViewById',(view,('I',))))
 getwin=meth.index((activity,'getWindow',(window,())))
 windowfind=meth.index((window,'findViewById',(view,('I',))))
 assert (find,getwin,windowfind)==(2330,2388,45844)
 targets=[]
 for i in range(u(96)):
  p=u(100)+32*i
  if typ[u(p)]!=activity:continue
  p=u(p+24);a,p=leb(p);b,p=leb(p);c,p=leb(p);e,p=leb(p)
  for _ in range(a+b):_,p=leb(p);_,p=leb(p)
  for count in [c,e]:
   idx=0
   for _ in range(count):
    dt,p=leb(p);idx+=dt;_,p=leb(p);off,p=leb(p)
    if idx==find:targets.append(off)
 assert targets==[0x1a5f78]
 off=targets[0]; assert struct.unpack_from('<HHHHII',d,off)==(3,2,2,0,7797729,13)
 original=(0x1054,0x58a,0x39,0x4,0x12,0x11,0x1054,0x58a,0x206e,0xadde,0x20,0xc,0xf928)
 assert struct.unpack_from('<13H',d,off+16)==original
 # v1 = this, v2 = requested ID, v0 = local.
 # invoke-virtual Activity.getWindow(), move-result-object v0,
 # invoke-virtual Window.findViewById(int), move-result-object v0,
 # return-object v0. Preserve the code item length and debug-info offsets.
 replacement=(0x106e,getwin,0x1,0x000c,0x206e,windowfind,0x20,0x000c,0x0011,0,0,0,0)
 struct.pack_into('<13H',d,off+16,*replacement)
 d[12:32]=hashlib.sha1(d[32:]).digest()
 struct.pack_into('<I',d,8,zlib.adler32(d[12:])&0xffffffff)
 assert all(a==b for i,(a,b) in enumerate(zip(data,d)) if not (8<=i<32 or off+16<=i<off+42))
 return bytes(d)
args.output.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(args.framework) as src,zipfile.ZipFile(args.output,'w') as dst:
 for info in src.infolist():
  data=src.read(info)
  if info.filename=='classes2.dex':data=patch(data)
  dst.writestr(info,data)
with zipfile.ZipFile(args.output) as z: assert z.testzip() is None
print('patched emulator jar',args.output.stat().st_size,hashlib.sha256(args.output.read_bytes()).hexdigest())
