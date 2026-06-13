#!/usr/bin/env python3
"""Simple Python backend proxy for FaceSwap API.

Run: python3 faceswap-proxy-server.py
"""

from flask import Flask, request, Response, send_from_directory, render_template, jsonify
import requests
import os

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # python-dotenv not installed; rely on environment variables set externally

API_BASE = "https://www.namifusion.com/data/api/v1"

app = Flask(__name__, static_folder="basicLive", static_url_path="", template_folder="basicLive")


@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    return response


# --- Static files ---
@app.route("/")
def index():
    return render_template(
        "index.html",
        obs_stream_key=os.environ.get("OBS_STREAM_KEY", ""),
    )

@app.route("/<path:path>")
def static_files(path):
    return send_from_directory(app.static_folder, path)


# --- Client-side config (non-secret values safe to expose to the browser) ---
@app.route("/api/config")
def get_config():
    return jsonify({
        "agoraAppId": os.environ.get("AGORA_APP_ID", ""),
        "apiToken": os.environ.get("API_TOKEN", ""),
        "apiBaseUrl": os.environ.get("API_BASE_URL", ""),
    })


# --- Proxy API ---
@app.route("/api/faceswap/<path:subpath>", methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"])
def proxy_faceswap(subpath):
    if request.method == "OPTIONS":
        return Response(status=200)

    target_url = f"{API_BASE}/faceswap/{subpath}"

    headers = {
        "Authorization": request.headers.get("Authorization", ""),
    }

    data = None
    files = None
    json_body = None

    if request.method in ["POST", "PUT"]:
        content_type = request.headers.get("Content-Type", "")
        if "multipart/form-data" in content_type:
            files = {"file": request.files["file"]} if "file" in request.files else None
        elif "application/json" in content_type:
            json_body = request.get_json(silent=True)
        else:
            data = request.get_data()

    resp = requests.request(
        method=request.method,
        url=target_url,
        headers=headers,
        params=request.args,
        data=data,
        json=json_body,
        files=files,
        timeout=30,
    )

    return Response(resp.content, status=resp.status_code, content_type=resp.headers.get("Content-Type", "application/json"))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5007))
    print(f"Server running at http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=True)
