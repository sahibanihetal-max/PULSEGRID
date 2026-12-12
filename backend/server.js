from flask import Flask, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route("/")
def home():
    return jsonify({
        "message": "PULSEGRID Backend is Running!",
        "status": "Success"
    })

@app.route("/api/status")
def status():
    return jsonify({
        "project": "PULSEGRID",
        "backend": "Connected"
    })

if __name__ == "__main__":
    app.run(debug=True, port=5000)