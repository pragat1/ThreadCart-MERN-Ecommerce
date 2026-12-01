import mongoose from "mongoose";
import orderModel from "../models/orderModel.js";
import productModel from "../models/productModel.js";
import userModel from "../models/userModel.js";
import Razorpay from "razorpay";

const currency = "INR";
const deliveryFee = 40;
let razorpayInstance;

const getRazorpayInstance = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    return null;
  }

  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }

  return razorpayInstance;
};

const createRequestError = (message, status = 400) =>
  Object.assign(new Error(message), { status });

const validateCheckoutId = (checkoutId) => {
  if (
    typeof checkoutId !== "string" ||
    checkoutId.trim().length === 0 ||
    checkoutId.length > 128
  ) {
    throw createRequestError("Invalid checkout request. Please refresh and try again.");
  }
  return checkoutId.trim();
};

const prepareOrder = async ({ items, address, amount }) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw createRequestError("Your cart is empty.");
  }

  if (!address || typeof address !== "object" || Array.isArray(address)) {
    throw createRequestError("Please provide a delivery address.");
  }

  const requiredAddressFields = [
    "firstName",
    "lastName",
    "email",
    "street",
    "city",
    "state",
    "pinCode",
    "country",
    "phone",
  ];
  const normalizedAddress = {};

  for (const field of requiredAddressFields) {
    const value = address[field];
    if (value === undefined || value === null || String(value).trim() === "") {
      throw createRequestError(`Please provide your ${field}.`);
    }
    normalizedAddress[field] = String(value).trim();
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedAddress.email)) {
    throw createRequestError("Please provide a valid email address.");
  }

  const productIds = [];
  for (const item of items) {
    const productId = item?._id?.toString();
    if (!productId || !mongoose.isValidObjectId(productId)) {
      throw createRequestError("Your cart contains an invalid product. Please refresh it.");
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw createRequestError("Your cart contains an invalid quantity.");
    }
    if (typeof item.size !== "string" || !item.size.trim()) {
      throw createRequestError("Please select a size for every product.");
    }
    productIds.push(productId);
  }

  const products = await productModel.find({
    _id: { $in: [...new Set(productIds)] },
  });
  const productsById = new Map(products.map((product) => [product._id.toString(), product]));

  let subtotal = 0;
  const normalizedItems = items.map((item) => {
    const product = productsById.get(item._id.toString());
    if (!product) {
      throw createRequestError("A product in your cart is no longer available. Please refresh it.", 409);
    }
    if (!product.sizes.includes(item.size)) {
      throw createRequestError(`${product.name} is no longer available in size ${item.size}.`, 409);
    }

    subtotal += product.price * item.quantity;
    return {
      _id: product._id,
      name: product.name,
      price: product.price,
      image: product.image,
      size: item.size,
      quantity: item.quantity,
    };
  });

  const expectedAmount = Math.round((subtotal + deliveryFee) * 100) / 100;
  const submittedAmount = Number(amount);
  if (
    !Number.isFinite(submittedAmount) ||
    Math.round(submittedAmount * 100) !== Math.round(expectedAmount * 100)
  ) {
    throw createRequestError(
      "Product prices changed. Refresh your cart and review the updated total.",
      409
    );
  }

  return { items: normalizedItems, address: normalizedAddress, amount: expectedAmount };
};

const findExistingCheckout = (userId, checkoutId) => {
  if (!checkoutId) return null;
  return orderModel.findOne({ userId, checkoutId });
};

const clearUserCart = async (userId) => {
  await userModel.findByIdAndUpdate(userId, { cartData: {} });
};

const sendExistingRazorpayOrder = async (res, order) => {
  if (order.paymentMethod !== "Razorpay" || !order.razorpayOrderId) {
    return res.status(409).json({
      success: false,
      message: "This checkout is already being processed. Please try again shortly.",
    });
  }

  const paymentOrder = await getRazorpayInstance().orders.fetch(order.razorpayOrderId);
  return res.json({ success: true, order: paymentOrder });
};

const placeOrder = async (req, res) => {
  try {
    const { userId } = req.body;
    const checkoutId = validateCheckoutId(req.body.checkoutId);

    const existingOrder = await findExistingCheckout(userId, checkoutId);
    if (existingOrder) {
      if (existingOrder.paymentMethod !== "COD") {
        return res.status(409).json({
          success: false,
          message: "This checkout was already started with another payment method.",
        });
      }
      await clearUserCart(userId);
      return res.json({
        success: true,
        orderId: existingOrder._id,
        duplicate: true,
        message: "This order has already been placed.",
      });
    }

    const orderDetails = await prepareOrder(req.body);
    const newOrder = new orderModel({
      ...orderDetails,
      userId,
      checkoutId,
      paymentMethod: "COD",
      payment: false,
      paymentStatus: "pending",
      date: Date.now(),
    });

    try {
      await newOrder.save();
    } catch (error) {
      if (error.code === 11000 && checkoutId) {
        const duplicateOrder = await findExistingCheckout(userId, checkoutId);
        if (duplicateOrder?.paymentMethod === "COD") {
          await clearUserCart(userId);
          return res.json({
            success: true,
            orderId: duplicateOrder._id,
            duplicate: true,
            message: "This order has already been placed.",
          });
        }
        return res.status(409).json({
          success: false,
          message: "This checkout request has already been used.",
        });
      }
      throw error;
    }

    await clearUserCart(userId);
    return res.json({
      success: true,
      orderId: newOrder._id,
      message: "Order placed successfully.",
    });
  } catch (error) {
    console.error("Cash on Delivery order failed:", error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.status ? error.message : "Unable to place your order. Please try again.",
    });
  }
};

const placeOrderRazorpay = async (req, res) => {
  try {
    const paymentGateway = getRazorpayInstance();
    if (!paymentGateway) {
      return res.status(503).json({
        success: false,
        message: "Online payment is not configured. Please choose Cash on Delivery.",
      });
    }

    const { userId } = req.body;
    const checkoutId = validateCheckoutId(req.body.checkoutId);

    const existingOrder = await findExistingCheckout(userId, checkoutId);
    if (existingOrder) return sendExistingRazorpayOrder(res, existingOrder);

    const orderDetails = await prepareOrder(req.body);
    const newOrder = new orderModel({
      ...orderDetails,
      userId,
      checkoutId,
      paymentMethod: "Razorpay",
      payment: false,
      paymentStatus: "pending",
      date: Date.now(),
    });

    try {
      await newOrder.save();
    } catch (error) {
      if (error.code === 11000 && checkoutId) {
        const duplicateOrder = await findExistingCheckout(userId, checkoutId);
        if (duplicateOrder) return sendExistingRazorpayOrder(res, duplicateOrder);
        return res.status(409).json({
          success: false,
          message: "This checkout request has already been used.",
        });
      }
      throw error;
    }

    let paymentOrder;
    try {
      paymentOrder = await paymentGateway.orders.create({
        amount: Math.round(newOrder.amount * 100),
        currency,
        receipt: newOrder._id.toString(),
      });
    } catch (error) {
      await orderModel.findByIdAndDelete(newOrder._id);
      throw error;
    }

    newOrder.razorpayOrderId = paymentOrder.id;
    await newOrder.save();
    return res.json({ success: true, order: paymentOrder });
  } catch (error) {
    console.error("Razorpay order initialization failed:", error.message);
    return res.status(error.status || 500).json({
      success: false,
      message: error.status
        ? error.message
        : "Unable to initialize online payment. Please try again or choose Cash on Delivery.",
    });
  }
};

const verifyRazorpay = async (req, res) => {
  try {
    const { userId, razorpay_order_id: razorpayOrderId } = req.body;
    if (typeof razorpayOrderId !== "string" || !razorpayOrderId) {
      return res.status(400).json({ success: false, message: "Invalid payment order." });
    }

    const paymentGateway = getRazorpayInstance();
    if (!paymentGateway) {
      return res.status(503).json({
        success: false,
        message: "Online payment is not configured. Please choose Cash on Delivery.",
      });
    }

    const order = await orderModel.findOne({ userId, razorpayOrderId });
    if (!order) {
      return res.status(404).json({ success: false, message: "Payment order not found." });
    }

    const gatewayOrder = await paymentGateway.orders.fetch(razorpayOrderId);
    if (
      gatewayOrder.status !== "paid" ||
      gatewayOrder.receipt !== order._id.toString() ||
      gatewayOrder.amount !== Math.round(order.amount * 100) ||
      gatewayOrder.currency?.toUpperCase() !== currency
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment could not be verified. Please contact support if money was deducted.",
      });
    }

    if (!order.payment) {
      const updatedOrder = await orderModel.findOneAndUpdate(
        { _id: order._id, payment: false },
        { payment: true, paymentStatus: "paid" },
        { new: true }
      );
      if (!updatedOrder) {
        const latestOrder = await orderModel.findById(order._id);
        if (!latestOrder?.payment) {
          return res.status(409).json({
            success: false,
            message: "Payment is already being verified. Please check your orders.",
          });
        }
      }
      await clearUserCart(userId);
    }

    return res.json({ success: true, message: "Payment successful." });
  } catch (error) {
    console.error("Razorpay payment verification failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Payment verification failed. Please contact support if money was deducted.",
    });
  }
};

const markPaymentFailed = async (req, res) => {
  try {
    const { userId, razorpay_order_id: razorpayOrderId } = req.body;
    if (typeof razorpayOrderId !== "string" || !razorpayOrderId) {
      return res.status(400).json({ success: false, message: "Invalid payment order." });
    }

    const paymentGateway = getRazorpayInstance();
    if (!paymentGateway) {
      return res.status(503).json({
        success: false,
        message: "Online payment is not configured.",
      });
    }

    const order = await orderModel.findOne({ userId, razorpayOrderId });
    if (!order) {
      return res.status(404).json({ success: false, message: "Payment order not found." });
    }
    if (order.payment) {
      return res.status(409).json({ success: false, message: "This order is already paid." });
    }

    const gatewayOrder = await paymentGateway.orders.fetch(razorpayOrderId);
    if (gatewayOrder.status === "paid") {
      return res.status(409).json({
        success: false,
        message: "Payment was received and is awaiting verification.",
      });
    }

    await orderModel.findOneAndUpdate(
      { _id: order._id, payment: false },
      { paymentStatus: "failed" }
    );
    return res.json({ success: true, message: "Payment failure recorded." });
  } catch (error) {
    console.error("Razorpay payment failure update failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to record the payment failure. Please check your orders.",
    });
  }
};

const allOrders = async (req, res) => {
  try {
    const orders = await orderModel.find({});
    return res.json({ success: true, orders });
  } catch (error) {
    console.error("Failed to load orders:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load orders." });
  }
};

const userOrders = async (req, res) => {
  try {
    const { userId } = req.body;
    const orders = await orderModel.find({ userId });
    return res.json({ success: true, orders });
  } catch (error) {
    console.error("Failed to load user orders:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load orders." });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body;
    const allowedStatuses = ["Order Placed", "Packing", "Shipping", "Out for delivery", "Delivered"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid order status" });
    }

    const updatedOrder = await orderModel.findById(orderId);
    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }
    if (updatedOrder.paymentMethod === "Razorpay" && !updatedOrder.payment) {
      return res.status(409).json({
        success: false,
        message: "Cannot update fulfillment status before Razorpay payment is verified.",
      });
    }

    updatedOrder.status = status;
    await updatedOrder.save();
    return res.json({ success: true, message: "Status updated." });
  } catch (error) {
    console.error("Failed to update order status:", error.message);
    return res.status(500).json({ success: false, message: "Unable to update order status." });
  }
};

export {
  verifyRazorpay,
  markPaymentFailed,
  placeOrder,
  placeOrderRazorpay,
  allOrders,
  userOrders,
  updateStatus,
};
