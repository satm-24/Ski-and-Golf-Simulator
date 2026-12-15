import http.server,base64,sys
OUT=sys.argv[1]
class H(http.server.BaseHTTPRequestHandler):
    def do_OPTIONS(s):
        s.send_response(200);s.send_header('Access-Control-Allow-Origin','*');s.send_header('Access-Control-Allow-Headers','*');s.end_headers()
    def do_POST(s):
        n=int(s.headers['Content-Length']);d=s.rfile.read(n).decode();name=s.path.strip('/') or 'shot'
        open(f'{OUT}/{name}.jpg','wb').write(base64.b64decode(d.split(',',1)[1]))
        s.send_response(200);s.send_header('Access-Control-Allow-Origin','*');s.end_headers();s.wfile.write(b'ok')
    def log_message(s,*a):pass
http.server.HTTPServer(('127.0.0.1',8818),H).serve_forever()
