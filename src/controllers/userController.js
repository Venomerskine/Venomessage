import bcrypt from "bcrypt";
import prisma from "../lib/prisma.js"
import jwt from "jsonwebtoken";

export const createUser = async (req, res) => {
    try {
        const {username, names, phone, profilePic, password} = req.body
        if(!username || !names ||  !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        };

        const existingUser = await prisma.user.findUnique({
            where: {
                username
            }
        });

        if(existingUser) {
            return res.status(409).json({
                message: "An account with this username already exists"
            });
        };

        const passwordHash = await bcrypt.hash(password, 12)

        const user = await prisma.user.create({
            data: {
                username,
                names,
                phone,
                profilePic,
                passwordHash
            },
        })

        const token = jwt.sign(
            {sub: user.id},
            process.env.JWT_SECRET,
            {expiresIn: "1d"}
        );

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 24 * 60 * 60 * 1000,
        })

        return res.status(201).json({
            message: "Account created successfully",
            user: {
                id: user.id,
                username: user.username,
                names: user.names,
                phone: user.phone,
                profilePic: user.profilePic,
                createdAt: user.createdAt
            }
        })

    } catch (err) {
        console.error("Error creating user: ", err)

        if(err.code === "P2002") {
            return res.status(409).json({
                message: "An account with these details already exists"
            });
        };

        return res.status(500).json({
            message: "Account creation failed"
        });
    };
};

export const loginUser = async (req, res) => {
    try {
        const {username, password} = req.body
        if(!username || !password) {
            return res.status(400).json({
                message: "username and password are required"
            });
        };

        const user = await prisma.user.findUnique({
            where: {
                username
            }
        });

        if(!user) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        };

        const isPasswordValid = await bcrypt.compare(password, user.passwordHash)

        if(!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid username or password"
            });
        };

        if (!user.isActive) {
            return res.status(403).json({
                message: "This account has been deactivated"
            });
        }

        const token = jwt.sign(
            {sub: user.id},
            process.env.JWT_SECRET,
            {expiresIn: "1d"}
        );

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 24 * 60 * 60 * 1000,
        })

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: user.id,
                username: user.username,
                names: user.names,
                phone: user.phone,
                profilePic: user.profilePic,
                createdAt: user.createdAt
            }
        })
    } catch (err) {
        console.error("Error logging in user: ", err)
        return res.status(500).json({
            success: false,
            message: "an internal server error occured, Login failed"
        });
    }
}

export const getUser = async (req, res) => {
    try {
        const userId = req.userId;

        const user = await prisma.user.findUnique({
            where: {
                id: userId
            }
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "User retrieved successfully",
            user: {
                id: user.id,
                username: user.username,
                names: user.names,
                phone: user.phone,
                profilePic: user.profilePic,
                createdAt: user.createdAt
            }
        });
    } catch (err) {
        console.error("Error retrieving user: ", err);
        return res.status(500).json({
            success: false,
            message: "An internal server error occurred, could not retrieve user"
        });
    }
}

export const updateUser = async (req, res) => {
    try {
        const userId = req.userId;
        const { username, names, phone, profilePic } = req.body;
        
        if (!username && !names && !phone && !profilePic) {
            return res.status(400).json({
                success: false,
                message: "At least one field (username, names, phone, profilePic) must be provided for update"
            });
        }

        const existingUser = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const updatedData = {};
        if (username) updatedData.username = username;
        if (names) updatedData.names = names;
        if (phone !== undefined) updatedData.phone = phone;
        if (profilePic !== undefined) updatedData.profilePic = profilePic;

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updatedData
        });

        return res.status(200).json({
            success: true,
            message: "User updated successfully",
            user: {
                id: updatedUser.id,
                username: updatedUser.username,
                names: updatedUser.names,
                phone: updatedUser.phone,
                profilePic: updatedUser.profilePic,
                createdAt: updatedUser.createdAt
            }
        });
    }

    catch (err) {
        console.error("Error updating user: ", err);

        if (err.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "An account with this username already exists"
            });
        }

        return res.status(500).json({
            success: false,
            message: "An internal server error occurred, could not update user"
        });
    }
}

export const logoutUser = (req, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict"
        });

        return res.status(200).json({
            success: true,
            message: "Logout successful"
        });
    } catch (err) {
        console.error("Error logging out user: ", err);
        return res.status(500).json({
            success: false,
            message: "An internal server error occurred, could not log out user"
        });
    }
}

export const deleteUser = async (req, res) => {
    try {
        const userId = req.userId;

        const existingUser = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!existingUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        await prisma.user.delete({
            where: { id: userId }
        });

        return res.status(200).json({
            success: true,
            message: "User deleted successfully"
        });
    } catch (err) {
        console.error("Error deleting user: ", err);
        return res.status(500).json({
            success: false,
            message: "An internal server error occurred, could not delete user"
        });
    }
}

export const deactivateUser = async (req, res) => {
    try {
        const userId = req.userId;

        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        if (!user.isActive) {
            return res.status(400).json({
                success: false,
                message: "User account is already deactivated"
            });
        }

        await prisma.user.update({
            where: { id: userId },
            data: {
                isActive: false,
                deletedAt: new Date()
            }
        });

        res.clearCookie("token")

        return res.status(200).json({
            success: true,
            message: "User account deactivated successfully"
        });
    } catch (err) {
        console.error("Error deactivating user: ", err);

        return res.status(500).json({
            success: false,
            message: "An internal server error occurred, could not deactivate user"
        });

    }
}