import express from "express";
import {
  getServices,
  getServiceById,
  addService,
  updateService,
  deleteService,
  shopServices,
  getServiceMessage,
} from "../controllers/service-controller.js";
import multer from "multer";
import verifyAuth from "../middleware/verify-auth.js";

const router = express.Router();

// Multer config for service images
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    return cb(null, "./uploads/services");
  },
  filename: function (req, file, cb) {
    return cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({ storage });

// Routes
router.get("/shop", shopServices);
router.get("/", getServices);
router.get("/:id", getServiceById);
router.post(
  "/add",
  verifyAuth,
  upload.fields([{ name: "image", maxCount: 1 }]),
  addService
);
router.post("/message", getServiceMessage);
router.put(
  "/update/:id",
  verifyAuth,
  upload.fields([{ name: "image", maxCount: 1 }]),
  updateService
);
router.delete("/delete/:id", verifyAuth, deleteService);

export default router;
