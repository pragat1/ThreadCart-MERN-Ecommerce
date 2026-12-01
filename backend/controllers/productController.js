import { unlink } from "node:fs/promises";
import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";
import productModel from "../models/productModel.js";

const getCloudinaryPublicId = (imageUrl) => {
    let parsedUrl;
    try {
        parsedUrl = new URL(imageUrl);
    } catch {
        return null;
    }

    if (parsedUrl.hostname !== "res.cloudinary.com") return null;

    const pathSegments = parsedUrl.pathname.split("/").filter(Boolean);
    const uploadIndex = pathSegments.indexOf("upload");
    if (uploadIndex === -1) return null;

    const afterUpload = pathSegments.slice(uploadIndex + 1);
    const versionIndex = afterUpload.findIndex((segment) => /^v\d+$/.test(segment));
    if (versionIndex === -1) return null;

    const publicIdSegments = afterUpload.slice(versionIndex + 1);
    const lastSegment = publicIdSegments[publicIdSegments.length - 1];
    if (!lastSegment) return null;

    const extensionIndex = lastSegment.lastIndexOf(".");
    if (extensionIndex > 0) {
        publicIdSegments[publicIdSegments.length - 1] = lastSegment.slice(0, extensionIndex);
    }

    try {
        return decodeURIComponent(publicIdSegments.join("/"));
    } catch {
        return null;
    }
};

const deleteUnusedCloudinaryImages = async (imageUrls) => {
    let cleanupFailed = false;
    for (const imageUrl of new Set(imageUrls)) {
        const publicId = getCloudinaryPublicId(imageUrl);
        if (!publicId) continue;

        try {
            if (await productModel.exists({ image: imageUrl })) continue;

            const result = await cloudinary.uploader.destroy(publicId, {
                resource_type: "image",
                invalidate: true,
            });
            if (!["ok", "not found"].includes(result.result)) {
                throw new Error(`Unexpected Cloudinary delete result: ${result.result}`);
            }
        } catch (error) {
            cleanupFailed = true;
            console.error("Cloudinary image cleanup failed:", error.message);
        }
    }
    return cleanupFailed;
};

// Function to add a product
const addProduct = async (req, res) => {
    try {
        const { name, description, price, category, subCategory, sizes, bestseller } = req.body;
        
        // Ensure req.files is defined before accessing properties
        const image1 = req.files?.image1?.[0];
        const image2 = req.files?.image2?.[0];
        const image3 = req.files?.image3?.[0];
        const image4 = req.files?.image4?.[0];

        // Filter out undefined images
        const images = [image1, image2, image3, image4].filter(item => item);
        if (images.length === 0) {
            return res.status(400).json({ success: false, message: "Upload at least one product image" });
        }

        // Upload images to Cloudinary and get URLs
        let imagesUrl = await Promise.all(
            images.map(async (item) => {
                let result = await cloudinary.uploader.upload(item.path, { resource_type: 'image' });
                return result.secure_url;
            })
        );

        // Parse sizes safely
        const parsedSizes = sizes ? JSON.parse(sizes) : [];

        // Create product data object
        const productData = {
            name,
            description,
            category,
            price: Number(price),
            subCategory,
            bestseller: bestseller === "true",
            sizes: parsedSizes,
            image: imagesUrl,
            date: new Date()
        };

        console.log(productData);

        // Save product to database
        const product = new productModel(productData);
        await product.save();

        res.json({ success: true, message: "Product Added" });
        
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Function to list all products
const listProducts = async (req, res) => {
    try {
        const products = await productModel.find({});
        res.json({ success: true, products }); // Fixed variable name from product to products
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// Function to remove a product
const removeProduct = async (req, res) => {
    try {
        if (!req.body.id) {
            return res.status(400).json({ success: false, message: "Product ID is required" });
        }

        const product = await productModel.findByIdAndDelete(req.body.id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        const imageCleanupFailed = await deleteUnusedCloudinaryImages(product.image || []);
        return res.json({
            success: true,
            imageCleanupFailed,
            message: imageCleanupFailed
                ? "Product removed, but some stored images could not be deleted."
                : "Product Removed",
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

const updateProduct = async (req, res) => {
    const imageFiles = Object.values(req.files || {}).flat();
    let removedImageUrls = [];

    try {
        const { id } = req.body;
        if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
            return res.status(400).json({ success: false, message: "A valid product ID is required" });
        }

        const product = await productModel.findById(id);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }

        const updates = {};
        const stringFields = ["name", "description", "category", "subCategory"];
        for (const field of stringFields) {
            if (!Object.prototype.hasOwnProperty.call(req.body, field)) continue;
            const value = req.body[field];
            if (typeof value !== "string" || !value.trim()) {
                return res.status(400).json({ success: false, message: `${field} is required` });
            }
            updates[field] = value.trim();
        }

        if (
            Object.prototype.hasOwnProperty.call(updates, "category") &&
            !["Men", "Women", "Kids"].includes(updates.category)
        ) {
            return res.status(400).json({ success: false, message: "Invalid product category" });
        }

        if (
            Object.prototype.hasOwnProperty.call(updates, "subCategory") &&
            !["Topwear", "Bottomwear", "Winterwear"].includes(updates.subCategory)
        ) {
            return res.status(400).json({ success: false, message: "Invalid product subcategory" });
        }

        if (Object.prototype.hasOwnProperty.call(req.body, "price")) {
            const price = Number(req.body.price);
            if (!Number.isFinite(price) || price <= 0) {
                return res.status(400).json({ success: false, message: "Price must be a positive number" });
            }
            updates.price = price;
        }

        if (Object.prototype.hasOwnProperty.call(req.body, "sizes")) {
            let sizes;
            try {
                sizes = typeof req.body.sizes === "string"
                    ? JSON.parse(req.body.sizes)
                    : req.body.sizes;
            } catch {
                return res.status(400).json({ success: false, message: "Sizes must be a valid JSON array" });
            }

            if (
                !Array.isArray(sizes) ||
                sizes.length === 0 ||
                sizes.some((size) => typeof size !== "string" || !size.trim())
            ) {
                return res.status(400).json({ success: false, message: "At least one valid size is required" });
            }
            updates.sizes = [...new Set(sizes.map((size) => size.trim()))];
        }

        if (Object.prototype.hasOwnProperty.call(req.body, "bestseller")) {
            const value = req.body.bestseller;
            if (value !== true && value !== false && value !== "true" && value !== "false") {
                return res.status(400).json({ success: false, message: "Bestseller must be true or false" });
            }
            updates.bestseller = value === true || value === "true";
        }

        const images = Array.isArray(product.image) ? [...product.image] : [];
        let removalIndexes = [];
        if (Object.prototype.hasOwnProperty.call(req.body, "removeImageIndexes")) {
            try {
                removalIndexes = typeof req.body.removeImageIndexes === "string"
                    ? JSON.parse(req.body.removeImageIndexes)
                    : req.body.removeImageIndexes;
            } catch {
                return res.status(400).json({
                    success: false,
                    message: "Image removal indexes must be a valid JSON array",
                });
            }

            if (
                !Array.isArray(removalIndexes) ||
                removalIndexes.some((index) => !Number.isInteger(index))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Image removal indexes must be a valid JSON array",
                });
            }
            removalIndexes = [...new Set(removalIndexes)];
            if (removalIndexes.some((index) => index < 0 || index >= images.length)) {
                return res.status(400).json({
                    success: false,
                    message: "An image removal index is invalid",
                });
            }
        }

        const replacements = imageFiles
            .map((file) => {
                const match = /^image([1-4])$/.exec(file.fieldname);
                return match ? { index: Number(match[1]) - 1, file } : null;
            })
            .filter(Boolean)
            .sort((left, right) => left.index - right.index);

        let nextImageCount = images.length;
        for (const { index } of replacements) {
            if (index > nextImageCount) {
                return res.status(400).json({
                    success: false,
                    message: "Add new images in order without skipping an image slot",
                });
            }
            if (index === nextImageCount) nextImageCount += 1;
        }

        const replacementIndexes = new Set(replacements.map(({ index }) => index));
        const effectiveRemovalIndexes = removalIndexes.filter((index) => !replacementIndexes.has(index));
        const resultingImageCount = images.length
            - effectiveRemovalIndexes.length
            + replacements.filter(({ index }) => index >= images.length).length;
        if (resultingImageCount === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one product image is required",
            });
        }

        if (replacements.length > 0 || effectiveRemovalIndexes.length > 0) {
            const imageUrls = await Promise.all(
                replacements.map(async ({ file }) => {
                    const result = await cloudinary.uploader.upload(file.path, { resource_type: "image" });
                    if (!result.secure_url) {
                        throw new Error("Cloudinary did not return an image URL");
                    }
                    return result.secure_url;
                })
            );

            const replacementUrls = new Map(
                replacements.map(({ index }, replacementIndex) => [index, imageUrls[replacementIndex]])
            );
            const removedIndexes = new Set(effectiveRemovalIndexes);
            const updatedImages = [];
            images.forEach((image, index) => {
                if (replacementUrls.has(index)) {
                    updatedImages.push(replacementUrls.get(index));
                } else if (!removedIndexes.has(index)) {
                    updatedImages.push(image);
                }
            });
            replacements.forEach(({ index }) => {
                if (index >= images.length) updatedImages.push(replacementUrls.get(index));
            });
            removedImageUrls = images.filter((image) => !updatedImages.includes(image));
            updates.image = updatedImages;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: "No product fields were supplied to update" });
        }

        product.set(updates);
        await product.save();
        const imageCleanupFailed = await deleteUnusedCloudinaryImages(removedImageUrls);

        return res.status(200).json({
            success: true,
            imageCleanupFailed,
            message: imageCleanupFailed
                ? "Product updated, but some old images could not be deleted from storage."
                : "Product Updated",
            product,
        });
    } catch (error) {
        console.error("Product update failed:", error.message);
        return res.status(500).json({ success: false, message: "Unable to update product" });
    } finally {
        await Promise.all(imageFiles.map(async (file) => {
            try {
                await unlink(file.path);
            } catch (error) {
                if (error.code !== "ENOENT") {
                    console.error("Uploaded temp file cleanup failed:", error.message);
                }
            }
        }));
    }
};

// Function to get a single product by ID
const singleProduct = async (req, res) => {
    try {
        const productId = req.params.productId || req.body?.productId;
        if (!productId) {
            return res.status(400).json({ success: false, message: "Product ID is required" });
        }

        const product = await productModel.findById(productId);
        if (!product) {
            return res.status(404).json({ success: false, message: "Product not found" });
        }
        res.json({ success: true, product });
        
    } catch (error) {
        console.log(error);
        res.status(500).json({ success: false, message: error.message });
    }
};

export { listProducts, addProduct, removeProduct, singleProduct, updateProduct };
