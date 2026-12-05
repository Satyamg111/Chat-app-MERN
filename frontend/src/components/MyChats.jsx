import React, { useEffect, useState } from 'react'
import { ChatState } from '../context/ChatProvider';
import { Box, Button, Stack, useToast, Text, Avatar, AvatarBadge } from '@chakra-ui/react';
import { IoIosAdd } from "react-icons/io";
import ChatLoading from './ChatLoading'
import { getSender, getSenderFull, getSenderImage } from '../config/ChatLogics'
import GroutChatModel from './miscellaneous/GroutChatModel';
import axios from 'axios';
import {baseUrl} from "../url/BaseUrl";

const formatChatTime = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
        return "Yesterday";
    }
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
};

const getLastMessagePreview = (latestMessage) => {
    if (!latestMessage) return "";
    if (latestMessage.mediaUrl) {
        if (latestMessage.mediaType === "image") {
            return latestMessage.content ? `📷 ${latestMessage.content}` : "📷 Image";
        }
        return `📎 ${latestMessage.fileName || "File"}`;
    }
    return latestMessage.content || "";
};

const MyChats = ({ fetchAgain }) => {
    const [ loggedUser, setLoggedUser] =  useState();
    const { user, selectedChat,setSelectedChat, chats, setChats, onlineUsers } = ChatState();
    const toast = useToast();
    
    const fetchChats = async() => {
        try {
            const config = {
                headers : {
                    authorization: `Bearer ${user.token}`,
                }
            };
            const  {data}  = await axios.get(`${baseUrl}/api/chat`, config);
            setChats(data);
    
        } catch (error) {
            toast({
                title: 'Error occurred',
                description: "Failed to load chats",
                status: 'error',
                duration: 5000,
                isClosable: true,
                position:'bottom-left'
              });
        }
    };

    useEffect(() => {
        setLoggedUser(JSON.parse(localStorage.getItem("userInfo")));
        if (user?.token) {
            fetchChats();
        }
    },[fetchAgain, user]);

  return (
        <Box
            display={{ base: selectedChat ? "none" : "flex", md:"flex"} }
            flexDir={"column"}
            alignItems={"center"}
            p={3}
            bg={"#1E201E"}
            w={{base:"100%", md:"31%"}}
            borderRadius={"lg"}
            borderWidth={"1px"}
            borderColor={"#3C3D37"}
        >
            <Box 
                pb={3}
                px={3}
                fontSize={{ base:"20px" , md:"24px",lg:"28px"}}
                fontWeight={"500"}
                display={"flex"}
                w={"100%"}
                justifyContent={"space-between"}
                alignItems={"center"}
            >
                <Text color={"#ECDFCC"}>Chats</Text>
            <GroutChatModel display={"flex"}>
              <Button
                bg={"#3C3D37"}
                color={"#ECDFCC"}
                _hover={{ bg: "#697565" }}
                fontSize={{base:"15px" , md:"12px" , lg:"15px"}}
                rightIcon={<IoIosAdd />}
                >
                Create Group
              </Button>
            </GroutChatModel>
            </Box>

            <Box
                display={"flex"}
                flexDir={"column"}
                p={3}
                bg={"#3C3D37"}
                w={"100%"}
                h={"100%"}
                borderRadius={"lg"}
                overflowY={"hidden"}
            >
                { chats ? (
                    <Stack width={"100%"} overflowY={"scroll"}>
                        {
                            chats.map((chat) => {
                                const otherUser = !chat.isGroupChat && loggedUser ? getSenderFull(loggedUser, chat.users) : null;
                                const isOnline = otherUser ? onlineUsers.includes(otherUser._id) : false;
                                const preview = getLastMessagePreview(chat.latestMessage);
                                const chatTime = formatChatTime(chat.latestMessage?.createdAt);

                                return (
                                <Box
                                    onClick={() => setSelectedChat(chat)}
                                    display={"flex"}
                                    alignItems={"center"}
                                    cursor={"pointer"}
                                    bg={selectedChat === chat ? "#38B2AC" : "#697565"}
                                    color={selectedChat === chat ? "white" : "#ECDFCC"}
                                    _hover={{ bg: selectedChat === chat ? "#38B2AC" : "#566152" }}
                                    fontWeight={"600"}
                                    px={3}
                                    py={2}
                                    borderRadius={"lg"}
                                    key={chat._id}
                                >
                                    {!chat.isGroupChat && loggedUser && (
                                        <Avatar
                                            size={"sm"}
                                            src={getSenderImage(loggedUser, chat.users)}
                                            name={getSender(loggedUser, chat.users)}
                                        >
                                            {isOnline && <AvatarBadge boxSize="0.9em" bg="green.400" borderColor="#1E201E" />}
                                        </Avatar>
                                    )}
                                    <Box ml={!chat.isGroupChat && loggedUser ? 3 : 0} flex={1} minW={0}>
                                        <Box display="flex" justifyContent="space-between" alignItems="center">
                                            <Text isTruncated>
                                                {!chat.isGroupChat && loggedUser ? getSender(loggedUser, chat.users) : chat.chatName}
                                            </Text>
                                            {chatTime && (
                                                <Text fontSize="xs" fontWeight="400" opacity={0.85} ml={2} flexShrink={0}>
                                                    {chatTime}
                                                </Text>
                                            )}
                                        </Box>
                                        {chat.latestMessage && (
                                            <Text fontSize="xs" fontWeight="400" opacity={0.85} isTruncated>
                                                {chat.latestMessage.sender?._id === loggedUser?._id
                                                    ? "You: "
                                                    : chat.isGroupChat && chat.latestMessage.sender?.name
                                                    ? `${chat.latestMessage.sender.name}: `
                                                    : ""}
                                                {preview}
                                            </Text>
                                        )}
                                    </Box>
                                </Box>
                                );
                            })
                        }
                    </Stack>
                ) : (
                    <ChatLoading></ChatLoading>
                )}
            </Box>
        </Box>
  )
}

export default MyChats;
