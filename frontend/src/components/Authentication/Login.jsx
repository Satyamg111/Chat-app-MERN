import { VStack } from '@chakra-ui/react';
import { Button } from '@chakra-ui/button'
import { Input, InputGroup,InputRightElement } from '@chakra-ui/input';
import { FormControl, FormLabel } from '@chakra-ui/form-control';
import React, { useState } from 'react'
import { useToast } from '@chakra-ui/react'
import axios from 'axios';
import { useHistory } from 'react-router-dom';
import {baseUrl} from "../../url/BaseUrl";
import { ChatState } from '../../context/ChatProvider';
const Login = () => {
    const [show, setShow] = useState(false);
    const [email,setEmail] = useState("");
    const [password,setPassword] = useState("");
    const history = useHistory();
    const toast = useToast();
    const [loading, setLoading] = useState(false);
    const { setUser } = ChatState();
    const handelOnClickShow = () => setShow(!show);

    const submitHandler = async() => {
        setLoading(true);
        if(!email || !password) {
            toast({
                title: 'Please fill all the fields',
                status: 'warning',
                duration: 5000,
                isClosable: true,
                position:"bottom",
              });
              setLoading(false);
              return;
        }
        try {
            const config = {
                headers: {
                    "Content-type" : "application/json",
                }
            } 
            const {data} = await axios.post(
                // "http://localhost:5000/api/user/login",
                `${baseUrl}/api/user/login`,
                {email,password}, 
                config
            );  
            toast({
                title: 'Login Successful',
                status: 'success',
                duration: 5000,
                isClosable: true,
                position:"bottom",
            });
            localStorage.setItem("userInfo", JSON.stringify(data));
            setUser(data);
            history.push("/chats");
            setLoading(false);
        } 
        catch (error) {
            toast({
                title: 'Login failed',
                status: 'error',
                description: error.message,
                duration: 5000,
                isClosable: true,
                position:"bottom",
            });
            setLoading(false);
        }
    }
    return (
        <VStack spacing="5px">
            <FormControl id='email' isRequired>
                <FormLabel color={"#ECDFCC"}>Email</FormLabel>
                <Input
                    placeholder='Enter your email'
                    bg={"#1E201E"}
                    color={"#ECDFCC"}
                    borderColor={"#697565"}
                    _placeholder={{ color: "gray.400" }}
                    value={email}
                    onChange={(e)=>setEmail(e.target.value)}
                />
            </FormControl>
            <FormControl id='password' isRequired>
                <FormLabel color={"#ECDFCC"}>Password</FormLabel>
                <InputGroup>
                    <Input
                        type={show ? 'text': 'password'}
                        placeholder='Enter password'
                        bg={"#1E201E"}
                        color={"#ECDFCC"}
                        borderColor={"#697565"}
                        _placeholder={{ color: "gray.400" }}
                        value={password}
                        onChange={(e)=>setPassword(e.target.value)}
                    />
                    <InputRightElement width="4.5rem">
                        <Button h="1.75rem" size="sm" onClick={handelOnClickShow}>
                            { show ? "Hide" : "Show"}
                        </Button>
                    </InputRightElement>
                </InputGroup>
            </FormControl>
            <Button
                colorScheme='blue'
                width="100%"
                style={{marginTop:15}}
                onClick={submitHandler}
                isLoading = {loading}
            >Login</Button>
            <Button
                variant="solid"
                colorScheme='red'
                width="100%"
                style={{marginTop:15}}
                onClick={()=>{
                    setEmail("guest@example.com")
                    setPassword("123456")
                }}
            >Get Guest User Credientials</Button>
        </VStack>
      )
}

export default Login;
