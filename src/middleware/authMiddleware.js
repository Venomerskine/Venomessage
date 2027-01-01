import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";
export const authenticateToken = async (req, res, next) => {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "No token provided, authorization denied"
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await prisma.user.findUnique({
            where: {
                id: Number(decoded.sub)
            },
            select: {
                id: true,
                username: true,
                isActive: true
            }
        });

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "Account is inactive or does not exist"
            });
        }

        req.userId = Number(decoded.sub);

        next();

    } catch (err) {
        return res.status(401).json({
            success: false,
            message: "Invalid token, authorization denied"
        });
    }
}
