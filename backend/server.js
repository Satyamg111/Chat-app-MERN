const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const app = express();
const { chats } = require("./data/data");
const connectDB = require("./config/db");
const userRoutes = require('./routes/userRoutes');
const chatRoutes = require('./routes/chatRoutes');
const messageRoutes = require('./routes/messageRoutes');
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

dotenv.config()
connectDB();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
    res.send("App runnig successfully")
})

app.use('/api/user', userRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/message', messageRoutes);



app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => console.log(`running on ${PORT}...`));

const jwt = require("jsonwebtoken");
const User = require("./models/userModel");
const Chat = require("./models/chatModel");

const io = require("socket.io")(server, {
    pingTimeout: 60000,
    cors: {
        origin: ["https://chat-app-mern-chi.vercel.app", "http://localhost:5173"],
    }
});

io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth?.token;
        if (!token) {
            return next(new Error("Authentication error: token missing"));
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select("-password");
        if (!user) {
            return next(new Error("Authentication error: user not found"));
        }
        socket.user = user;
        next();
    } catch (err) {
        next(new Error("Authentication error: invalid token"));
    }
});

const onlineUsers = new Map();

io.on("connection", (socket) => {
    const userId = socket.user._id.toString();
    if (!onlineUsers.has(userId)) {
        onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);
    io.emit("online users", Array.from(onlineUsers.keys()));

    socket.on("setup", () => {
        socket.join(userId);
        socket.emit("connected");
    });

    socket.on("join chat", async (room) => {
        if (!room) return;
        const isMember = await Chat.exists({ _id: room, users: socket.user._id });
        if (!isMember) return;
        socket.join(room);
    });

    socket.on("typing", (room) => {
        if (room && socket.rooms.has(room)) {
            socket.in(room).emit("typing");
        }
    });
    socket.on("stop typing", (room) => {
        if (room && socket.rooms.has(room)) {
            socket.in(room).emit("stop typing");
        }
    });

    socket.on("new message", async (newMessageRecieved) => {
        const chat = newMessageRecieved?.chat;
        if (!chat?._id || !chat.users) return;

        const isMember = await Chat.exists({ _id: chat._id, users: socket.user._id });
        if (!isMember) return;

        chat.users.forEach((user) => {
            if (user._id === socket.user._id.toString()) return;

            socket.in(user._id).emit("message recieved", newMessageRecieved);
        });
    });

    socket.on("message updated", async (updatedMessage) => {
        const chatId = updatedMessage?.chat?._id || updatedMessage?.chat;
        if (!chatId) return;

        const isMember = await Chat.exists({ _id: chatId, users: socket.user._id });
        if (!isMember) return;

        socket.in(chatId.toString()).emit("message updated", updatedMessage);
    });

    socket.on("mark read", async (chatId) => {
        if (!chatId) return;

        const isMember = await Chat.exists({ _id: chatId, users: socket.user._id });
        if (!isMember) return;

        socket.in(chatId.toString()).emit("messages read", {
            chatId: chatId.toString(),
            userId,
        });
    });

    socket.on("disconnect", () => {
        socket.leave(userId);
        const sockets = onlineUsers.get(userId);
        if (sockets) {
            sockets.delete(socket.id);
            if (sockets.size === 0) {
                onlineUsers.delete(userId);
            }
        }
        io.emit("online users", Array.from(onlineUsers.keys()));
    });
});
