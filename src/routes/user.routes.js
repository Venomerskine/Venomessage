import express from "express";
import { createUser, loginUser, getUser, updateUser, deleteUser, logoutUser } from "../controllers/userController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/createUser", createUser);
router.post("/loginUser", loginUser);
router.get("/getUser", authenticateToken, getUser);
router.put("/updateUser", authenticateToken, updateUser);
router.delete("/deleteUser", authenticateToken, deleteUser);
router.post("/logoutUser", authenticateToken, logoutUser);

export default router;