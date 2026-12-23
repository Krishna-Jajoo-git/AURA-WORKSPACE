import express from 'express';
import { generateResponse } from '../controllers/vault/generateResponse.js';
import { analyzeCode } from '../controllers/vault/analyzeCode.js';
import { getUserChats } from '../controllers/vault/getUserChats.js';
import { createNewChat } from '../controllers/vault/createNewChat.js';
import { getChatMessages } from '../controllers/vault/getChatMessages.js';
import { sendVaultMessage } from '../controllers/vault/sendVaultMessage.js';
import { updateChatTitle } from '../controllers/vault/updateChatTitle.js';
import { togglePinChat } from '../controllers/vault/togglePinChat.js';
import { deleteChat } from '../controllers/vault/deleteChat.js';
import { searchVaultMessages } from '../controllers/vault/searchVaultMessages.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Enforce authentication across all vault endpoints
router.use(requireAuth);

router.post('/generate', generateResponse);
router.post('/analyze', analyzeCode);
router.get('/chats', getUserChats);
router.get('/search', searchVaultMessages);
router.post('/chats', createNewChat);
router.get('/chats/:chatId/messages', getChatMessages);
router.post('/chats/:chatId/messages', sendVaultMessage);
router.post('/message', sendVaultMessage);
router.patch('/chats/:chatId/title', updateChatTitle);
router.patch('/chats/:chatId/pin', togglePinChat);
router.delete('/chats/:chatId', deleteChat);

export default router;
