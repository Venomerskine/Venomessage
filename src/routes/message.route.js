import express from "express";
import { createMessage, updateMessage, createDirectConversation } from "../controllers/messageContoller.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/sendMessage", authenticateToken, createMessage);
router.put("/updateMessage/:conversationId/messages/:messageId", authenticateToken, updateMessage);
router.post("/createDirectConversation", authenticateToken, createDirectConversation);

export default router;