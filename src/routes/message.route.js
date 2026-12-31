import express from "express";
import { createMessage, updateMessage } from "../controllers/messageContoller.js";

const router = express.Router();

router.post("/sendMessage", createMessage);
router.put("/updateMessage/:conversationId/messages/:messageId", updateMessage);

export default router;