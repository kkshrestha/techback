import express from "express";
import multer from "multer";
import verifyAuth from "../middleware/verify-auth.js";
import {
  getCertificates,
  getCertificateById,
  verifyCertificate,
  addCertificate,
  updateCertificate,
  deleteCertificate,
} from "../controllers/certificate-controller.js";

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    return cb(null, "./uploads/certificates");
  },
  filename: function (req, file, cb) {
    return cb(null, `${Date.now()}-${file.originalname}`);
  },
});
const upload = multer({ storage });

// PUBLIC verify endpoint
router.get("/verify/:code", verifyCertificate);

// Admin/authorized CRUD
router.get("/", verifyAuth, getCertificates);
router.get("/:id", verifyAuth, getCertificateById);
router.post("/add", verifyAuth, upload.fields([{ name: "image", maxCount: 1 }]), addCertificate);
router.put("/update/:id", verifyAuth, upload.fields([{ name: "image", maxCount: 1 }]), updateCertificate);
router.delete("/delete/:id", verifyAuth, deleteCertificate);

export default router;
