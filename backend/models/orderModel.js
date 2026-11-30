import mongoose from "mongoose";

export const ORDER_STATUSES = [
    "Order Placed",
    "Packing",
    "Shipped",
    "Out for Delivery",
    "Delivered",
];

const orderSchema = new mongoose.Schema({
    userId: {type: String, required: true},
    items: {type: Array, required: true},
    amount: {type: Number, required: true},
    address: {type: Object, required: true},
    status: {type: String, enum: ORDER_STATUSES, required: true, default: "Order Placed"},
    paymentMethod: {type: String, required: true},
    payment: {type: Boolean, required: true, default: false},
    date: {type: Number, required: true},
})

const orderModel = mongoose.model.order || mongoose.model("order", orderSchema);

export default orderModel;