import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import connectDB from './config/mongodb.js'
import connectCloudinary from './config/cloudinary.js'
import userRouter from './routes/userRoute.js'
import productRouter from './routes/productRoute.js'
import cartRouter from './routes/cartRoute.js'
import orderRouter from './routes/orderRoute.js'
import contactRouter from './routes/contactRoute.js'


import dns from 'dns'
dns.setServers(["1.1.1.1", "8.8.8.8"]);

// App Config
const app = express()
const port = process.env.PORT || 4000

// middlewares
app.use(express.json())
const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "https://threadcart-mern-ecommerce-1.onrender.com",
    "https://threadcart-frontend.vercel.app",
    "https://threadcart-admin.vercel.app"
];

app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

// api endpoints
app.use('/api/user', userRouter)
app.use('/api/product', productRouter)
app.use('/api/cart', cartRouter)
app.use('/api/order', orderRouter)
app.use('/api/contact', contactRouter)


app.get('/', (req, res) => {
    res.send("API working")
})

const startServer = async () => {
    try {
        // Connect to MongoDB first
        await connectDB();

        // Connect to Cloudinary
        await connectCloudinary();

        // Start Express only after successful connections
        app.listen(port, () => {
            console.log(`Server started on PORT: ${port}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();

