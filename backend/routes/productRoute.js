import express from 'express'
import {listProducts,addProduct,removeProduct,singleProduct,updateProduct} from '../controllers/productController.js'
import upload from '../middleware/multer.js';
import adminAuth from '../middleware/adminAuth.js';

const productRouter = express.Router();
const imageFields = [
    {name:'image1',maxCount:1},
    {name:'image2',maxCount:1},
    {name:'image3',maxCount:1},
    {name:'image4',maxCount:1},
];

const uploadProductImages = (req, res, next) => {
    upload.fields(imageFields)(req, res, (error) => {
        if (!error) return next();

        const isInvalidUpload = error.code?.startsWith("LIMIT_");
        return res.status(isInvalidUpload ? 400 : 500).json({
            success: false,
            message: isInvalidUpload ? error.message : "Unable to process product images",
        });
    });
};

productRouter.post('/add',adminAuth,uploadProductImages,addProduct);
productRouter.put('/update',adminAuth,uploadProductImages,updateProduct);
productRouter.post('/remove',adminAuth,removeProduct);
productRouter.post('/single',singleProduct);
productRouter.get('/list',listProducts)

export default productRouter


