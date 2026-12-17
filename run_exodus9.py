import http.server
import socketserver
import webbrowser
import threading

PORT = 8000
Handler = http.server.SimpleHTTPRequestHandler

threading.Timer(0.8, lambda: webbrowser.open(f"http://localhost:{PORT}/index.html")).start()
print(f"EXODUS-9 запущен на http://localhost:{PORT} (нажми Ctrl+C для выхода)")

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    httpd.serve_forever()
