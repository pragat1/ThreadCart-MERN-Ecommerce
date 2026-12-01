import mongoose from "mongoose";
import { createHmac, timingSafeEqual } from "node:crypto";
import orderModel, { ORDER_STATUSES } from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import razorpay from "razorpay";
import { sendOrderEmail } from "../config/emailService.js";
import { sendInvoiceEmail } from "../config/emailService.js";
import { generateInvoice } from "../config/invoiceGenerator.js";




// global variables
const deliveryCharge = 10;
const currency = "inr";
// Geteway initialize
const razorepayInstance = new razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
})


// Placing Order using COD method
const placeOrder = async (req, res) => {
  try {
    const { userId, items, amount, address } = req.body;
    const orderData = {
      userId,
      items,
      address,
      amount,
      paymentMethod: "COD",
      payment: false,
      date: Date.now(),
    };

    const newOrder = new orderModel(orderData)
    await newOrder.save();

    // Send Email
    const user = await userModel.findById(userId);
    if (user?.email) {
      await sendOrderEmail(user.email, items, amount);
    }

    await userModel.findByIdAndUpdate(userId, { cartData: {} });
    res.json({ success: true, message: "Order Placed Successfully", });

  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }

}

// Placing Order using Stripe Method
const placeOrderStripe = async (req, res) => {
  try {
    const { userId, items, amount, address } = req.body;
    const { origin } = req.headers;

    const orderData = {
      userId,
      items,
      address,
      amount,
      paymentMethod: "Stripe",
      payment: false,
      date: Date.now(),
    };

    const newOrder = new orderModel(orderData);
    await newOrder.save();



    const line_items = items.map((item) => ({
      price_data: {
        currency: currency,
        product_data: {
          name: item.name,
        },
        unit_amount: item.price * 100, // Stripe uses paisa/cent
      },
      quantity: item.quantity
    }));

    // Add delivery charge
    line_items.push({
      price_data: {
        currency: currency,
        product_data: {
          name: "Delivery Charges",
        },
        unit_amount: deliveryCharge * 100,
      },
      quantity: 1,
    });

    const session = await stripe.checkout.sessions.create({
      success_url: `${origin}/verify?success=true&orderId=${newOrder._id}`,
      cancel_url: `${origin}/verify?success=false&orderId=${newOrder._id}`,
      line_items,
      mode: "payment",
    });

    res.json({ success: true, session_url: session.url });

  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });


  }
};

// Verify Order using Stripe Method

const verifyStripe = async (req, res) => {
  const { orderId, success, userId } = req.body;

  try {

    if (success === "true") {
      await orderModel.findByIdAndUpdate(orderId, { payment: true });
      await userModel.findByIdAndUpdate(userId, { cartData: {} });

       // Get user email and order data
       const user = await userModel.findById(userId);
       const order = await orderModel.findById(orderId);
 
       if (user?.email) {
         await sendOrderEmail(user.email, order.items, order.amount);
       }

      res.json({ success: true, message: "Payment Successful" });
    } else {
      await orderModel.findByIdAndDelete(orderId);
      res.json({ success: false, message: "Payment Failed" });
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });

  }
}

// Placing Order using Razorpay method

const placeOrderRazorpay = async (req, res) => {
  try {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ success: false, message: "Razorpay is not configured" });
    }

    const { userId, items, amount, address } = req.body;

    const orderData = {
      userId,
      items,
      address,
      amount,
      paymentMethod: "Razorpay",
      payment: false,
      date: Date.now(),
    };

    const newOrder = new orderModel(orderData)
    await newOrder.save();

    const options = {
      amount: amount * 100,
      currency: currency.toUpperCase(),
      receipt: newOrder._id.toString(),
    }

    await razorepayInstance.orders.create(options, (error, order) => {
      if (error) {
        console.log(error);
        return res.json({ success: false, message: error })

      }
      res.json({ success: true, order, key_id: process.env.RAZORPAY_KEY_ID })

    })

  } catch (error) {

    console.log(error);
    res.json({ success: false, message: error.message });

  }
}


// Verify Order using Razorpay method

const verifyRazorpay = async (req, res) => {
  try {
    const { userId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !/^[a-f0-9]{64}$/i.test(razorpay_signature)
    ) {
      return res.status(400).json({ success: false, message: "Invalid Razorpay payment details" });
    }

    const expectedSignature = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    const suppliedSignature = Buffer.from(razorpay_signature, "hex");
    const expectedSignatureBuffer = Buffer.from(expectedSignature, "hex");
    if (!timingSafeEqual(suppliedSignature, expectedSignatureBuffer)) {
      return res.status(400).json({ success: false, message: "Razorpay payment signature verification failed" });
    }

    const orderInfo = await razorepayInstance.orders.fetch(razorpay_order_id)
    if (orderInfo.status === 'paid') {
      if (!mongoose.isValidObjectId(orderInfo.receipt)) {
        return res.status(400).json({ success: false, message: "Razorpay order receipt is invalid" });
      }

      const order = await orderModel.findById(orderInfo.receipt);
      if (!order) {
        return res.status(404).json({ success: false, message: "Order not found" });
      }
      if (order.userId !== userId) {
        return res.status(403).json({ success: false, message: "Order does not belong to this user" });
      }
      if (order.payment) {
        return res.json({ success: true, message: "Payment already verified" });
      }

      const updatedOrder = await orderModel.findByIdAndUpdate(
        orderInfo.receipt,
        { payment: true },
        { new: true, runValidators: true }
      );
      await userModel.findByIdAndUpdate(userId, { cartData: {} })


      // Get user email and order data
      const user = await userModel.findById(userId);

      if (user?.email) {
        await sendOrderEmail(user.email, updatedOrder.items, updatedOrder.amount);
      }


      res.json({ success: true, message: "Payment Successful" })
    } else {
      res.json({ success: false, message: "Payment Failed" })

    }

  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
}

// All order data for Admin Panel
const allOrders = async (req, res) => {
  try {
    const orders = await orderModel.find({})
    res.json({ success: true, orders });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
}

// User Order Data for Frontend
const userOrders = async (req, res) => {
  try {
    const { userId } = req.body;
    const orders = await orderModel.find({ userId });
    res.json({ success: true, orders });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};



// User Order Data for Frontend
const updateStatus = async (req, res) => {
  try {
    const { orderId, status } = req.body || {};
    if (typeof orderId !== "string" || !mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: "A valid order ID is required" });
    }
    if (typeof status !== "string" || !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid order status" });
    }

    const updatedOrder = await orderModel.findByIdAndUpdate(
      orderId,
      { status },
      { new: true, runValidators: true }
    );
    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (status === "Delivered") {
      try {
        const user = await userModel.findById(updatedOrder.userId);
        if (!user?.email) throw new Error("User email not found");

        updatedOrder.user = { email: user.email };
        const invoiceBuffer = await generateInvoice(updatedOrder);
        const emailSent = await sendInvoiceEmail(user.email, invoiceBuffer);
        if (!emailSent) throw new Error("Invoice email could not be sent");
      } catch (invoiceError) {
        console.error("Order status saved, but invoice delivery failed:", invoiceError.message);
        return res.status(200).json({
          success: true,
          invoiceSent: false,
          message: "Status updated, but the invoice could not be generated or emailed",
        });
      }
    }

    return res.json({
      success: true,
      invoiceSent: status === "Delivered" ? true : undefined,
      message: "Status Updated",
    });

  } catch (error) {
    console.error("Order status update failed:", error.message);
    return res.status(500).json({ success: false, message: "Unable to update order status" });
  }
};



export { verifyRazorpay, placeOrder, placeOrderRazorpay, allOrders, userOrders, updateStatus }