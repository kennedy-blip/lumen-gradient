import math
def solve_neutral_gains(rgb):
 if len(rgb)!=3 or any(not math.isfinite(float(v)) or float(v)<=0 for v in rgb): raise ValueError('rgb must contain three positive finite values')
 mean=sum(map(float,rgb))/3
 return [mean/float(v) for v in rgb]
def validate_cube_text(text):
 size=0; rows=0; title='Untitled'
 for raw in text.splitlines():
  line=raw.strip()
  if not line or line.startswith('#'): continue
  if line.startswith('TITLE '): title=line[6:].strip().strip('"')
  elif line.startswith('LUT_3D_SIZE '): size=int(line.split()[1])
  elif line.startswith('DOMAIN_'): continue
  else:
   parts=line.split()
   if len(parts)==3:
    try: [float(x) for x in parts]; rows+=1
    except ValueError: raise ValueError('invalid RGB row')
 if size<2 or size>65 or rows!=size**3: raise ValueError('expected size cubed RGB rows')
 return {'valid':True,'size':size,'rows':rows,'title':title}
