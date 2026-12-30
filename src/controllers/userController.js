import bcrypt from "bcrypt";
import prisma from "../lib/prisma.js"
import jwt from "jsonwebtoken";

export const createUser = async (req, res) => {
    try {
        const {username, names, email, phone, profilePic, password} = req.body
        if(!username || !names || !email || !phone || !profilePic || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        };

        const existingUser = await prisma.user.findUnique({
            where: {
                email
            }
        });

        if(existingUser) {
            return res.status(409).json({
                message: "An account with this email already exists"
            });
        };

        const passwordHash = await bcrypt.hash(password, 12)

        const user = await prisma.user.create({
            data: {
                username,
                names,
                email,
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
                email: user.email,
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