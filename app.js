// app.js
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import path from "path";
import url from "url";
import fs from "fs";
import dotenv from "dotenv";

import authRoute from "./routes/auth-route.js";
import productRoute from "./routes/product-route.js";
import categoryRoute from "./routes/category-route.js";
import blogRoute from "./routes/blog-route.js";
import sliderRoute from "./routes/slider-route.js";
import messageRoute from "./routes/message-route.js";
import certificateRoute from "./routes/certificate-route.js";
import serviceRoute from "./routes/service-route.js";
import serviceCategoryRoute from "./routes/service-category-route.js";

import sequelize from "./config/sequelize.js";
import Product from "./models/product-model.js";
import Category from "./models/category-model.js";
import Service from "./models/Service-model.js";
import ServiceCategory from "./models/service-category-model.js";

// ---- Load environment variables ----
dotenv.config();

// ---- Express app setup ----
const app = express();

// ---- __filename & __dirname for ES modules ----
export const __filename = url.fileURLToPath(import.meta.url);
export const __dirname = path.dirname(__filename);

// ---- CORS ----
app.use(cors({ origin: "http://localhost:5173", credentials: true }));

// ---- Middlewares ----
app.use(cookieParser());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
// Serve certificates from uploads/certificates
const certificatesRoot = path.join(__dirname, "uploads", "certificates");

if (!fs.existsSync(certificatesRoot)) {
  fs.mkdirSync(certificatesRoot, { recursive: true });
}

app.use("/certificates", express.static(certificatesRoot));

// ---- Ensure uploads directories exist ----
const uploadsRoot = path.join(__dirname, "uploads");
const categoryUploads = path.join(uploadsRoot, "categories");

if (!fs.existsSync(categoryUploads)) {
  fs.mkdirSync(categoryUploads, { recursive: true });
}

// ---- Serve uploads as static ----
app.use("/uploads", express.static(uploadsRoot));

// ---- Define Sequelize associations BEFORE sync ----
Category.hasMany(Product, { foreignKey: "categoryId", as: "products" });
Product.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

ServiceCategory.hasMany(Service, { foreignKey: "serviceCategoryId", as: "services" });
Service.belongsTo(ServiceCategory, { foreignKey: "serviceCategoryId", as: "serviceCategory" });

// ---- Routes ----
app.use("/api/auth", authRoute);
app.use("/api/product", productRoute);
app.use("/api/category", categoryRoute);
app.use("/api/blog", blogRoute);
app.use("/api/slider", sliderRoute);
app.use("/api/message", messageRoute);
app.use("/api/certificate", certificateRoute);
app.use("/api/service", serviceRoute);
app.use("/api/service-category", serviceCategoryRoute);

// ---- Test DB connection & sync tables ----
(async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ MySQL connected successfully!");

    // Sync all models
    await sequelize.sync({ force: false });
    console.log("✅ Database & tables synced!");
  } catch (error) {
    console.error("❌ Database connection error:", error.message);
  }
})();

// ---- Start server ----
const PORT = process.env.PORT || 8000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
