
const { io } = require('socket.io-client');

const socket = io('http://localhost:3000/queue', {
  auth: {
    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0M2JhYTc3ZS03ZGJiLTQ5ZGQtYTkxNC1lOGZhNmUyZjY1YjEiLCJlbWFpbCI6ImN1c3RvbWVyQGV4YW1wbGUuY29tIiwicm9sZSI6IkNVU1RPTUVSIiwiaWF0IjoxNzk1ODk1ODU5LCJleHAiOjE3OTU5ODIyNTl9.shahbvz7JTuL31Nu3GlkV11aonIGX_Bdai4DGC-qocE',
  },
  transports: ['websocket'],
});

socket.on('connect', () => {
  console.log('Connected:', socket.id);

  socket.emit(
    'join-ticket',
    { ticketId: 'c63f0ffa-0d21-40a2-a0ca-01b9e0bcb24a' },
    (response) => {
      console.log('Join response:', response);
    },
  );
});

socket.on('ticket:called', (data) => {
  console.log('Ticket called:', data);
});

socket.on('ticket:status-updated', (data) => {
  console.log('Ticket status updated:', data);
});

socket.on('queue:updated', (data) => {
  console.log('Queue updated:', data);
});

socket.on('connect_error', (error) => {
  console.log('Connection error:', error.message);
});
