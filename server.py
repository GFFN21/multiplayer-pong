"""
COMBINED GAME & SIGNALING SERVER

A unified local development server that serves both the Pong static files and handles 
WebRTC signaling from the same origin. 
- Serves: index.html, JS modules, CSS.
- Handles: POST /signaling (sending signals) and GET /signaling/ID (polling signals).
Ideal for a simplified single-server architecture.
"""

import json
import os
from http.server import SimpleHTTPRequestHandler, HTTPServer

# Global session storage (persists as long as the server is running)
sessions = {}

class CombinedHandler(SimpleHTTPRequestHandler):
    def _set_headers(self, status=200):
        self.send_response(status)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.end_headers()

    def do_OPTIONS(self):
        self._set_headers()

    def do_GET(self):
        # Handle signaling polling
        # Expected path: /signaling/SESSION_ID
        if self.path.startswith('/signaling'):
            parts = self.path.split('/')
            if len(parts) >= 3:
                session_id = parts[2]
                self._set_headers()
                if session_id in sessions:
                    self.wfile.write(json.dumps(sessions[session_id]).encode())
                else:
                    self.wfile.write(json.dumps({'error': 'session not found'}).encode())
            else:
                self._set_headers(400)
                self.wfile.write(json.dumps({'error': 'missing session id'}).encode())
            return
        
        # Fallback to standard file serving
        return super().do_GET()

    def do_POST(self):
        # Handle signaling messages
        if self.path == '/signaling':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data)
                session_id = data.get('sessionId')
                if not session_id:
                    self._set_headers(400)
                    self.wfile.write(json.dumps({'error': 'missing sessionId'}).encode())
                    return

                if session_id not in sessions:
                    sessions[session_id] = {'offer': None, 'answer': None, 'ice': []}
                
                msg_type = data.get('type')
                if msg_type == 'offer':
                    sessions[session_id]['offer'] = data.get('data')
                elif msg_type == 'answer':
                    sessions[session_id]['answer'] = data.get('data')
                elif msg_type == 'ice':
                    sessions[session_id]['ice'].append(data.get('data'))
                elif msg_type == 'clear':
                    del sessions[session_id]

                self._set_headers()
                self.wfile.write(json.dumps({'status': 'ok'}).encode())
            except Exception as e:
                self._set_headers(500)
                self.wfile.write(json.dumps({'error': str(e)}).encode())
            return
        
        # Super doesn't handle POST by default
        self._set_headers(404)

def run(port=8000):
    server_address = ('', port)
    httpd = HTTPServer(server_address, CombinedHandler)
    print(f'Combined Game & Signaling Server running on port {port}...')
    httpd.serve_forever()

if __name__ == '__main__':
    import sys
    port = 8000
    if len(sys.argv) > 1:
        port = int(sys.argv[1])
    run(port)
