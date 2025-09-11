import express from "express";
import multer from "multer";
import verifyAuth from "../middleware/verify-auth.js";
import {
  addServiceCategory,
  updateServiceCategory,
  deleteServiceCategory,
  getServiceCategories,
  getServiceCategoryById,
  getServiceCategoriesWithServices,
} from "../controllers/service-category-controller.js";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    return cb(null, "./uploads/service-categories");
  },
  filename: function (req, file, cb) {
    return cb(null, `${Date.now()}-${file.originalname}`);
  },
});

const upload = multer({ storage });

router.get("/service-category-services", getServiceCategoriesWithServices);


router.get("/", getServiceCategories);
router.get("/:id", getServiceCategoryById);

router.post("/add", verifyAuth, upload.single("image"), addServiceCategory);
router.put("/update/:id", verifyAuth, upload.single("image"), updateServiceCategory);
router.delete("/delete/:id", verifyAuth, deleteServiceCategory);

export default router;
