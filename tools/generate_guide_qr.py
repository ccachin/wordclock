#!/usr/bin/env python3
"""Build a small self-contained Version 3-M QR SVG for the public Wordclock URL."""
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
URL='https://ccachin.github.io/wordclock/'
SIZE=29

def multiply(x:int,y:int)->int:
    z=0
    for _ in range(8):
        if y&1:z^=x
        y>>=1;x<<=1
        if x&0x100:x^=0x11d
    return z

def ecc(data:list[int],degree:int)->list[int]:
    poly=[1]
    for i in range(degree):
        nxt=[0]*(len(poly)+1)
        root=1
        for _ in range(i):root=multiply(root,2)
        for j,c in enumerate(poly):nxt[j]^=c;nxt[j+1]^=multiply(c,root)
        poly=nxt
    work=data+[0]*degree
    for i in range(len(data)):
        factor=work[i]
        if factor:
            for j,c in enumerate(poly):work[i+j]^=multiply(c,factor)
    return work[-degree:]

def encode(text:str)->list[int]:
    raw=text.encode('utf-8')
    if len(raw)>42:raise ValueError('Version 3-M byte capacity exceeded')
    bits=[0,1,0,0]
    for i in range(7,-1,-1):bits.append((len(raw)>>i)&1)
    for byte in raw:
        for i in range(7,-1,-1):bits.append((byte>>i)&1)
    bits.extend([0]*min(4,352-len(bits)))
    while len(bits)%8:bits.append(0)
    data=[sum(bits[i+j]<<(7-j) for j in range(8)) for i in range(0,len(bits),8)]
    pad=(0xec,0x11);k=0
    while len(data)<44:data.append(pad[k%2]);k+=1
    codewords=data+ecc(data,26)
    return [(byte>>i)&1 for byte in codewords for i in range(7,-1,-1)]

def matrix(text:str)->list[list[bool]]:
    m=[[False]*SIZE for _ in range(SIZE)];fn=[[False]*SIZE for _ in range(SIZE)]
    def put(x:int,y:int,value:bool)->None:
        if 0<=x<SIZE and 0<=y<SIZE:m[y][x]=value;fn[y][x]=True
    def finder(cx:int,cy:int)->None:
        for dy in range(-1,8):
            for dx in range(-1,8):
                x,y=cx+dx,cy+dy
                if 0<=x<SIZE and 0<=y<SIZE:
                    inside=0<=dx<7 and 0<=dy<7
                    dark=inside and max(abs(dx-3),abs(dy-3))!=2
                    put(x,y,dark)
    finder(0,0);finder(SIZE-7,0);finder(0,SIZE-7)
    for i in range(8,SIZE-8):put(i,6,i%2==0);put(6,i,i%2==0)
    for dy in range(-2,3):
        for dx in range(-2,3):put(22+dx,22+dy,max(abs(dx),abs(dy))!=1)
    # Reserve both format-information areas before writing data modules.
    # Their values are filled after the data to keep the encoder's data stream aligned.
    for i in range(6):put(8,i,False)
    put(8,7,False);put(8,8,False);put(7,8,False)
    for i in range(9,15):put(14-i,8,False)
    for i in range(8):put(SIZE-1-i,8,False)
    for i in range(8,15):put(8,SIZE-15+i,False)
    put(8,SIZE-8,True)
    bits=encode(text);pos=0;right=SIZE-1;up=True
    while right>=1:
        if right==6:right=5
        for vert in range(SIZE):
            y=SIZE-1-vert if up else vert
            for offset in range(2):
                x=right-offset
                if not fn[y][x]:
                    bit=bits[pos] if pos<len(bits) else 0;pos+=1
                    m[y][x]=bool(bit ^ int((x+y)%2==0))
        up=not up;right-=2
    data=0 # Error correction level M has format indicator 00; mask pattern 0.
    rem=data
    for _ in range(10):rem=(rem<<1)^((rem>>9)*0x537)
    fmt=((data<<10)|rem)^0x5412
    def fmtbit(i:int)->bool:return bool((fmt>>i)&1)
    for i in range(6):put(8,i,fmtbit(i))
    put(8,7,fmtbit(6));put(8,8,fmtbit(7));put(7,8,fmtbit(8))
    for i in range(9,15):put(14-i,8,fmtbit(i))
    for i in range(8):put(SIZE-1-i,8,fmtbit(i))
    for i in range(8,15):put(8,SIZE-15+i,fmtbit(i))
    put(8,SIZE-8,True)
    return m

def main()->None:
    cells=matrix(URL);quiet=4;path=[]
    for y,row in enumerate(cells):
        for x,dark in enumerate(row):
            if dark:path.append(f'M{x+quiet},{y+quiet}h1v1h-1z')
    side=SIZE+quiet*2
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {side} {side}" role="img" aria-label="QR code vers le site Wordclock"><title>https://ccachin.github.io/wordclock/</title><rect width="{side}" height="{side}" fill="#fff"/><path d="{' '.join(path)}" fill="#171916"/></svg>\n'''
    out=ROOT/'guide'/'site-qr.svg';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(svg,encoding='utf-8')
    print(f'QR SVG generated: {out} ({URL})')
if __name__=='__main__':main()
