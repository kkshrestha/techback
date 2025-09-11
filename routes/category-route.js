import express from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";

import verifyAuth from "../middleware/verify-auth.js";
import {
  addCategory,
  updateCategory,
  deleteCategory,
  getCategory,
  getCategoryById,
  getCategoryBySlug,
  getCategoryWithProduct,
  getCategoryProductWithSlug,
  getFeaturedCategories,
} from "../controllers/category-controller.js";

const router = express.Router();

// -------- Ensure upload directory exists --------
const UPLOAD_DIR = path.resolve("./uploads/categories");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// -------- Multer setup --------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const rand = crypto.randomBytes(6).toString("hex");
    cb(null, `${Date.now()}-${rand}${ext}`);
  },
});

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME.has(file.mimetype)) cb(null, true);
  else cb(new Error("Only image files are allowed"), false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

// -------- Routes --------

// Public
router.get("/category-product", getCategoryWithProduct);
router.get("/category-product/:slug", getCategoryProductWithSlug);
router.get("/featured", getFeaturedCategories);
router.get("/", getCategory);
router.get("/slug/:slug", getCategoryBySlug);
router.get("/:id", getCategoryById);

// Protected
router.post("/add", verifyAuth, upload.single("image"), addCategory);
router.put("/update/:id", verifyAuth, upload.single("image"), updateCategory);
router.delete("/delete/:id", verifyAuth, deleteCategory);

export default router;
