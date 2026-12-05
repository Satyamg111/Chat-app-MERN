import React, { useEffect, useRef, useState } from 'react'
import { ChatState } from '../context/ChatProvider'
import { Badge, Box, IconButton, Spinner, Text, FormControl, Input, useToast } from '@chakra-ui/react';
import { IoArrowBackOutline } from "react-icons/io5";
import { MdEmojiEmotions } from "react-icons/md";
import { IoDocumentAttach } from "react-icons/io5";
import { GiCancel } from "react-icons/gi";
import EmojiPicker from 'emoji-picker-react';
import { getSender, getSenderFull } from '../config/ChatLogics';
import ProfileModel  from '../components/miscellaneous/ProfileModel';
import UpdateGroupChatModel from './miscellaneous/UpdateGroupChatModel';
import ScrollableChat from './ScrollableChat'
import axios from 'axios';
import './styles.css';
import io from "socket.io-client";
import {baseUrl} from "../url/BaseUrl";

import "../assets/css/chat-loading.css"

const ENDPOINT = `${baseUrl}`;
var socket,selectedChatCompare;

const SingleChat = ({ fetchAgain, setFetchAgain }) => {

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const messageRef =  useRef('')
  const fileInputRef = useRef(null);
  const [socketConnected,setSocketConnected] = useState(false);
  const [typing,setTyping] = useState(false);
  const [isTyping,setIsTyping] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const {user, selectedChat, setSelectedChat, notification, setNotification, onlineUsers, setOnlineUsers } = ChatState();

  const [emojiPicker, setEmojipicker] = useState(false);
  const toast = useToast();

  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    socket = io(ENDPOINT, { auth: { token: user.token } });
    socket.emit("setup");
    socket.on('connected',() => setSocketConnected(true));
    socket.on('typing',()=>setIsTyping(true));
    socket.on('stop typing',()=>setIsTyping(false));
    socket.on('online users',(users)=>setOnlineUsers(users));

    return () => {
      socket.disconnect();
    };
  },[user.token])
  const markChatAsRead = async (chatId) => {
    if (!chatId) return;
    try {
      const config = {
        headers: {
          authorization: `Bearer ${user.token}`,
        },
      };
      await axios.put(`${baseUrl}/api/message/${chatId}/read`, {}, config);
      socket?.emit("mark read", chatId);
    } catch (error) {
      // non-fatal
    }
  };

  const fetchMessages = async() => {
    if(!selectedChat) return;
    try {
      const config = {
        headers: {
          authorization: `Bearer ${user.token}`,
        },
      };
      setLoading(true);
      const {data} = await axios.get(`${baseUrl}/api/message/${selectedChat._id}`,
        config
      );
      setMessages(data);
      setLoading(false);

      socket.emit('join chat',selectedChat._id);
      markChatAsRead(selectedChat._id);
    } catch (error) {
      setLoading(false);
      toast({
        title: 'Error occurred!',
        description: "Failed to load messages",
        status: 'error',
        duration: 5000,
        isClosable: true,
        position:'bottom'
      });
    }
  }
  useEffect(() => {
    fetchMessages();
    selectedChatCompare = selectedChat;
    setReplyTo(null);
    setEmojipicker(false);
    if (selectedChat) {
      setNotification((prev) => prev.filter((n) => n.chat._id !== selectedChat._id));
    }
  },[selectedChat]);

  useEffect(() => {
    const handleMessageReceived = (newMessageReceived) => {
      if(!selectedChatCompare || selectedChatCompare._id !== newMessageReceived.chat._id) {
        setNotification((prev) =>
          prev.some((n) => n._id === newMessageReceived._id) ? prev : [newMessageReceived, ...prev]
        );
        setFetchAgain((prev) => !prev);
      }
      else {
        setMessages((prev) => [...prev, newMessageReceived]);
        markChatAsRead(selectedChatCompare._id);
      }
    };

    const handleMessageUpdated = (updatedMessage) => {
      if (selectedChatCompare && (updatedMessage.chat?._id || updatedMessage.chat) === selectedChatCompare._id) {
        setMessages((prev) => prev.map((m) => (m._id === updatedMessage._id ? updatedMessage : m)));
      }
    };

    const handleMessagesRead = ({ chatId, userId }) => {
      if (selectedChatCompare && selectedChatCompare._id === chatId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.readBy?.includes(userId)
              ? m
              : { ...m, readBy: [...(m.readBy || []), userId] }
          )
        );
      }
    };

    socket.on('message recieved', handleMessageReceived);
    socket.on('message updated', handleMessageUpdated);
    socket.on('messages read', handleMessagesRead);
    return () => {
      socket.off('message recieved', handleMessageReceived);
      socket.off('message updated', handleMessageUpdated);
      socket.off('messages read', handleMessagesRead);
    };
  }, []);

  const sendMessage = async(e) => {

    if(e.key === "Enter" && newMessage) {
      socket.emit('stop typing',selectedChat._id);
      try {
        const config = {
          headers: {
            "Content-Type" : "application/json",
            authorization: `Bearer ${user.token}`,
          },
        };
        setLoading(true);
        setNewMessage("");
        const {data} = await axios.post(`${baseUrl}/api/message`,
          {
            content: newMessage,
            chatId:selectedChat._id,
            replyTo: replyTo?._id || null,
          },
          config
        );
        setLoading(false);
        setEmojipicker(false);
        setReplyTo(null);
        socket.emit('new message',data);
        setMessages((prev) => [...prev, data]);
        setFetchAgain((prev) => !prev);
      } catch (error) {
        setLoading(false);
        setEmojipicker(false);
        toast({
          title: 'Error occurred!',
          description: "Failed to send messages",
          status: 'error',
          duration: 5000,
          isClosable: true,
          position:'bottom'
        });
      }
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChat) return;

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("upload_preset", "chat-app");
      formData.append("cloud_name", "satyamg");

      const res = await fetch("https://api.cloudinary.com/v1_1/satyamg/auto/upload", {
        method: "post",
        body: formData,
      });
      const uploadResult = await res.json();
      const mediaUrl = uploadResult.secure_url || uploadResult.url;
      if (!mediaUrl) {
        throw new Error("Upload failed");
      }

      const config = {
        headers: {
          "Content-Type": "application/json",
          authorization: `Bearer ${user.token}`,
        },
      };
      const mediaType = file.type.startsWith("image/") ? "image" : "file";
      const { data } = await axios.post(
        `${baseUrl}/api/message`,
        {
          content: newMessage.trim(),
          chatId: selectedChat._id,
          mediaUrl,
          mediaType,
          fileName: file.name,
          replyTo: replyTo?._id || null,
        },
        config
      );
      setNewMessage("");
      setReplyTo(null);
      socket.emit("new message", data);
      setMessages((prev) => [...prev, data]);
      setFetchAgain((prev) => !prev);
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Could not upload or send attachment",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "bottom",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleEditMessage = async (messageId, content) => {
    try {
      const config = {
        headers: {
          "Content-Type": "application/json",
          authorization: `Bearer ${user.token}`,
        },
      };
      const { data } = await axios.put(
        `${baseUrl}/api/message/${messageId}`,
        { content },
        config
      );
      setMessages((prev) => prev.map((m) => (m._id === data._id ? data : m)));
      socket.emit("message updated", data);
      setFetchAgain((prev) => !prev);
    } catch (error) {
      toast({
        title: "Failed to edit message",
        status: "error",
        duration: 4000,
        isClosable: true,
        position: "bottom",
      });
    }
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      const config = {
        headers: {
          authorization: `Bearer ${user.token}`,
        },
      };
      const { data } = await axios.delete(`${baseUrl}/api/message/${messageId}`, config);
      setMessages((prev) => prev.map((m) => (m._id === data._id ? data : m)));
      socket.emit("message updated", data);
      setFetchAgain((prev) => !prev);
    } catch (error) {
      toast({
        title: "Failed to delete message",
        status: "error",
        duration: 4000,
        isClosable: true,
        position: "bottom",
      });
    }
  };

  const handleReactMessage = async (messageId, emoji) => {
    try {
      const config = {
        headers: {
          "Content-Type": "application/json",
          authorization: `Bearer ${user.token}`,
        },
      };
      const { data } = await axios.put(
        `${baseUrl}/api/message/${messageId}/react`,
        { emoji },
        config
      );
      setMessages((prev) => prev.map((m) => (m._id === data._id ? data : m)));
      socket.emit("message updated", data);
    } catch (error) {
      toast({
        title: "Failed to react to message",
        status: "error",
        duration: 4000,
        isClosable: true,
        position: "bottom",
      });
    }
  };

  const onEmojiClick = (emojiData) => {
    const emoji = emojiData.emoji;
    const input = messageRef.current;
    if (input && typeof input.selectionStart === 'number') {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      setNewMessage((prev) => prev.slice(0, start) + emoji + prev.slice(end));
      requestAnimationFrame(() => {
        input.focus();
        input.setSelectionRange(start + emoji.length, start + emoji.length);
      });
    } else {
      setNewMessage((prev) => prev + emoji);
    }
  };

  const typingHandler = (e) => {
    setNewMessage(e.target.value);
    // typing incidactor logic

    if(!socketConnected) return;

    if(!typing) {
      setTyping(true);
      socket.emit('typing',selectedChat._id);
    }
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    const timerLength = 2000;
    const chatId = selectedChat._id;

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop typing', chatId);
      setTyping(false);
    }, timerLength);

  }
  return (
    <>
    { selectedChat ? (
            <>
            <Text
              fontSize={{ base: "28px", md:"30px" }}
              pb={3}
              px={2}
              w={"100%"}
              display={"flex"}
              color={"#ECDFCC"}
              justifyContent={{base:"space-between"}}
              alignItems={"center"}
            >
              <IconButton 
                display={{base:"flex", md:"none"} } 
                icon={ <IoArrowBackOutline /> } 
                onClick={() => setSelectedChat("")}
              />
              { !selectedChat.isGroupChat ? (
                <>
                  <Box display="flex" alignItems="center" gap={2}>
                    <Text>{getSender(user, selectedChat.users)}</Text>
                    {onlineUsers.includes(getSenderFull(user, selectedChat.users)._id) ? (
                      <Badge colorScheme="green" fontSize="0.45em" borderRadius="full" px={2} py={0.5}>
                        Online
                      </Badge>
                    ) : (
                      <Badge colorScheme="gray" fontSize="0.45em" borderRadius="full" px={2} py={0.5}>
                        Offline
                      </Badge>
                    )}
                  </Box>
                  <ProfileModel user={getSenderFull(user, selectedChat.users)}
                                isLoggedUser={false}
                        />
                </>
              ) : (
                <>
                  {selectedChat.chatName.toUpperCase()}
                  {
                    <UpdateGroupChatModel 
                      fetchAgain={fetchAgain} 
                      setFetchAgain={setFetchAgain} 
                      fetchMessages={fetchMessages}
                    />
                  }
                </>
              )}
            </Text>
            <Box
              position={"relative"}
              display={"flex"}
              flexDir={"column"}
              justifyContent={"flex-end"}
              p={3}
              bg={"#3C3D37"}
              w={"100%"}
              h={"100%"}
              borderRadius={"lg"}
              overflowY={"hidden"}
            >
              {loading ? (
                <Spinner
                  size={'xl'}
                  w={20}
                  h={20}
                  alignSelf={'center'}
                  margin={'auto'}
                />
              ):(
                <div className='messages'>
                  <ScrollableChat
                    messages={messages}
                    onReply={(msg) => setReplyTo(msg)}
                    onEditMessage={handleEditMessage}
                    onDeleteMessage={handleDeleteMessage}
                    onReactMessage={handleReactMessage}
                  />
                </div>
              )}
              {isTyping ? 
                    <div className="typing">
                      <div className="typing__dot"></div>
                      <div className="typing__dot"></div>
                      <div className="typing__dot"></div>
                  </div>
                 : <></>}
                 {emojiPicker && (
                    <Box
                      position="absolute"
                      bottom="64px"
                      left="12px"
                      zIndex={30}
                      w={{ base: "calc(100% - 24px)", md: "350px" }}
                      boxShadow="xl"
                      borderRadius="lg"
                      overflow="hidden"
                    >
                      <EmojiPicker
                        theme="dark"
                        emojiStyle="native"
                        onEmojiClick={onEmojiClick}
                        width="100%"
                        height={350}
                      />
                    </Box>
                 )}
                 {replyTo && (
                    <Box
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      bg="#1E201E"
                      borderLeft="4px solid #38B2AC"
                      px={3}
                      py={1.5}
                      mt={2}
                      borderRadius="md"
                    >
                      <Box minW={0}>
                        <Text fontSize="xs" fontWeight={600} color="#38B2AC">
                          Replying to {replyTo.sender?.name}
                        </Text>
                        <Text fontSize="xs" color="#ECDFCC" isTruncated>
                          {replyTo.isDeleted
                            ? "This message was deleted"
                            : replyTo.content || (replyTo.mediaType === "image" ? "📷 Image" : `📎 ${replyTo.fileName || "File"}`)}
                        </Text>
                      </Box>
                      <GiCancel
                        cursor="pointer"
                        color="#ECDFCC"
                        size={18}
                        onClick={() => setReplyTo(null)}
                      />
                    </Box>
                 )}
              <FormControl 
                  onKeyDown={sendMessage} 
                  mt={3} 
                  display={'flex'} 
                  alignItems={"center"}
                  position={'relative'}
                  isRequired>
                    
                 { !emojiPicker ? 
                    (<MdEmojiEmotions cursor="pointer" color='#ECDFCC' size={"30px"} onClick={() => setEmojipicker(!emojiPicker)}/>) 
                      : 
                    (<GiCancel cursor="pointer" color='#ECDFCC' size={"30px"} onClick={() => setEmojipicker(!emojiPicker)} />)}
                 
                  <Input
                    variant={'filled'}
                    bg={"#1E201E"}
                    color={"#ECDFCC"}
                    _hover={{ bg: "#1E201E" }}
                    _focus={{ bg: "#1E201E", borderColor: "#38B2AC" }}
                    _placeholder={{ color: "gray.400" }}
                    placeholder="Enter text here"
                    ref={messageRef}
                    onChange = {typingHandler}
                    value={newMessage}
                    ml={2}
                    mr={2}
                  />  

                  {/* file sharing block */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: "none" }}
                    onChange={handleFileUpload}
                  />
                  {uploading ? (
                    <Spinner size="sm" color="#ECDFCC" />
                  ) : (
                    <IoDocumentAttach
                      cursor="pointer"
                      color='#ECDFCC'
                      size={"30px"}
                      onClick={() => fileInputRef.current?.click()}
                    />
                  )}
              </FormControl>
            </Box>
            </>

        ):(
            <Box
                display={"flex"}
                alignItems={"center"}
                justifyContent={"center"}
                h={"100%"}
            >
              <Text fontSize={'3xl'} pb={3} color={"#ECDFCC"} >
                 Click on a user to start chatting
              </Text>
            </Box>
        )
    }
    </>
  )
}

export default SingleChat
