import json
from http.server import BaseHTTPRequestHandler
from python_lumen.lut_scopes_engine import solve_neutral_gains, validate_cube_text
class handler(BaseHTTPRequestHandler):
 def send_json(self,status,data):
  body=json.dumps(data).encode(); self.send_response(status); self.send_header('Content-Type','application/json'); self.send_header('Access-Control-Allow-Origin','*'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body)
 def do_GET(self):
  if self.path=='/health': self.send_json(200,{'ok':True,'service':'lumen-grade'})
  else: self.send_json(404,{'error':'not found'})
 def do_POST(self):
  try: data=json.loads(self.rfile.read(int(self.headers.get('Content-Length','0'))))
  except Exception: self.send_json(400,{'error':'invalid JSON'}); return
  if self.path=='/wb/solve': self.send_json(200,{'gains':solve_neutral_gains(data.get('rgb',[1,1,1]))})
  elif self.path=='/lut/validate':
   try: self.send_json(200,validate_cube_text(data.get('text','')))
   except ValueError as e: self.send_json(400,{'error':str(e)})
  else: self.send_json(404,{'error':'not found'})
