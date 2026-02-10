const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));
app.get("/", (req,res)=>{
  res.sendFile(path.join(__dirname,"public","index.html"));
});

const PORT = process.env.PORT || 3000;

             const ADMIN_USER = "admin";
           const ADMIN_PASS = "12345kable"; // change this!!

let adminTokens = [];

app.post("/admin/login", (req, res) => {
  const { username, password } = req.body;

  if (username === ADMIN_USER && password === ADMIN_PASS) {

    const token = "admin_" + Math.random().toString(36).substr(2);

    adminTokens.push(token);

    return res.json({
      success: true,
      token
    });
  }

  res.status(401).json({ success: false });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" }
});

let guests = {};

io.on("connection", (socket) => {

  console.log("New connection:", socket.id);

  socket.on("guest_join", (guestId) => {
    guests[guestId] = socket.id;
    socket.guestId = guestId;

    io.emit("update_guest_list", Object.keys(guests));
  });

  socket.on("admin_join", (token) => {
    if (adminTokens.includes(token)) {
      socket.isAdmin = true;
      console.log("Admin connected");
    } else {
      socket.disconnect();
    }
  });

  socket.on("guest_message", (data) => {
    io.emit("admin_receive_message", data);
  });

  socket.on("admin_reply", (data) => {

    if (!socket.isAdmin) return;

    const guestSocket = guests[data.guestId];

    if (guestSocket) {
      io.to(guestSocket).emit("guest_receive_reply", data);
    }
  });

  socket.on("disconnect", () => {
    if (socket.guestId) {
      delete guests[socket.guestId];
      io.emit("update_guest_list", Object.keys(guests));
    }
  });

});

server.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});

