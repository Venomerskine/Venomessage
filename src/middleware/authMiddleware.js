import jwt from "jsonwebtoken";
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

        req.userId = Number(decoded.sub);

        next();

    } catch (err) {
        return res.status(401).json({
            success: false,
            message: "Invalid token, authorization denied"
        });
    }
}
