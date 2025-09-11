import express from "express";
import { 
  getProductById, 
  getProduct, 
  addProduct, 
  updateProduct, 
  deleteProduct, 
  getProductBySlug, 
  shopProducts, 
  getProductMessage,
  getFeaturedProducts,
  getMostPopularProducts,
  getCourses,
  addModuleToProduct,
  addFAQToProduct
} from "../controllers/product-controller.js";
import multer from "multer";
import verifyAuth from "../middleware/verify-auth.js";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    return cb(null, "./uploads/products");
  },
  filename: function (req, file, cb) {
    return cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    // Accept images only
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// Public product routes
router.get("/shop", shopProducts);
router.get("/featured", getFeaturedProducts);
router.get("/popular", getMostPopularProducts);
router.get("/courses", getCourses);
router.get("/", getProduct);
router.get("/:id", getProductById);
router.get("/slug/:slug", getProductBySlug); // Better naming convention

// Product inquiry
router.post("/message", getProductMessage);

// Protected product management routes
router.post("/add", 
  verifyAuth, 
  upload.fields([
    { name: "image", maxCount: 1 }, 
    { name: "thumbnails", maxCount: 4 }
  ]), 
  addProduct
);

router.put("/update/:id", 
  verifyAuth, 
  upload.fields([
    { name: "image", maxCount: 1 }, 
    { name: "thumbnails", maxCount: 4 }
  ]), 
  updateProduct
);

router.delete("/delete/:id", verifyAuth, deleteProduct);

// Course-specific routes
router.post("/:id/modules", verifyAuth, addModuleToProduct);
router.post("/:id/faqs", verifyAuth, addFAQToProduct);

export default router;