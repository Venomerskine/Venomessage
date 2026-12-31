import express from "express";
import { createUser, loginUser, getUser, updateUser, deleteUser, logoutUser } from "../controllers/userController.js";

const router = express.Router();

router.post("/createUser", createUser);
router.post("/loginUser", loginUser);
router.get("/getUser", getUser);
router.put("/updateUser", updateUser);
router.delete("/deleteUser", deleteUser);
router.post("/logoutUser", logoutUser);

export default router;