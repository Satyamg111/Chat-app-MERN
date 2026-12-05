import { Avatar, Badge, Box, Button, Icon, Image, Input, Menu, MenuButton, MenuDivider, MenuItem, MenuList, Spinner, Text, Tooltip, useToast } from '@chakra-ui/react';
import {useDisclosure} from '@chakra-ui/hooks'
import {
    Drawer,
    DrawerBody,
    DrawerHeader,
    DrawerOverlay,
    DrawerContent,
    DrawerCloseButton,
  } from '@chakra-ui/react'
import { FaBell, FaChevronCircleDown, FaSearch } from "react-icons/fa";
import React, { useState } from 'react'
import { ChatState } from '../../context/ChatProvider';
import ProfileModel from '../miscellaneous/ProfileModel';
import { useHistory } from 'react-router-dom';
import axios from 'axios';
import ChatLoading from '../../components/ChatLoading';
import UserListItem from '../userAvatar/UserListItem';
import {baseUrl} from "../../url/BaseUrl";
import { getSender } from '../../config/ChatLogics';

const SideDrawer = () => {
    const [search , setSearch] = useState("");
    const [searchResult , setSearchResult] = useState([]);
    const [loading , setLoading] = useState(false);
    const [loadingChat , setLoadingChat] = useState();

    const { isOpen, onOpen, onClose } = useDisclosure()

    const { user, setUser, setSelectedChat, chats, setChats, notification, setNotification } = ChatState();
    const history = useHistory();
    const toast = useToast();

    const logoutHandler = () => {
        localStorage.removeItem("userInfo");
        setUser(undefined);
        setSelectedChat(undefined);
        setChats([]);
        setNotification([]);
        history.push("/");
    }

    const handleSearch = async() => {
        if(!search) {
            toast({
                title: 'Please Enter name or email',
                status: 'warning',
                duration: 5000,
                isClosable: true,
                position:'top-left'
              });
              return;
        }
        try {
            setLoading(true);
            const config = {
                headers : {
                    authorization: `Bearer ${user.token}`,
                }
            };
            const {data} = await axios.get(`${baseUrl}/api/user?search=${search}`,config);

            setLoading(false);
            setSearchResult(data);
        } catch (error) {
            setLoading(false);
            toast({
                title: 'Error occured',
                description:"Failed to load search result",
                status: 'error', 
                duration: 5000,
                isClosable: true, 
                position:'bottom-left'
              });
        }
    };

    const accessChat = async ( userId ) => {
        try {
            setLoadingChat(true);
            const config = {
                headers : {
                    "Content-type": "application/json",
                    authorization: `Bearer ${user.token}`,
                }
            };
            // search result gives us user Id to access the chat 
            // but we are searching in chats 
            const { data } = await axios.post(`${baseUrl}/api/chat`, {userId}, config);
            chats.find((chat) => console.log(chat._id, "===", data._id));
            if(!chats.find((c) => c._id === data._id) )  setChats([data, ...chats]);
                
            setSelectedChat(data);
            setLoadingChat(false);
            onClose();

        } catch (error) {
            setLoadingChat(false);
            toast({
                title: 'Error fetching chats',
                description: error.message,
                status: 'error',
                duration: 5000,
                isClosable: true,
                position:'bottom-left'
              });
        }
    }


  return ( 

    <>
      <Box
        display={"flex"}
        flexDir={"row"}
        justifyContent="space-between"
        alignItems={"center"}
        bg={"#1E201E"}
        w="100%"
        p="8px 16px"
        borderBottomWidth={"1px"}
        borderColor={"#3C3D37"}
      >
        <Tooltip label="Search user" hasArrow placement='bottom-end'>
            <Button variant={"ghost"} onClick={onOpen}>
                {/* {SeachIcon} */}
                <Icon color="#ECDFCC" as={FaSearch} />
                <Text color="#ECDFCC" display={{base:"none", md:"flex"}} px={4}>Search user</Text>
            </Button>
        </Tooltip>
        <Image w={150} src='/logo.png' alt='logo'/>
        {/* <Text fontSize={"28px"} fontWeight={"600"}>Connectify Chat-app</Text> */}
        <Box display={"flex"} flexDir={"row"} alignItems={"center"}>
            <Menu>
                <MenuButton p={1} mr={3} position={"relative"}>
                    <Icon color="#ECDFCC" as={FaBell} fontSize={'2xl'} />
                    {notification.length > 0 && (
                        <Badge
                            colorScheme="teal"
                            bg="#38B2AC"
                            color="white"
                            borderRadius="full"
                            px={1.5}
                            fontSize="0.7em"
                            position="absolute"
                            top="-1px"
                            right="-2px"
                        >
                            {notification.length}
                        </Badge>
                    )}
                </MenuButton>
                <MenuList bg="#1E201E" borderColor="#3C3D37" color="#ECDFCC" pl={2} pr={2}>
                    {!notification.length && (
                        <Text px={2} py={1} fontSize="sm" color="gray.400">
                            No New Messages
                        </Text>
                    )}
                    {notification.map((notif) => (
                        <MenuItem
                            key={notif._id}
                            bg="#1E201E"
                            _hover={{ bg: "#3C3D37" }}
                            borderRadius="md"
                            onClick={() => {
                                setSelectedChat(notif.chat);
                                setNotification(notification.filter((n) => n.chat._id !== notif.chat._id));
                            }}
                        >
                            {notif.chat.isGroupChat
                                ? `New Message in ${notif.chat.chatName}`
                                : `New Message from ${getSender(user, notif.chat.users)}`}
                        </MenuItem>
                    ))}
                </MenuList>
            </Menu>
            <Menu>
                <MenuButton as={Button} bg="#3C3D37" color="#ECDFCC" _hover={{ bg: "#697565" }} _active={{ bg: "#697565" }} rightIcon={<FaChevronCircleDown/>}>
                    <Avatar size={'sm'} cursor={'pointer'} name={user.name} src={user.pic} />
                </MenuButton>
                <MenuList bg="#1E201E" borderColor="#3C3D37" color="#ECDFCC">
                    <ProfileModel user={user} isLoggedUser={true}>
                        <MenuItem bg="#1E201E" _hover={{ bg: "#3C3D37" }}>My Profile</MenuItem>
                    </ProfileModel>
                    <MenuDivider borderColor="#3C3D37" /> 
                    <MenuItem bg="#1E201E" _hover={{ bg: "#3C3D37" }} onClick={logoutHandler}>Logout</MenuItem>
                </MenuList>
            </Menu>
        </Box>
      </Box>
      <Drawer  placement='left' onClose={onClose} isOpen={isOpen}>
        <DrawerOverlay/>
        <DrawerContent bg="#3C3D37">
            <DrawerCloseButton color="#ECDFCC" />
            <DrawerHeader color={"#ECDFCC"} borderBottomWidth={"1px"} borderColor={"#697565"}>Search user</DrawerHeader>
            <DrawerBody>
                <Box display={"flex"} pb={2}>
                    <Input
                        placeholder='Search by name or email'
                        mr={2}
                        bg={"#1E201E"}
                        color={"#ECDFCC"}
                        borderColor={"#697565"}
                        _placeholder={{ color: "gray.400" }}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <Button bg="#697565" color="#ECDFCC" _hover={{ bg: "#38B2AC" }} onClick={ handleSearch} > <Icon as={FaSearch} /> </Button>
                    {/* <Button onClick={handleSearch} > Go </Button> */}
                </Box>
                {loading ? 
                    (<ChatLoading/>) :
                    (   
                        searchResult.length > 0 ? 
                        searchResult?.map((user) => (
                            <UserListItem
                                key={user._id}
                                user={user}
                                handleFunction={() => accessChat(user._id)}
                            />
                        )) :  <Text color={"#ECDFCC"} textAlign={"center"} fontWeight={"600"}>Not Found</Text>
                    )
                }
                {loadingChat && <Spinner ml={"auto"} display={"flex"} /> }
            </DrawerBody>
        </DrawerContent>
      </Drawer>
    </>
  )
}

export default SideDrawer
