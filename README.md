Meow Tic-Tac-Toe — Multiplayer package
=====================================

Files:
- server.js : Node + Socket.IO server
- package.json : dependencies and start script
- public/index.html : multiplayer client (enter name/icon, create/join rooms)
- public/manifest.json : PWA manifest
- public/sw.js : offline caching service worker
- public/icon.svg : app icon
- public/background.png : simple background (replace with nicer image)

Run locally:
1. npm install
2. npm start
3. Open http://localhost:3000 -- share room link/code to play with a friend.

Notes:
- Player name & icon are sent to the server and shown to opponents.
- Background is a cat/paw brown theme. Replace public/background.png with a larger image for production.
