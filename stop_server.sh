#!/bin/bash
# Stop the Flask server

echo "Stopping Flask server..."
pkill -f "python3.*server.py"
echo "Server stopped."
