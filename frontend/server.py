#!/usr/bin/env python3
"""
Simple HTTP Server for Voter Registration Frontend
Serves static files with CORS enabled for ABIS API access
"""

import http.server
import socketserver
import os

PORT = 3000

class CORSRequestHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        # Enable CORS for localhost ABIS API
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200)
        self.end_headers()

if __name__ == '__main__':
    os.chdir('/opt/Tech5/T5-ABIS/frontend')

    with socketserver.TCPServer(("", PORT), CORSRequestHandler) as httpd:
        print(f"")
        print(f"========================================")
        print(f"Voter Registration System - Frontend")
        print(f"========================================")
        print(f"Server running at: http://localhost:{PORT}")
        print(f"ABIS Backend: http://localhost:8080")
        print(f"")
        print(f"Press Ctrl+C to stop the server")
        print(f"========================================")
        print(f"")

        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")
