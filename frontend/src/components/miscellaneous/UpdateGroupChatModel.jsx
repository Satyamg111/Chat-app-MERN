import { Box, Button, FormControl, IconButton, Input, Modal, ModalBody, ModalCloseButton, ModalContent, ModalFooter, ModalHeader, ModalOverlay, useDisclosure, useToast } from '@chakra-ui/react';
import React, { useState } from 'react'
import { GrView } from 'react-icons/gr';
import { ChatState } from '../../context/ChatProvider';
import UserBadgeItem from '../userAvatar/UserBadgeItem';
import axios from 'axios';
import UserListItem from '../userAvatar/UserListItem';
import {baseUrl} from "../../url/BaseUrl";

const UpdateGroupChatModel = ({ fetchAgain, setFetchAgain,fetchMessages }) => {
    const { isOpen, onOpen, onClose } = useDisclosure();
    const [groupChatName, setGroupChatName] = useState("");
    const [search, setSearch] = useState();
    const [searchResult, setSearchResult] = useState([]);
    const [loading, setLoading] = useState(false);
    const [renameLoading, setRenameLoading] = useState(false);

    const toast = useToast();

    const {selectedChat, setSelectedChat, user} = ChatState();

    const handleRemove = async (userToRemove) => {
        if(selectedChat.groupAdmin._id !== user._id && userToRemove._id !== user._id){
            toast({
                title:"Only admin can remove someone",
                status:"error",
                duration:5000,
                isClosable:true,
                position:"bottom"
            });
            return;
        }
        try {
            setLoading(true);

            const config = {
                headers:{
                    authorization: `Bearer ${user.token}`
                }
            };

            const { data } = await axios.put(`${baseUrl}/api/chat/groupremove`,{
                chatId: selectedChat._id,
                userId: userToRemove._id,
            },
            config);

            userToRemove._id === user._id ? setSelectedChat() : setSelectedChat(data);
            setFetchAgain(!fetchAgain);
            fetchMessages();
            setLoading(false);

        } catch (error) {
            toast({
                title:"Error Occured",
                description: error.response?.data?.message || error.message,
                status:"error",
                duration:5000,
                isClosable:true,
                position:"bottom-left"
            });
            setLoading(false);
        }
    }
    
    const handleAddUser = async (userToAdd) => {
        if(selectedChat.users.find((u) => u._id === userToAdd._id)){
            toast({
                title:"User already in group",
                status:"error",
                duration:5000,
                isClosable:true,
                position:"bottom"
            });
            return;
        }
        if(selectedChat.groupAdmin._id !==  user._id){
            toast({
                title:"Only admin can add to members to group",
                status:"error",
                duration:5000,
                isClosable:true,
                position:"bottom"
            });
            return;
        }

        try {
            setLoading(true);

            const config = {
                headers:{
                    authorization: `Bearer ${user.token}`
                }
            };

            const { data } = await axios.put(`${baseUrl}/api/chat/groupadd`,{
                chatId: selectedChat._id,
                userId: userToAdd._id,
            },
            config);
            setSelectedChat(data);
            setFetchAgain(!fetchAgain);
            setLoading(false);


        } catch (error) {
            toast({
                title:"Error Occured",
                description: error.response?.data?.message || error.message,
                status:"error",
                duration:5000,
                isClosable:true,
                position:"bottom-left"
            });
            setLoading(false);
        }
    }

    const handleRename = async() => {
        if(!groupChatName) return;

        try {
            setRenameLoading(true);

            const config = {
                headers : {
                    authorization: `Bearer ${user.token}`,
                }
            }
            const {data} = await axios.put(`${baseUrl}/api/chat/rename`,{
                chatId:selectedChat._id, 
                chatName:groupChatName,
            },
            config);
            setSelectedChat(data);
            setFetchAgain(!fetchAgain);
            setRenameLoading(false);

        } catch (error) {
            toast({
                title:"Error Occured",
                description: error.response?.data?.message || error.message,
                status:"error",
                duration:5000,
                isClosable:true,
                position:"bottom"
            });
            setRenameLoading(false);
            setGroupChatName("");
        }
    }

    const handleSearch = async (query) => {
        setSearch(query);
        if(!query) {
            return;
        }

        try {
            setLoading(true);
            const config = {
                headers : {
                    authorization: `Bearer ${user.token}`,
                }
            }
            const {data} = await axios.get(`${baseUrl}/api/user?search=${query}`,config);
            setLoading(false);
            setSearchResult(data);
        } catch (error) {
            setLoading(false);
            toast({
                title:"Error Occured",
                description:"Failed to load search results",
                status:"error",
                duration:5000,
                isClosable:true,
                position:"bottom-left"
            });
        }

    }
    return (
        <>
          <IconButton display={{base:"flex"}} bg="#3C3D37" color="#ECDFCC" _hover={{ bg: "#697565" }} icon={<GrView/>} onClick={onOpen}/>
    
          <Modal isOpen={isOpen} onClose={onClose} isCentered>
            <ModalOverlay />
            <ModalContent bg={"#1E201E"} color={"#ECDFCC"} borderWidth={"1px"} borderColor={"#3C3D37"}>
            <ModalHeader fontSize={"32px"} display={"flex"} justifyContent={"center"}>{ selectedChat.chatName }</ModalHeader>
            <ModalCloseButton />
            <ModalBody>
                <Box width={'100%'} display={"flex"} flexWrap={"wrap"} pb={3}>
                    {
                        selectedChat.users.map((u) => (
                            <UserBadgeItem key={u._id} user={u} handleFunction={() => handleRemove(u)}></UserBadgeItem>
                        ))
                    }
                </Box>
                <FormControl display={"flex"}>
                    <Input 
                        placeholder='Group Name'
                        mb={3}
                        bg={"#3C3D37"}
                        borderColor={"#697565"}
                        _placeholder={{ color: "gray.400" }}
                        value={groupChatName}
                        onChange={(e) => setGroupChatName(e.target.value)}
                    />
                    <Button
                        variant={"solid"}
                        colorScheme='teal'
                        ml={1}
                        isLoading={renameLoading}
                        onClick={handleRename}
                    >
                        Update
                    </Button>
                </FormControl>
                <FormControl>
                    <Input 
                        placeholder='Add Users'
                        mb={2}
                        bg={"#3C3D37"}
                        borderColor={"#697565"}
                        _placeholder={{ color: "gray.400" }}
                        onChange={(e) => handleSearch(e.target.value)}
                    />
                </FormControl>
                {loading ? <div>Loading ...</div> : (
                    searchResult?.slice(0,4).map((user) => <UserListItem key={user._id} user={user} handleFunction={()=> handleAddUser(user)} />)
                )}
            </ModalBody>

            <ModalFooter>
                <Button colorScheme='red' mr={3} onClick={() => handleRemove(user)}>
                    Leave Group
                </Button>
            </ModalFooter>
            </ModalContent>
      </Modal>
        </>
      );
}

export default UpdateGroupChatModel
