import jwt from 'jsonwebtoken';

const authUser = async (req, res, next) => {
    const { token } = req.headers;

    if (!token) {
        return res.status(401).json({ success: false, message: "Not authorized. Please log in again." });
    }
    try {
        const tokenDecode = jwt.verify(token, process.env.JWT_SECRET);
        if (
            !tokenDecode ||
            typeof tokenDecode !== "object" ||
            !tokenDecode.id ||
            !Number.isFinite(tokenDecode.exp)
        ) {
            return res.status(401).json({ success: false, message: "Invalid or expired session. Please log in again." });
        }
        req.body = req.body || {};
        req.body.userId = tokenDecode.id;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or expired session. Please log in again." });
    }
    
}

export default authUser;