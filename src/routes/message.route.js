import express from "express";
import { createMessage, updateMessage, createDirectConversation } from "../controllers/messageContoller.js";

const router = express.Router();

router.post("/sendMessage", createMessage);
router.put("/updateMessage/:conversationId/messages/:messageId", updateMessage);
router.post("/createDirectConversation", createDirectConversation);

export default router;