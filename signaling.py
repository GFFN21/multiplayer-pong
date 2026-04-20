"""
SIGNALING SERVER (NEUTRAL PARTY)

This is a minimal HTTP relay that facilitates the WebRTC handshake between peers.
Purpose:
1. Exchange SDP: Relays 'offers' from the host and 'answers' from the client.
2. Exchange ICE: Relays network information (ICE candidates) so peers can find each other.
3. Zero Dependencies: Built entirely using Python's native http.server module.
4. Cloud Ready: Automatically detects the PORT environment variable for deployment on Render.
"""

import os
import json
from http.server import BaseHTTPRequestHandler, HTTPServer

# Memory storage for signaling data
# Format: { sessionId: { 'offer': ..., 'answer': ..., 'ice': [...] } }
sessions = {}

class SignalingHandler(BaseHTTPRequestHandler):
    def _set_headers(self):
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        # Allow CORS for local development
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.end_headers()

    def do_OPTIONS(self):
        self._set_headers()

    def do_GET(self):
        self._set_headers()
        path_parts = self.path.strip('/').split('/')
        
        # Simple health check
        if not path_parts or path_parts[0] == '':
            self.wfile.write(json.dumps({'status': 'ok'}).encode())
            return

        session_id = path_parts[0]
        if session_id in sessions:
            self.wfile.write(json.dumps(sessions[session_id]).encode())
        else:
            self.wfile.write(json.dumps({'error': 'session not found'}).encode())

    def do_POST(self):
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        data = json.loads(post_data)
        
        session_id = data.get('sessionId')
        if not session_id:
            self.send_error(400, "Missing sessionId")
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

def run(port=None):
    if port is None:
        port = int(os.environ.get('PORT', 8080))
    server_address = ('0.0.0.0', port)
    httpd = HTTPServer(server_address, SignalingHandler)
    print(f'Starting signaling server on port {port}...')
    httpd.serve_forever()

if __name__ == '__main__':
    run()
