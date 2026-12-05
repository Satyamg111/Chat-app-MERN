const mongoose = require("mongoose");

const messageModel = mongoose.Schema(
    {
        sender:{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        content:{
            type: String,
            trim: true,
        },
        mediaUrl:{
            type: String,
            default: "",
        },
        mediaType:{
            type: String,
            default: "",
        },
        fileName:{
            type: String,
            default: "",
        },
        replyTo:{
            type: mongoose.Schema.Types.ObjectId,
            ref: "Message",
            default: null,
        },
        reactions:[{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
            emoji: {
                type: String,
                required: true,
            },
        }],
        isEdited:{
            type: Boolean,
            default: false,
        },
        isDeleted:{
            type: Boolean,
            default: false,
        },
        readBy:[{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }],
        chat:{
            type: mongoose.Schema.Types.ObjectId,
            ref: "Chat"
        },
    },
    {
        timestamps:true,
    }
);

const Message = mongoose.model("Message",messageModel);

module.exports = Message;