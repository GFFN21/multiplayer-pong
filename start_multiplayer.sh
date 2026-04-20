#!/bin/bash

# start_multiplayer.sh
# Automates the setup for testing the Pong multiplayer game 
# using a three-server architecture for maximum independence.

# 1. Kill any existing servers running on these ports to prevent "address already in use"
echo "Cleaning up any existing servers..."
lsof -ti:8000,8001,8080 | xargs kill -9 2>/dev/null

# 2. Start the neutral signaling server
echo "Starting neutral signaling server on port 8080..."
python3 signaling.py &
SIGNAL_PID=$!

# 3. Start two independent game servers
echo "Starting player 1 game server on port 8000..."
python3 -m http.server 8000 &
SERVER1_PID=$!

echo "Starting player 2 game server on port 8001..."
python3 -m http.server 8001 &
SERVER2_PID=$!

# 4. Give the servers a moment to start
sleep 2

# 5. Open the browser tabs
echo "Opening player tabs..."
open "http://localhost:8000"
open "http://localhost:8001"

echo "----------------------------------------------------"
echo "Multiplayer Setup Ready!"
echo "Signaling Middleware: Port 8080"
echo "Player 1 (Port 8000) | Player 2 (Port 8001)"
echo "Press Ctrl+C to stop all servers and exit."
echo "----------------------------------------------------"

# 6. Cleanup handler: kill all background processes when the user hits Ctrl+C
on_exit() {
    echo -e "\nShutting down servers..."
    kill $SIGNAL_PID $SERVER1_PID $SERVER2_PID
    exit
}

trap on_exit INT

# Keep the script running to maintain the background processes
wait
