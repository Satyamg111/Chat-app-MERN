const asyncHandler = require('express-async-handler');
const Message = require('../models/messageModel');
const User = require('../models/userModel');
const Chat = require('../models/chatModel');

const populateFullMessage = async (messageId) => {
    let message = await Message.findById(messageId)
        .populate('sender', 'name pic email')
        .populate('chat')
        .populate({
            path: 'replyTo',
            select: 'content mediaType fileName isDeleted sender',
            populate: { path: 'sender', select: 'name pic email' },
        })
        .populate('reactions.user', 'name pic');
    if (message) {
        message = await User.populate(message, {
            path: 'chat.users',
            select: 'name pic email',
        });
    }
    return message;
};

const sendMessage = asyncHandler(async(req,res) => {
    const {content, chatId, mediaUrl, mediaType, fileName, replyTo} = req.body;
    if(!chatId || (!content && !mediaUrl)) {
        return res.status(400).json({ message: "Invalid data passed into request" });
    }
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.users.some((u) => u.equals(req.user._id))) {
        res.status(403);
        throw new Error("Not authorized to send messages to this chat");
    }
    var newMessage = {
        sender: req.user._id,
        content: content || "",
        mediaUrl: mediaUrl || "",
        mediaType: mediaType || "",
        fileName: fileName || "",
        replyTo: replyTo || null,
        readBy: [req.user._id],
        chat:chatId,
    }
    try {
        var created = await Message.create(newMessage);
        const message = await populateFullMessage(created._id);
        await Chat.findByIdAndUpdate(req.body.chatId,{
            latestMessage:created._id,
        });
        res.json(message);
    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const allMessages = asyncHandler(async (req,res) => {
    const chat = await Chat.findById(req.params.chatId);
    if (!chat || !chat.users.some((u) => u.equals(req.user._id))) {
        res.status(403);
        throw new Error("Not authorized to view messages in this chat");
    }
    try {
        const messages = await Message.find({chat :req.params.chatId})
            .populate('sender','name pic email')
            .populate('chat')
            .populate({
                path: 'replyTo',
                select: 'content mediaType fileName isDeleted sender',
                populate: { path: 'sender', select: 'name pic email' },
            })
            .populate('reactions.user', 'name pic');

        res.json(messages);

    } catch (error) {
        res.status(400);
        throw new Error(error.message);
    }
});

const editMessage = asyncHandler(async (req, res) => {
    const { content } = req.body;
    if (!content || !content.trim()) {
        res.status(400);
        throw new Error("Message content is required");
    }
    const message = await Message.findById(req.params.messageId);
    if (!message) {
        res.status(404);
        throw new Error("Message not found");
    }
    if (!message.sender.equals(req.user._id)) {
        res.status(403);
        throw new Error("Only the sender can edit this message");
    }
    if (message.isDeleted) {
        res.status(400);
        throw new Error("Cannot edit a deleted message");
    }

    message.content = content.trim();
    message.isEdited = true;
    await message.save();

    const updated = await populateFullMessage(message._id);
    res.json(updated);
});

const deleteMessage = asyncHandler(async (req, res) => {
    const message = await Message.findById(req.params.messageId);
    if (!message) {
        res.status(404);
        throw new Error("Message not found");
    }
    if (!message.sender.equals(req.user._id)) {
        res.status(403);
        throw new Error("Only the sender can delete this message");
    }

    message.isDeleted = true;
    message.content = "This message was deleted";
    message.mediaUrl = "";
    message.mediaType = "";
    message.fileName = "";
    message.reactions = [];
    await message.save();

    const updated = await populateFullMessage(message._id);
    res.json(updated);
});

const reactToMessage = asyncHandler(async (req, res) => {
    const { emoji } = req.body;
    if (!emoji) {
        res.status(400);
        throw new Error("Emoji is required");
    }
    const message = await Message.findById(req.params.messageId);
    if (!message) {
        res.status(404);
        throw new Error("Message not found");
    }
    const chat = await Chat.findById(message.chat);
    if (!chat || !chat.users.some((u) => u.equals(req.user._id))) {
        res.status(403);
        throw new Error("Not authorized to react to this message");
    }
    if (message.isDeleted) {
        res.status(400);
        throw new Error("Cannot react to a deleted message");
    }

    const existingIdx = message.reactions.findIndex((r) => r.user.equals(req.user._id));
    if (existingIdx !== -1) {
        if (message.reactions[existingIdx].emoji === emoji) {
            message.reactions.splice(existingIdx, 1);
        } else {
            message.reactions[existingIdx].emoji = emoji;
        }
    } else {
        message.reactions.push({ user: req.user._id, emoji });
    }
    await message.save();

    const updated = await populateFullMessage(message._id);
    res.json(updated);
});

const markMessagesAsRead = asyncHandler(async (req, res) => {
    const { chatId } = req.params;
    const chat = await Chat.findById(chatId);
    if (!chat || !chat.users.some((u) => u.equals(req.user._id))) {
        res.status(403);
        throw new Error("Not authorized to access this chat");
    }

    await Message.updateMany(
        {
            chat: chatId,
            sender: { $ne: req.user._id },
            readBy: { $ne: req.user._id },
        },
        { $addToSet: { readBy: req.user._id } }
    );

    res.json({ chatId, userId: req.user._id });
});

module.exports = {
    sendMessage,
    allMessages,
    editMessage,
    deleteMessage,
    reactToMessage,
    markMessagesAsRead,
}