const express = require('express');
const http = require('http');
const path = require('path');
const { nanoid } = require('nanoid');

const app = express();
const server = http.createServer(app);
const io = require('socket.io')(server, { cors: { origin: '*' } });

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

// rooms: { roomId: { sockets: [id,id], state: {...}, players: { socketId: {name,icon}} } }
const rooms = {};

io.on('connection', (socket) => {
  console.log('connect', socket.id);

  socket.on('createRoom', ({ name, icon }, cb) => {
    const roomId = nanoid(6);
    rooms[roomId] = {
      sockets: [socket.id],
      state: { cells: Array(9).fill(null), turn: 'X', status: 'waiting', winner: null },
      players: { [socket.id]: { name: name || 'Player', icon: icon || '😺' } }
    };
    socket.join(roomId);
    cb && cb({ ok: true, roomId, state: rooms[roomId].state });
    console.log('room created', roomId, socket.id);
  });

  socket.on('joinRoom', ({ roomId, name, icon }, cb) => {
    const room = rooms[roomId];
    if (!room) return cb && cb({ ok: false, error: 'Room not found' });
    if (room.sockets.length >= 2) return cb && cb({ ok: false, error: 'Room full' });

    room.sockets.push(socket.id);
    room.players[socket.id] = { name: name || 'Player', icon: icon || '😺' };
    room.state.status = 'playing';
    socket.join(roomId);

    // Notify both
    io.in(roomId).emit('roomJoined', { roomId, state: room.state, players: room.players });
    cb && cb({ ok: true, roomId, state: room.state });
    console.log('joined', roomId, socket.id);
  });

  socket.on('makeMove', ({ roomId, index, player }, cb) => {
    const room = rooms[roomId];
    if (!room) return cb && cb({ ok: false, error: 'Room not found' });

    const state = room.state;
    if (state.cells[index] !== null) return cb && cb({ ok: false, error: 'Cell occupied' });
    if (state.turn !== player) return cb && cb({ ok: false, error: "Not player's turn" });

    state.cells[index] = player;
    // check winner
    const winner = checkWinner(state.cells);
    if (winner) {
      state.status = 'finished';
      state.winner = winner;
    } else if (state.cells.every(Boolean)) {
      state.status = 'finished';
      state.winner = 'tie';
    } else {
      state.turn = (player === 'X') ? 'O' : 'X';
    }

    io.in(roomId).emit('stateUpdate', { state });
    cb && cb({ ok: true, state });
  });

  socket.on('resetRoom', ({ roomId }, cb) => {
    const room = rooms[roomId];
    if (!room) return cb && cb({ ok: false, error: 'Room not found' });
    room.state = { cells: Array(9).fill(null), turn: 'X', status: 'playing', winner: null };
    io.in(roomId).emit('stateUpdate', { state: room.state });
    cb && cb({ ok: true, state: room.state });
  });

  socket.on('getRoomInfo', ({ roomId }, cb) => {
    const room = rooms[roomId];
    if (!room) return cb && cb({ ok: false, error: 'Room not found' });
    cb && cb({ ok: true, roomId, state: room.state, players: room.players });
  });

  socket.on('disconnect', () => {
    console.log('disconnect', socket.id);
    for (const [roomId, room] of Object.entries(rooms)) {
      const idx = room.sockets.indexOf(socket.id);
      if (idx !== -1) {
        room.sockets.splice(idx, 1);
        delete room.players[socket.id];
        if (room.sockets.length === 0) {
          delete rooms[roomId];
          console.log('deleted empty room', roomId);
        } else {
          room.state.status = 'waiting';
          io.in(roomId).emit('playerLeft', { socketId: socket.id, players: room.players });
        }
      }
    }
  });
});

function checkWinner(cells) {
  const L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (const [a,b,c] of L) {
    if (cells[a] && cells[a] === cells[b] && cells[a] === cells[c]) return cells[a];
  }
  if (cells.every(Boolean)) return 'tie';
  return null;
}

server.listen(PORT, ()=>console.log('listening', PORT));
