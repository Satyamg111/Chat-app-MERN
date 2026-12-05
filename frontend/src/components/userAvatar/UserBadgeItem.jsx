import { Box, CloseButton, flexbox } from '@chakra-ui/react'
import React from 'react'
import { IoMdCloseCircleOutline } from 'react-icons/io';

const UserBadgeItem = ({ user, handleFunction }) => {
  return (
      <Box
          display={"inline-flex"}
          alignItems={"center"}
          gap={1}
          px={2}
          py={1}
          borderRadius={"lg"}
          m={1}
          mb={2}
          fontSize={12}
          backgroundColor={"#38B2AC"}
          color={"white"}
          cursor={"pointer"}
          onClick={handleFunction}
      >{user.name}
      <IoMdCloseCircleOutline/>
      </Box>
  )
}

export default UserBadgeItem;
