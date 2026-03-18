"""
Chat UI Server
--------------
A lightweight Python/Flask server that:
  - Serves the frontend HTML/CSS/JS UI
  - Proxies REST API calls to the Node.js backend
  - The WebSocket connection goes DIRECTLY from the browser to Node.js
    (no Python WebSocket proxy needed — socket.io handles it natively)

Usage:
    1. Copy .env.example to .env and edit as needed
    2. pip install flask flask-cors requests python-dotenv
    3. python server.py

Then open: http://localhost:5000
The Node.js backend must be running at the configured NODE_BACKEND_URL.
"""

import os
import requests
from pathlib import Path
from flask import Flask, render_template, request, jsonify, Response, send_from_directory
from flask_cors import CORS

# ── Load .env file if present ─────────────────────────────────────────────────
_env_path = Path(__file__).parent / ".env"
if _env_path.exists():
    with open(_env_path) as _f:
        for _line in _f:
            _line = _line.strip()
            if _line and not _line.startswith("#") and "=" in _line:
                _key, _, _val = _line.partition("=")
                # Only set if not already in environment (os.environ takes precedence)
                os.environ.setdefault(_key.strip(), _val.strip().strip('"').strip("'"))

app = Flask(__name__, static_folder="static", template_folder="templates")
CORS(app)

# ── Config ────────────────────────────────────────────────────────────────────
NODE_BACKEND = os.environ.get("NODE_BACKEND_URL", "http://localhost:3000")
FLASK_PORT   = int(os.environ.get("FLASK_PORT", 5000))
FLASK_DEBUG  = os.environ.get("FLASK_DEBUG", "true").lower() == "true"

# ── Branding (set in .env) ────────────────────────────────────────────────────
APP_NAME     = os.environ.get("APP_NAME",    "HOME")
APP_VERSION  = os.environ.get("APP_VERSION", "v1.0")
APP_TAGLINE  = os.environ.get("APP_TAGLINE", "Real-time communication infrastructure")

# ── Frontend ──────────────────────────────────────────────────────────────────
@app.route("/")
def index():
    return render_template(
        "index.html",
        node_backend = NODE_BACKEND,
        app_name     = APP_NAME,
        app_version  = APP_VERSION,
        app_tagline  = APP_TAGLINE,
    )

@app.route("/static/<path:filename>")
def static_files(filename):
    return send_from_directory("static", filename)

# ── REST API Proxy ─────────────────────────────────────────────────────────────
# Forwards every /api/* request to the Node.js backend, preserving
# method, headers, body, and query string.
@app.route("/api/<path:path>", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
def proxy(path):
    target_url = f"{NODE_BACKEND}/api/{path}"

    # Forward query string
    if request.query_string:
        target_url += f"?{request.query_string.decode()}"

    # Forward headers (auth token, content-type, etc.)
    headers = {
        key: value
        for key, value in request.headers
        if key.lower() not in ("host", "content-length", "transfer-encoding")
    }

    try:
        # Handle multipart/form-data (file uploads) separately
        if request.content_type and "multipart/form-data" in request.content_type:
            files  = {k: (v.filename, v.stream, v.content_type) for k, v in request.files.items()}
            data   = request.form.to_dict()
            resp   = requests.request(
                method  = request.method,
                url     = target_url,
                headers = {k: v for k, v in headers.items() if "content-type" not in k.lower()},
                files   = files,
                data    = data,
                timeout = 30,
            )
        else:
            resp = requests.request(
                method  = request.method,
                url     = target_url,
                headers = headers,
                data    = request.get_data(),
                timeout = 30,
            )

        # Stream response back to browser
        return Response(
            resp.content,
            status      = resp.status_code,
            content_type= resp.headers.get("Content-Type", "application/json"),
        )

    except requests.exceptions.ConnectionError:
        return jsonify({
            "error": f"Cannot connect to Node.js backend at {NODE_BACKEND}. "
                      "Make sure it is running (`npm run dev`)."
        }), 503
    except requests.exceptions.Timeout:
        return jsonify({"error": "Backend request timed out"}), 504
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── Proxy uploaded files from Node.js ─────────────────────────────────────────
@app.route("/uploads/<path:filename>")
def proxy_uploads(filename):
    """Stream uploaded files (images, PDFs, etc.) from the Node.js server."""
    try:
        resp = requests.get(f"{NODE_BACKEND}/uploads/{filename}", stream=True, timeout=15)
        return Response(
            resp.iter_content(chunk_size=8192),
            status       = resp.status_code,
            content_type = resp.headers.get("Content-Type", "application/octet-stream"),
        )
    except Exception:
        return jsonify({"error": "File not found"}), 404


if __name__ == "__main__":
    print(f"\n🐍  {APP_NAME} {APP_VERSION} — Chat UI")
    print(f"   UI server:          http://localhost:{FLASK_PORT}")
    print(f"   Node.js backend:    {NODE_BACKEND}")
    print(f"   WebSocket:          direct browser → Node.js")
    print(f"   Debug:              {FLASK_DEBUG}\n")
    app.run(host="0.0.0.0", port=FLASK_PORT, debug=FLASK_DEBUG)
