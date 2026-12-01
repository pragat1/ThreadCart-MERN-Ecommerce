import validator from "validator";
import contactModel from "../models/contactModel.js";

const submitContact = async (req, res) => {
  const { name, email, message } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim() : "";
  const cleanMessage = typeof message === "string" ? message.trim() : "";

  if (
    !cleanName ||
    cleanName.length > 120 ||
    !validator.isEmail(cleanEmail) ||
    cleanMessage.length < 1 ||
    cleanMessage.length > 5000
  ) {
    return res.status(400).json({
      success: false,
      message: "Enter a valid name, email, and message (up to 5,000 characters).",
    });
  }

  const contactMessage = new contactModel({
    name: cleanName,
    email: cleanEmail,
    message: cleanMessage,
  });

  try {
    await contactMessage.save();
  } catch (error) {
    console.error("Contact message could not be saved:", error.message);
    return res.status(500).json({
      success: false,
      message: "We couldn't save your message right now. Please try again later.",
    });
  }

  return res.status(201).json({
    success: true,
    message: "Your message was received.",
  });
};

export { submitContact };
