import bcrypt from "bcrypt";
import prisma from "../prisma/client.js";
import jwt from "jsonwebtoken";

export const creatUser = async (req, res) => {
    try {
        const {username, names, email, phone, profilePicture, password} = req.body

        const hashedPassword = await bcrypt.hash(password, 12)

        const user = await prisma.user.create({
            data: {
                username,
                names,
                email,
                phone,
                profilePicture,
                hashedPassword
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
            message: "Account created succesfully",
            user: {
                id: user.id,
                username: user.username,
                names: user.names,
                email: user.email,
                phone: user.phone,
                profilePicture: user.profilePicture,
                createdAt: user.createdAt
            }
        })

    } catch (err) {
        console.error("Error creating user: ", err)

        if(err.code === "p2002") {
            return res.status(409).json({
                message: "An account with these details already exits"
            });
        };

        return res.status(500).json({
            message: "Account creation failed"
        });
    };
};