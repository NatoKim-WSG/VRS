#!/bin/bash
# Start the Flask server for the new ABIS frontend

cd "$(dirname "$0")"

# Check if server is already running
if pgrep -f "python3.*server.py" > /dev/null; then
    echo "Server is already running"
    exit 0
fi

# Start the server
echo "Starting Flask server on port 5000..."
nohup python3 server.py > server.log 2>&1 &

echo "Server started. Check server.log for details."
echo "Access the frontend at: https://103.38.173.74/"
