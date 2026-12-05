const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { sendMessage, allMessages, editMessage, deleteMessage, reactToMessage, markMessagesAsRead } = require('../controllers/messageControllers')

const router = express.Router();

router.route('/').post(protect,sendMessage);

router.route('/:chatId').get(protect,allMessages);
router.route('/:chatId/read').put(protect,markMessagesAsRead);
router.route('/:messageId').put(protect,editMessage).delete(protect,deleteMessage);
router.route('/:messageId/react').put(protect,reactToMessage);

module.exports = router