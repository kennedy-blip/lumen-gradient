"""Deterministic Python reference math for Lumen Grade."""
import math

def clamp(value, low=0.0, high=1.0):
    return min(high, max(low, value if math.isfinite(value) else low))

def srgb_to_linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4

def linear_to_srgb(value):
    return 12.92 * value if value <= 0.0031308 else 1.055 * max(0.0, value) ** (1 / 2.4) - 0.055

def aces_fitted(value):
    x=max(0.0,value)
    return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14))

def luma709(rgb):
    r,g,b=rgb
    return 0.2126*r+0.7152*g+0.0722*b

def grade_linear_pixel(rgb, params=None):
    p=params or {}
    c=[max(0.0,v*(2**p.get('exposure',0.0))) for v in rgb]
    wb=p.get('whiteBalance',[1.0,1.0,1.0])
    c=[v*wb[i] for i,v in enumerate(c)]
    lift,gamma,gain=p.get('lift',[0,0,0]),p.get('gamma',[1,1,1]),p.get('gain',[1,1,1])
    c=[max(0.0,max(0.0,v+lift[i])**(1/max(0.01,gamma[i]))*gain[i]) for i,v in enumerate(c)]
    pivot,contrast=max(0.001,p.get('pivot',0.18)),p.get('contrast',1.0)
    c=[max(0.0,pivot+(v-pivot)*contrast) for v in c]
    y,saturation=luma709(c),p.get('saturation',1.0)
    c=[max(0.0,y+(v-y)*saturation) for v in c]
    return [aces_fitted(v) for v in c] if p.get('toneMap',True) else c

def grade_pixel(rgb, params=None):
    return [clamp(linear_to_srgb(v)) for v in grade_linear_pixel([srgb_to_linear(x) for x in rgb],params)]

def xy_to_cct(x,y):
    if y<=0: raise ValueError('y chromaticity must be positive')
    n=(x-0.3320)/(0.1858-y)
    return clamp(449*n**3+3525*n**2+6823.3*n+5520.33,1000,25000)

def solve_neutral_gains(rgb):
    if len(rgb)!=3 or any(not math.isfinite(float(v)) or float(v)<=0 for v in rgb):
        raise ValueError('rgb must contain three positive finite values')
    mean=sum(map(float,rgb))/3
    return [mean/float(v) for v in rgb]

def parse_cube(text):
    size=0; title='Untitled'; rows=[]
    domain_min=[0.0,0.0,0.0]; domain_max=[1.0,1.0,1.0]
    for raw in text.splitlines():
        line=raw.strip()
        if not line or line.startswith('#'): continue
        if line.startswith('TITLE '): title=line[6:].strip().strip('"')
        elif line.startswith('LUT_3D_SIZE '): size=int(line.split()[1])
        elif line.startswith('DOMAIN_MIN '): domain_min=[float(v) for v in line.split()[1:]]
        elif line.startswith('DOMAIN_MAX '): domain_max=[float(v) for v in line.split()[1:]]
        elif line.startswith(('LUT_1D_SIZE ','LUT_3D_INPUT_RANGE ')): continue
        else:
            values=[float(v) for v in line.split()]
            if len(values)!=3 or not all(math.isfinite(v) for v in values): raise ValueError('invalid RGB row')
            rows.append(values)
    if size<2 or size>65 or len(rows)!=size**3: raise ValueError('expected size cubed RGB rows')
    if len(domain_min)!=3 or len(domain_max)!=3 or any(domain_max[i]<=domain_min[i] for i in range(3)):
        raise ValueError('invalid LUT domain')
    return {'valid':True,'size':size,'rows':len(rows),'title':title,'data':rows,'domainMin':domain_min,'domainMax':domain_max}

def validate_cube_text(text):
    lut=parse_cube(text)
    return {'valid':True,'size':lut['size'],'rows':len(lut['data']),'title':lut['title']}

def sample_cube(lut,rgb):
    n=lut['size']; lo=[]; hi=[]; f=[]
    for i,value in enumerate(rgb):
        t=clamp((value-lut['domainMin'][i])/(lut['domainMax'][i]-lut['domainMin'][i]))*(n-1)
        a=math.floor(t); lo.append(a); hi.append(min(n-1,a+1)); f.append(t-a)
    data=lut['data']
    def at(x,y,z): return data[z*n*n+y*n+x]
    def mix(a,b,t): return [a[i]+(b[i]-a[i])*t for i in range(3)]
    a=mix(at(lo[0],lo[1],lo[2]),at(hi[0],lo[1],lo[2]),f[0])
    b=mix(at(lo[0],hi[1],lo[2]),at(hi[0],hi[1],lo[2]),f[0])
    c=mix(at(lo[0],lo[1],hi[2]),at(hi[0],lo[1],hi[2]),f[0])
    d=mix(at(lo[0],hi[1],hi[2]),at(hi[0],hi[1],hi[2]),f[0])
    return mix(mix(a,b,f[1]),mix(c,d,f[1]),f[2])

def compute_histogram(pixels,bins=64):
    hist=[[0]*bins for _ in range(3)]
    for pixel in pixels:
        for channel in range(3): hist[channel][min(bins-1,int(pixel[channel]/256*bins))]+=1
    peak=max(1,max(max(row) for row in hist))
    return [[v/peak*100 for v in row] for row in hist]
