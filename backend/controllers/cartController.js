import userModel from "../models/userModel.js";

// Add product to user cart
const addToCart = async (req, res) => {
    try {
        const { userId, itemId, size } = req.body;
        const quantity = req.body.quantity === undefined ? 1 : Number(req.body.quantity);
        if (
            typeof itemId !== "string" ||
            typeof size !== "string" ||
            !size ||
            !Number.isInteger(quantity) ||
            quantity < 1
        ) {
            return res.status(400).json({ success: false, message: "A product, size, and positive quantity are required" });
        }

        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        const cartData = userData.cartData || {};

        if (cartData[itemId]) {
            if (cartData[itemId][size]) {
                cartData[itemId][size] += quantity;
            }
            else {
                cartData[itemId][size] = quantity;
            }
        } else {
            cartData[itemId] = {}
            cartData[itemId][size] = quantity;
        }
        await userModel.findByIdAndUpdate(userId, { cartData });
        res.json({ success: true, message: "Added To Cart" });

    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message });

    }
}

// Update to user cart
const updateCart = async (req, res) => {
    try {
        
        const { userId, itemId, size } = req.body;
        const quantity = Number(req.body.quantity);
        if (
            typeof itemId !== "string" ||
            typeof size !== "string" ||
            !size ||
            !Number.isInteger(quantity) ||
            quantity < 0
        ) {
            return res.status(400).json({ success: false, message: "A product, size, and non-negative quantity are required" });
        }

        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        const cartData = userData.cartData || {};

        if (quantity === 0) {
            if (cartData[itemId]) {
                delete cartData[itemId][size];
                if (Object.keys(cartData[itemId]).length === 0) delete cartData[itemId];
            }
        } else {
            if (!cartData[itemId]) cartData[itemId] = {};
            cartData[itemId][size] = quantity;
        }

        await userModel.findByIdAndUpdate(userId, { cartData });
        res.json({ success: true, message: "Cart Updated" });

    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message });
        
    }
}

// get user cart data
const getUserCart = async (req, res) => {
    try {
        const { userId } = req.body;

        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        let cartData = await userData.cartData;

        res.json({ success: true, cartData}); 
        
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message });
        
    }

}

const mergeGuestCart = async (req, res) => {
    try {
        const { userId } = req.body;
        const { items } = req.body;
        if (!Array.isArray(items)) {
            return res.status(400).json({ success: false, message: "Cart items must be an array" });
        }

        const userData = await userModel.findById(userId);
        if (!userData) {
            return res.status(404).json({ success: false, message: "User not found" });
        }
        const cartData = userData.cartData || {};

        for (const item of items) {
            if (
                typeof item.itemId !== "string" ||
                typeof item.size !== "string" ||
                !item.size ||
                !Number.isInteger(item.quantity) ||
                item.quantity < 1
            ) {
                return res.status(400).json({ success: false, message: "Each cart item must have a product, size, and positive quantity" });
            }
            if (!cartData[item.itemId]) cartData[item.itemId] = {};
            cartData[item.itemId][item.size] = (cartData[item.itemId][item.size] || 0) + item.quantity;
        }

        await userModel.findByIdAndUpdate(userId, { cartData });
        return res.json({ success: true, message: "Guest cart merged" });
    } catch (error) {
        console.error("Guest cart merge failed:", error.message);
        return res.status(500).json({ success: false, message: "Unable to merge your guest cart" });
    }
};

export { addToCart, updateCart, getUserCart, mergeGuestCart }