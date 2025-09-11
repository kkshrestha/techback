// controllers/category-controller.js
import Category from "../models/category-model.js";
import Product from "../models/product-model.js";
import fs from "fs";
import path from "path";
import { Op } from "sequelize";

// Convert stored web path "/uploads/..." to filesystem path "uploads/..."
const toFsPath = (maybeWebPath) => (maybeWebPath ? maybeWebPath.replace(/^\//, "") : null);

// -------------------- LIST --------------------
export const getCategory = async (req, res) => {
  try {
    const {
      active,
      featured,
      categoryType,
      page = 1,
      limit = 50,
      sortBy = "sortOrder",
      sortOrder = "ASC",
    } = req.query;

    const filter = {};
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50;
    const offset = (pageNum - 1) * limitNum;

    if (active !== undefined) filter.active = active === "true";
    if (featured !== undefined) filter.featured = featured === "true";
    if (categoryType) filter.categoryType = categoryType;

    const { count, rows } = await Category.findAndCountAll({
      where: filter,
      limit: limitNum,
      offset,
      order: [[sortBy, String(sortOrder).toUpperCase()]],
      distinct: true,
    });

    res.status(200).json({
      success: true,
      data: rows.map((c) => c.toPublicJSON()),
      pagination: {
        total: count,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(count / limitNum),
      },
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get categories",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// -------------------- GET BY ID --------------------
export const getCategoryById = async (req, res) => {
  const { id } = req.params;
  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid category ID" });
  }

  try {
    const category = await Category.findByPk(id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });

    res.status(200).json({ success: true, data: category.toPublicJSON() });
  } catch (error) {
    console.error("Error fetching category by ID:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get category",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// -------------------- GET BY SLUG --------------------
export const getCategoryBySlug = async (req, res) => {
  const { slug } = req.params;
  if (!slug) {
    return res.status(400).json({ success: false, message: "Category slug is required" });
  }

  try {
    const category = await Category.findOne({ where: { slug } });
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });

    res.status(200).json({ success: true, data: category.toPublicJSON() });
  } catch (error) {
    console.error("Error fetching category by slug:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get category",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// -------------------- CREATE --------------------
export const addCategory = async (req, res) => {
  const {
    name,
    slug,
    description,
    active,
    featured,
    categoryType,
    parentId,
    sortOrder,
    content,
  } = req.body;

  if (!name || !slug) {
    return res.status(400).json({ success: false, message: "Required fields: name, slug" });
  }

  // Save a web path (served by app.use('/uploads', express.static('uploads')))
  const image = req.file ? `/uploads/categories/${req.file.filename}` : null;

  try {
    let parsedContent = {};
    if (content) {
      try {
        parsedContent = typeof content === "string" ? JSON.parse(content) : content;
      } catch {
        return res.status(400).json({ success: false, message: "Invalid content format" });
      }
    }

    const newCategory = await Category.create({
      name: name.trim(),
      slug: slug.toLowerCase().trim(),
      description: description ? description.trim() : null,
      image,
      active: active === "true" || active === true,
      featured: featured === "true" || featured === true,
      categoryType: categoryType || "general",
      parentId: parentId ? parseInt(parentId) : null,
      sortOrder: sortOrder ? parseInt(sortOrder) : 0,
      content: parsedContent,
    });

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: newCategory.toPublicJSON(),
    });
  } catch (error) {
    console.error("Error creating category:", error);

    // Cleanup the uploaded file if DB op fails
    if (image) {
      const fsPath = toFsPath(image);
      if (fsPath && fs.existsSync(fsPath)) fs.unlinkSync(fsPath);
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ success: false, message: "Category name or slug already exists" });
    }
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: error.errors.map((e) => e.message),
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to add category",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// -------------------- UPDATE --------------------
export const updateCategory = async (req, res) => {
  const { id } = req.params;
  const {
    name,
    slug,
    description,
    active,
    featured,
    categoryType,
    parentId,
    sortOrder,
    content,
  } = req.body;

  const newImage = req.file ? `/uploads/categories/${req.file.filename}` : null;

  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid category ID" });
  }

  try {
    const category = await Category.findByPk(id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });

    // If replacing image, remove old one on disk
    if (newImage && category.image) {
      const oldFsPath = toFsPath(category.image);
      if (oldFsPath && fs.existsSync(oldFsPath)) {
        try {
          const stats = fs.lstatSync(oldFsPath);
          if (stats.isFile()) fs.unlinkSync(oldFsPath);
        } catch (err) {
          console.warn("Error deleting old image:", err.message);
        }
      }
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (slug !== undefined) updateData.slug = slug.toLowerCase().trim();
    if (description !== undefined) updateData.description = description ? description.trim() : null;
    if (active !== undefined) updateData.active = active === "true" || active === true;
    if (featured !== undefined) updateData.featured = featured === "true" || featured === true;
    if (categoryType !== undefined) updateData.categoryType = categoryType;
    if (parentId !== undefined) updateData.parentId = parentId ? parseInt(parentId) : null;
    if (sortOrder !== undefined) updateData.sortOrder = parseInt(sortOrder) || 0;
    if (newImage) updateData.image = newImage;

    if (content !== undefined) {
      try {
        updateData.content = typeof content === "string" ? JSON.parse(content) : content;
      } catch {
        return res.status(400).json({ success: false, message: "Invalid content format" });
      }
    }

    await category.update(updateData);

    res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category.toPublicJSON(),
    });
  } catch (error) {
    console.error("Error updating category:", error);

    if (newImage) {
      const fsPath = toFsPath(newImage);
      if (fsPath && fs.existsSync(fsPath)) fs.unlinkSync(fsPath);
    }

    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({ success: false, message: "Category name or slug already exists" });
    }
    if (error.name === "SequelizeValidationError") {
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: error.errors.map((e) => e.message),
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update category",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// -------------------- DELETE --------------------
export const deleteCategory = async (req, res) => {
  const { id } = req.params;
  if (!id || isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid category ID" });
  }

  try {
    const category = await Category.findByPk(id);
    if (!category) return res.status(404).json({ success: false, message: "Category not found" });

    const productCount = await Product.count({ where: { categoryId: id } });
    if (productCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete category. It has ${productCount} associated products.`,
      });
    }

    if (category.image) {
      const fsPath = toFsPath(category.image);
      if (fsPath && fs.existsSync(fsPath)) {
        try {
          const stats = fs.lstatSync(fsPath);
          if (stats.isFile()) fs.unlinkSync(fsPath);
        } catch (err) {
          console.warn("Error deleting image:", err.message);
        }
      }
    }

    await category.destroy();
    res.status(200).json({ success: true, message: "Category deleted successfully" });
  } catch (error) {
    console.error("Error deleting category:", error);
    res.status(500).json({
      success: false,
      message: "Unable to delete category",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// -------------------- CATEGORY + PRODUCTS (list) --------------------
export const getCategoryWithProduct = async (req, res) => {
  try {
    const { active = "true", page = 1, limit = 20, categoryType } = req.query;

    const filter = { active: active === "true" };
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 20;
    const offset = (pageNum - 1) * limitNum;
    if (categoryType) filter.categoryType = categoryType;

    const { count, rows } = await Category.findAndCountAll({
      where: filter,
      include: [
        {
          model: Product,
          as: "products",
          where: { availability: "In stock" },
          required: false,
          attributes: ["id", "name", "slug", "price", "image", "featured", "productType"],
        },
      ],
      limit: limitNum,
      offset,
      order: [["sortOrder", "ASC"], ["name", "ASC"]],
      distinct: true,
    });

    res.status(200).json({
      success: true,
      data: rows.map((cat) => ({
        ...cat.toPublicJSON(),
        productCount: cat.products ? cat.products.length : 0,
        products: cat.products ? cat.products.map((p) => p.toPublicJSON?.() ?? p) : [],
      })),
      pagination: {
        total: count,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(count / limitNum),
      },
    });
  } catch (error) {
    console.error("Error fetching categories with products:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get categories with products",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// -------------------- PRODUCTS BY CATEGORY SLUG --------------------
export const getCategoryProductWithSlug = async (req, res) => {
  const { slug } = req.params;
  if (!slug) {
    return res.status(400).json({ success: false, message: "Category slug is required" });
  }

  try {
    const {
      page = 1,
      limit = 12,
      sortBy = "createdAt",
      sortOrder = "DESC",
      availability,
      productType,
      minPrice,
      maxPrice,
    } = req.query;

    const category = await Category.findOne({ where: { slug, active: true } });
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 12;
    const offset = (pageNum - 1) * limitNum;

    // Build product filters
    const productFilter = { categoryId: category.id };
    if (availability) productFilter.availability = availability;
    if (productType) productFilter.productType = productType;

    if (minPrice || maxPrice) {
      productFilter.price = {};
      if (minPrice) productFilter.price[Op.gte] = parseFloat(minPrice);
      if (maxPrice) productFilter.price[Op.lte] = parseFloat(maxPrice);
    }

    const { count, rows } = await Product.findAndCountAll({
      where: productFilter,
      limit: limitNum,
      offset,
      order: [[sortBy, String(sortOrder).toUpperCase()]],
      distinct: true,
    });

    res.status(200).json({
      success: true,
      category: category.toPublicJSON(),
      data: rows.map((p) => p.toPublicJSON?.() ?? p),
      pagination: {
        total: count,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(count / limitNum),
      },
    });
  } catch (error) {
    console.error("Error fetching category with products by slug:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get category or products",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// -------------------- FEATURED --------------------
export const getFeaturedCategories = async (req, res) => {
  try {
    const categories = await Category.findAll({
      where: { featured: true, active: true },
      order: [["sortOrder", "ASC"], ["createdAt", "DESC"]],
      limit: 8,
    });

    res.status(200).json({ success: true, data: categories.map((c) => c.toPublicJSON()) });
  } catch (error) {
    console.error("Error fetching featured categories:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get featured categories",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};
