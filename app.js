import express from "express";
import authRoute from "./routes/auth-route.js";
import connection from "./config/connectDB.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import productRoute from "./routes/product-route.js";
import categoryRoute from "./routes/category-route.js";
import blogRoute from "./routes/blog-route.js";
import sliderRoute from "./routes/slider-route.js";
import path from "path";
import url from "url";
import messageRoute from "./routes/message-route.js";
import sequelize from "./config/sequelize.js";
import Product from "./models/product-model.js";
import Category from "./models/category-model.js";
import certificateRoute from "./routes/certificate-route.js";
import serviceRoute from "./routes/service-route.js";
import serviceCategoryRoute from "./routes/service-category-route.js";
import Service from "./models/Service-model.js";
import ServiceCategory from "./models/service-category-model.js";
import fs from "fs";

const app = express();
export const __filename = url.fileURLToPath(import.meta.url);
export const __dirname = path.dirname(__filename);

// ---- CORS ----
app.use(cors({ origin: "http://localhost:5173", credentials: true }));

app.use(cookieParser());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// ---- Ensure uploads dir exists (especially uploads/categories) ----
const uploadsRoot = path.join(__dirname, "uploads");
const categoryUploads = path.join(uploadsRoot, "categories");
if (!fs.existsSync(categoryUploads)) {
  fs.mkdirSync(categoryUploads, { recursive: true });
}

// ---- Serve uploads as static (DB stores /uploads/categories/<file>) ----
app.use("/uploads", express.static(uploadsRoot));

// ---- Define associations BEFORE sync (important for includes & FKs) ----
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

// ---- Sync after associations are set ----
sequelize
  .sync({ force: false })
  .then(() => {
    console.log("Database & tables created!");
  })
  .catch((error) => {
    console.error("Error creating tables: ", error);
  });

// ---- Start server ----
app.listen(8000, "0.0.0.0", () => {
  console.log("server running");
});
