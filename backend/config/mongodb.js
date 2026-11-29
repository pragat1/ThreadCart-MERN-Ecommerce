
import mongoose from "mongoose";

mongoose.connection.on("connected", () => {
    console.log("MongoDB Connected");
});

mongoose.connection.on("disconnected", () => {
    console.log("MongoDB Disconnected");
});

mongoose.connection.on("error", (error) => {
    console.error("MongoDB Connection Error:", error.message);
});

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        console.log("MongoDB is already connected");
        return;
    }

    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is missing from environment variables");
    }

    await mongoose.connect(process.env.MONGODB_URI);
};

export default connectDB;
