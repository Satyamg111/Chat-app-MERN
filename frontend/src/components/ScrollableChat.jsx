import React, { useRef, useState } from 'react'
import { isLastMessage, isSameSender, isSameSenderMargin } from '../config/ChatLogics';
import {
  Avatar,
  Box,
  Button,
  HStack,
  IconButton,
  Image,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Text,
  Tooltip,
} from '@chakra-ui/react';
import {
  IoArrowUndoOutline,
  IoCreateOutline,
  IoDocumentOutline,
  IoDownloadOutline,
  IoEyeOutline,
  IoHappyOutline,
  IoTrashOutline,
} from 'react-icons/io5';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢'];
import ScrollableFeed from 'react-scrollable-feed';
import {ChatState} from '../context/ChatProvider'

const handleDownloadFile = async (url, fileName) => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName || 'attachment';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
};

const isPdfFile = (media) =>
  media?.fileName?.toLowerCase().endsWith('.pdf') ||
  media?.mediaUrl?.toLowerCase().includes('.pdf');

const isVideoFile = (media) =>
  /\.(mp4|webm|ogg|mov)$/i.test(media?.fileName || media?.mediaUrl || '');

const isAudioFile = (media) =>
  /\.(mp3|wav|ogg|m4a)$/i.test(media?.fileName || media?.mediaUrl || '');

const formatMessageTime = (dateString) => {
  if (!dateString) return '';
  return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDateDivider = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

const groupReactions = (reactions = []) => {
  const counts = {};
  reactions.forEach((r) => {
    if (!counts[r.emoji]) {
      counts[r.emoji] = { emoji: r.emoji, count: 0, users: [] };
    }
    counts[r.emoji].count += 1;
    counts[r.emoji].users.push(r.user?._id || r.user);
  });
  return Object.values(counts);
};

const ScrolableChat = ({ messages, onReply, onEditMessage, onDeleteMessage, onReactMessage }) => {
  const { user } = ChatState();
  const [previewMedia, setPreviewMedia] = useState(null);
  const [hoveredMsgId, setHoveredMsgId] = useState(null);
  const [openReactionMsgId, setOpenReactionMsgId] = useState(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const messageRefs = useRef({});

  const scrollToMessage = (targetId) => {
    if (!targetId) return;
    const el = messageRefs.current[targetId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMsgId(targetId);
      setTimeout(() => {
        setHighlightedMsgId((prev) => (prev === targetId ? null : prev));
      }, 1500);
    }
  };

  const startEdit = (msg) => {
    setEditingId(msg._id);
    setEditText(msg.content || '');
  };

  const saveEdit = async (msgId) => {
    if (!editText.trim()) return;
    await onEditMessage?.(msgId, editText.trim());
    setEditingId(null);
    setEditText('');
  };

  return (
    <>
    <ScrollableFeed>
      {messages && messages.map((m,i) => {
        const currentDate = m.createdAt ? new Date(m.createdAt).toDateString() : null;
        const prevDate = i > 0 && messages[i - 1].createdAt ? new Date(messages[i - 1].createdAt).toDateString() : null;
        const showDateDivider = currentDate && currentDate !== prevDate;

        return (
        <React.Fragment key={m._id}>
          {showDateDivider && (
            <Box display="flex" justifyContent="center" my={3}>
              <Text
                fontSize="xs"
                bg="#1E201E"
                color="#ECDFCC"
                px={3}
                py={1}
                borderRadius="full"
                opacity={0.85}
              >
                {formatDateDivider(m.createdAt)}
              </Text>
            </Box>
          )}
          <div
            ref={(el) => {
              if (el) messageRefs.current[m._id] = el;
              else delete messageRefs.current[m._id];
            }}
            style={{ display: 'flex', alignItems: 'flex-end' }}
            onMouseEnter={() => setHoveredMsgId(m._id)}
            onMouseLeave={() => setHoveredMsgId(null)}
          >
          {
            (isSameSender(messages,m,i,user._id) ||
            isLastMessage(messages,i,user._id)) &&
            (
              <Tooltip
                label={m.sender.name}
                placement={'bottom-start'}
                hasArrow
              >
                <Avatar
                  mt={'7px'}
                  mr={1}
                  size={'sm'}
                  cursor={'pointer'}
                  name={m.sender.name}
                  src={m.sender.pic}
                  alt={m.sender.name}
                />
              </Tooltip>
            )}
            <Box
              display="flex"
              flexDir="column"
              maxWidth="75%"
              marginLeft={isSameSenderMargin(messages, m, i, user._id)}
              marginTop="3px"
            >
            <Box
              position="relative"
              transition="box-shadow 0.3s ease"
              boxShadow={
                highlightedMsgId === m._id
                  ? "0 0 0 2px #38B2AC, 0 0 12px rgba(56, 178, 172, 0.6)"
                  : "none"
              }
              style={{
                backgroundColor: `${m.sender._id === user._id ? "#BEE3F8" : "#B9F5D0"}`,
                color: "#1E201E",
                borderRadius: `${m.sender._id === user._id ? "14px 0 14px 14px" : "0 14px 14px 14px"}`,
                padding: "6px 14px",
              }}
            >
              {(hoveredMsgId === m._id || openReactionMsgId === m._id) && !m.isDeleted && editingId !== m._id && (
                <HStack
                  spacing={0.5}
                  position="absolute"
                  top="-14px"
                  right={m.sender._id === user._id ? "4px" : "auto"}
                  left={m.sender._id !== user._id ? "4px" : "auto"}
                  bg="#1E201E"
                  border="1px solid #697565"
                  borderRadius="full"
                  px={1}
                  py={0.5}
                  zIndex={10}
                  boxShadow="sm"
                >
                  <Popover
                    placement="top"
                    isLazy
                    isOpen={openReactionMsgId === m._id}
                    onOpen={() => setOpenReactionMsgId(m._id)}
                    onClose={() => setOpenReactionMsgId(null)}
                  >
                    <PopoverTrigger>
                      <IconButton
                        size="xs"
                        variant="ghost"
                        color="#ECDFCC"
                        _hover={{ bg: "#3C3D37" }}
                        aria-label="React"
                        icon={<IoHappyOutline />}
                        onClick={() =>
                          setOpenReactionMsgId((prev) => (prev === m._id ? null : m._id))
                        }
                      />
                    </PopoverTrigger>
                    <PopoverContent w="auto" bg="#1E201E" borderColor="#697565">
                      <PopoverBody p={1}>
                        <HStack spacing={1}>
                          {QUICK_REACTIONS.map((emoji) => (
                            <Button
                              key={emoji}
                              size="xs"
                              variant="ghost"
                              _hover={{ bg: "#3C3D37" }}
                              onClick={() => {
                                onReactMessage?.(m._id, emoji);
                                setOpenReactionMsgId(null);
                              }}
                            >
                              {emoji}
                            </Button>
                          ))}
                        </HStack>
                      </PopoverBody>
                    </PopoverContent>
                  </Popover>
                  <IconButton
                    size="xs"
                    variant="ghost"
                    color="#ECDFCC"
                    _hover={{ bg: "#3C3D37" }}
                    aria-label="Reply"
                    icon={<IoArrowUndoOutline />}
                    onClick={() => onReply?.(m)}
                  />
                  {m.sender._id === user._id && m.content && (
                    <IconButton
                      size="xs"
                      variant="ghost"
                      color="#ECDFCC"
                      _hover={{ bg: "#3C3D37" }}
                      aria-label="Edit"
                      icon={<IoCreateOutline />}
                      onClick={() => startEdit(m)}
                    />
                  )}
                  {m.sender._id === user._id && (
                    <IconButton
                      size="xs"
                      variant="ghost"
                      color="red.300"
                      _hover={{ bg: "#3C3D37" }}
                      aria-label="Delete"
                      icon={<IoTrashOutline />}
                      onClick={() => onDeleteMessage?.(m._id)}
                    />
                  )}
                </HStack>
              )}

              {m.replyTo && !m.isDeleted && (
                <Box
                  bg="rgba(30, 32, 30, 0.1)"
                  borderLeft="3px solid #38B2AC"
                  px={2}
                  py={1}
                  mb={1.5}
                  borderRadius="sm"
                  cursor="pointer"
                  _hover={{ opacity: 0.85 }}
                  onClick={() => scrollToMessage(m.replyTo?._id || m.replyTo)}
                >
                  <Text fontSize="11px" fontWeight={700} color="#1E201E">
                    {m.replyTo.sender?.name || "User"}
                  </Text>
                  <Text fontSize="11px" color="gray.700" isTruncated maxW="240px">
                    {m.replyTo.isDeleted
                      ? "This message was deleted"
                      : m.replyTo.content || (m.replyTo.mediaType === "image" ? "📷 Image" : `📎 ${m.replyTo.fileName || "File"}`)}
                  </Text>
                </Box>
              )}

              {!m.isDeleted && m.mediaUrl && m.mediaType === "image" && (
                <Box position="relative" mb={m.content ? 2 : 0}>
                  <Image
                    src={m.mediaUrl}
                    alt={m.fileName || "attachment"}
                    maxH="220px"
                    borderRadius="md"
                    cursor="pointer"
                    onClick={() => setPreviewMedia(m)}
                  />
                </Box>
              )}
              {!m.isDeleted && m.mediaUrl && m.mediaType !== "image" && (
                <HStack
                  spacing={2}
                  p={2}
                  mb={m.content ? 2 : 0}
                  bg="rgba(30, 32, 30, 0.08)"
                  borderRadius="md"
                  justify="space-between"
                >
                  <HStack spacing={2} minW={0}>
                    <IoDocumentOutline size={20} style={{ flexShrink: 0 }} />
                    <Text fontSize="sm" fontWeight={600} isTruncated maxW="180px">
                      {m.fileName || "Attachment"}
                    </Text>
                  </HStack>
                  <HStack spacing={1} flexShrink={0}>
                    <IconButton
                      size="xs"
                      aria-label="Preview file"
                      icon={<IoEyeOutline />}
                      onClick={() => setPreviewMedia(m)}
                    />
                    <IconButton
                      size="xs"
                      aria-label="Download file"
                      icon={<IoDownloadOutline />}
                      onClick={() => handleDownloadFile(m.mediaUrl, m.fileName)}
                    />
                  </HStack>
                </HStack>
              )}
              {editingId === m._id ? (
                <HStack spacing={1} mt={1}>
                  <Input
                    size="xs"
                    bg="white"
                    color="#1E201E"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEdit(m._id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    autoFocus
                  />
                  <Button size="xs" colorScheme="teal" onClick={() => saveEdit(m._id)}>
                    Save
                  </Button>
                  <Button size="xs" variant="ghost" onClick={() => setEditingId(null)}>
                    Cancel
                  </Button>
                </HStack>
              ) : (
                m.content && (
                  <Text
                    as="span"
                    fontStyle={m.isDeleted ? "italic" : "normal"}
                    opacity={m.isDeleted ? 0.7 : 1}
                  >
                    {m.content}
                  </Text>
                )
              )}
              {m.createdAt && (
                <Text fontSize="10px" color="gray.600" textAlign="right" mt={0.5}>
                  {m.isEdited && !m.isDeleted ? "(edited) · " : ""}
                  {formatMessageTime(m.createdAt)}
                  {m.sender._id === user._id && !m.isDeleted && (
                    <Text
                      as="span"
                      ml={1}
                      fontWeight={700}
                      color={
                        (m.readBy || []).some((id) => (id?._id || id) !== user._id)
                          ? "#2B6CB0"
                          : "gray.600"
                      }
                    >
                      {(m.readBy || []).some((id) => (id?._id || id) !== user._id) ? "✓✓" : "✓"}
                    </Text>
                  )}
                </Text>
              )}
            </Box>
            {m.reactions && m.reactions.length > 0 && !m.isDeleted && (
              <HStack spacing={1} mt={1} flexWrap="wrap">
                {groupReactions(m.reactions).map((r) => {
                  const reactedByMe = r.users.includes(user._id);
                  return (
                    <Box
                      key={r.emoji}
                      as="button"
                      onClick={() => onReactMessage?.(m._id, r.emoji)}
                      bg={reactedByMe ? "#38B2AC" : "#1E201E"}
                      color="#ECDFCC"
                      border="1px solid"
                      borderColor={reactedByMe ? "#38B2AC" : "#697565"}
                      borderRadius="full"
                      px={2}
                      py={0.5}
                      fontSize="xs"
                      lineHeight="1.2"
                    >
                      {r.emoji} {r.count > 1 ? r.count : ""}
                    </Box>
                  );
                })}
              </HStack>
            )}
            </Box>
          </div>
        </React.Fragment>
        );
      })}
    </ScrollableFeed>

    <Modal isOpen={Boolean(previewMedia)} onClose={() => setPreviewMedia(null)} size="xl" isCentered>
      <ModalOverlay />
      <ModalContent bg="#1E201E" color="#ECDFCC" borderWidth="1px" borderColor="#3C3D37">
        <ModalHeader pr={10} isTruncated>
          {previewMedia?.fileName || "Attachment Preview"}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody display="flex" justifyContent="center" alignItems="center" minH="260px">
          {previewMedia?.mediaType === "image" && (
            <Image
              src={previewMedia.mediaUrl}
              alt={previewMedia.fileName || "attachment"}
              maxH="65vh"
              borderRadius="md"
              objectFit="contain"
            />
          )}
          {previewMedia && previewMedia.mediaType !== "image" && isPdfFile(previewMedia) && (
            <iframe
              src={previewMedia.mediaUrl}
              title={previewMedia.fileName || "PDF Preview"}
              style={{ width: "100%", height: "65vh", border: "none", borderRadius: "6px" }}
            />
          )}
          {previewMedia && previewMedia.mediaType !== "image" && isVideoFile(previewMedia) && (
            <video src={previewMedia.mediaUrl} controls style={{ maxHeight: "65vh", width: "100%" }} />
          )}
          {previewMedia && previewMedia.mediaType !== "image" && isAudioFile(previewMedia) && (
            <audio src={previewMedia.mediaUrl} controls style={{ width: "100%" }} />
          )}
          {previewMedia &&
            previewMedia.mediaType !== "image" &&
            !isPdfFile(previewMedia) &&
            !isVideoFile(previewMedia) &&
            !isAudioFile(previewMedia) && (
              <Box textAlign="center" p={6} bg="#3C3D37" borderRadius="lg" w="100%">
                <IoDocumentOutline size={48} style={{ margin: "0 auto 12px" }} />
                <Text fontWeight={600} mb={1}>
                  {previewMedia.fileName || "Attachment"}
                </Text>
                <Text fontSize="sm" color="gray.300">
                  Preview is not available for this file type. Use Download below to save it.
                </Text>
              </Box>
            )}
        </ModalBody>
        <ModalFooter gap={2}>
          <Button
            leftIcon={<IoDownloadOutline />}
            bg="#38B2AC"
            color="white"
            _hover={{ bg: "#2C9A94" }}
            onClick={() => handleDownloadFile(previewMedia.mediaUrl, previewMedia.fileName)}
          >
            Download
          </Button>
          <Button variant="ghost" color="#ECDFCC" onClick={() => setPreviewMedia(null)}>
            Close
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
    </>
  );
}

export default ScrolableChat;
