import jwt from 'jsonwebtoken'

const adminAuth = async (req,res,next) => {
    try {
        const { token } = req.headers
        if (!token) {           
            return res.status(401).json({success:false,message:"Not authorized. Please log in again."})
        }
        const tokenDecode = jwt.verify(token,process.env.JWT_SECRET);
        if (
            !tokenDecode ||
            typeof tokenDecode !== "object" ||
            tokenDecode.role !== "admin" ||
            !Number.isFinite(tokenDecode.exp)
        ) {
            return res.status(401).json({success:false,message:"Invalid or expired session. Please log in again."})
        }
        next()
    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or expired session. Please log in again."})
    }
}

export default adminAuth