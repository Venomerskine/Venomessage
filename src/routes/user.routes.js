import express from "express";
import { createUser, loginUser, getUser } from "../controllers/userController.js";

const router = express.Router();

router.post("/createUser", createUser);
router.post("/loginUser", loginUser);
router.get("/getUser", getUser);

export default router;