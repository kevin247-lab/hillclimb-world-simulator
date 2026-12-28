"""Generate an artistic HDR derivative from the local CC0 panorama.
The base asset is range-limited: this is not calibrated photographic HDR.
Sun position matches the world directional light in the panorama convention.
"""
from pathlib import Path
import math, re

ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'public/assets/textures/sky.hdr'
dst=ROOT/'public/assets/textures/sky_daylight.hdr'
def read_rgbe(path):
    with path.open('rb') as f:
        while True:
            line=f.readline()
            if not line: raise ValueError('Missing HDR resolution')
            if line.startswith(b'-Y'): break
        h,w=map(int,re.findall(rb'\d+',line))
        rows=[]
        for _ in range(h):
            if f.read(4)!=bytes([2,2,w>>8,w&255]): raise ValueError('Unsupported RGBE scanline')
            cs=[]
            for _ in range(4):
                c=bytearray()
                while len(c)<w:
                    n=f.read(1)[0]
                    if n>128:c.extend(f.read(1)*(n-128))
                    else:c.extend(f.read(n))
                cs.append(c)
            rows.append([tuple(c[i]*2.0**(cs[3][i]-136) if cs[3][i] else 0. for c in cs[:3]) for i in range(w)])
        return w,h,rows
def encode(rgb):
    m=max(rgb)
    if m<1e-32:return (0,0,0,0)
    _,e=math.frexp(m)
    k=256.0/2.0**e
    return tuple(min(255,int(c*k)) for c in rgb)+(e+128,)
def rle(channel):
    result=bytearray();i=0;n=len(channel)
    while i<n:
        run=1
        while i+run<n and channel[i+run]==channel[i] and run<127:run+=1
        if run>=4:
            result.extend((128+run,channel[i]));i+=run;continue
        start=i;i+=run
        while i<n and i-start<127:
            run=1
            while i+run<n and channel[i+run]==channel[i] and run<127:run+=1
            if run>=4:break
            i+=min(run,127-(i-start))
        result.append(i-start);result.extend(channel[start:i])
    return result
def main():
    w,h,rows=read_rgbe(src)
    norm=math.sqrt(.6**2+1+.38**2);sun=(.6/norm,1/norm,-.38/norm)
    peak=0.
    with dst.open('wb') as f:
        f.write(f'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y {h} +X {w}\n'.encode())
        for y,row in enumerate(rows):
            phi=(y+.5)/h*math.pi;up=math.cos(phi)
            out=[]
            for x,rgb in enumerate(row):
                theta=((x+.5)/w*2-1)*math.pi
                d=(math.sin(phi)*math.cos(theta),up,math.sin(phi)*math.sin(theta))
                ang=math.acos(max(-1,min(1,sum(a*b for a,b in zip(d,sun)))))
                glow=.9*math.exp(-.5*(ang/.115)**2)
                disc=34.*math.exp(-.5*(ang/.014)**2)
                # Retain cloud structure and add an authored daylight luminance distribution.
                daylight=.55+.65*max(0.,up)
                vals=tuple(max(.001,c*daylight+(glow+disc)*t) for c,t in zip(rgb,(1.,.92,.76)))
                peak=max(peak,*vals);out.append(encode(vals))
            f.write(bytes([2,2,w>>8,w&255]))
            for c in range(4):
                channel=bytes(p[c] for p in out)
                f.write(rle(channel))
    print(f'{dst.name}: {w}x{h}, peak linear RGB {peak:.2f}')
if __name__=='__main__':main()
