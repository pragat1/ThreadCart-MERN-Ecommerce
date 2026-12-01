import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    userId: {type: String, required: true},
    items: {type: Array, required: true},
    amount: {type: Number, required: true},
    address: {type: Object, required: true},
    status: {
        type: String,
        required: true,
        enum: ["Order Placed", "Packing", "Shipping", "Out for delivery", "Delivered"],
        default: "Order Placed"
    },
    paymentMethod: {type: String, required: true},
    payment: {type: Boolean, required: true, default: false},
    paymentStatus: {
        type: String,
        enum: ["pending", "failed", "paid"],
        default: "pending",
    },
    checkoutId: {type: String},
    razorpayOrderId: {type: String},
    date: {type: Number, required: true},
})

orderSchema.index({ checkoutId: 1 }, { unique: true, sparse: true });
orderSchema.index({ razorpayOrderId: 1 }, { unique: true, sparse: true });

const orderModel = mongoose.model.order || mongoose.model("order", orderSchema);

export default orderModel;