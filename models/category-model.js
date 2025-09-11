// models/category-model.js
import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Category = sequelize.define("Category", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },

  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: { msg: "Category name must be unique" },
    validate: {
      notEmpty: { msg: "Category name cannot be empty" },
      len: { args: [2, 100], msg: "Category name must be between 2 and 100 characters" }
    }
  },

  slug: {
    type: DataTypes.STRING(150),
    allowNull: false,
    unique: { msg: "Category slug must be unique" },
    validate: {
      notEmpty: { msg: "Slug cannot be empty" },
      isSlug(value) {
        const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
        if (!slugRegex.test(value)) {
          throw new Error("Slug must contain only lowercase letters, numbers, and hyphens");
        }
      }
    }
  },

  description: {
    type: DataTypes.TEXT,
    allowNull: true,
    validate: {
      len: { args: [0, 2000], msg: "Description must not exceed 2000 characters" }
    }
  },

  // Media Fields
  image: {
    type: DataTypes.STRING(500),
    allowNull: true,
    validate: {
      // Accept http(s) URLs, data URIs, or /uploads/... paths saved by your controller
      isUrlOrUploadPath(value) {
        if (!value) return;
        const isHttp = /^https?:\/\//i.test(value);
        const isData = /^data:image\//i.test(value);
        const isUploadRel = /^\/?uploads\//i.test(value); // '/uploads/..' or 'uploads/..'
        if (!isHttp && !isData && !isUploadRel) {
          throw new Error("Image must be a valid URL or file path");
        }
      }
    }
  },

  // Feature Flags
  featured: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  },
  active: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },

  // Display Order
  sortOrder: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: { isInt: { msg: "Sort order must be an integer" } }
  },

  // Category Type
  categoryType: {
    type: DataTypes.ENUM("product", "course", "service", "general"),
    allowNull: false,
    defaultValue: "general",
    validate: {
      isIn: {
        args: [["product", "course", "service", "general"]],
        msg: "Category type must be product, course, service, or general"
      }
    }
  },

  // Parent Category Support
  parentId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: "categories", key: "id" },
    validate: { isInt: { msg: "Parent ID must be an integer" } }
  },

  // Additional Content
  content: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: {}
  }
}, {
  timestamps: true,
  tableName: "categories",
  indexes: [
    { unique: true, fields: ["name"] },
    { unique: true, fields: ["slug"] },
    { fields: ["featured"] },
    { fields: ["active"] },
    { fields: ["sortOrder"] },
    { fields: ["categoryType"] },
    { fields: ["parentId"] },
    { fields: ["createdAt"] }
  ],
  hooks: {
    beforeValidate: (category) => {
      if (category.name) category.name = category.name.trim();
      if (category.slug) category.slug = category.slug.toLowerCase().trim();
      if (category.description) category.description = category.description.trim();
      if (!category.content) category.content = {};
    },
    beforeSave: (category) => {
      if ((!category.slug || category.slug.length === 0) && category.name) {
        category.slug = category.name
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, "")
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-+|-+$/g, "");
      }
    }
  }
});

// Instance Methods
Category.prototype.getProductCount = async function () {
  const Product = sequelize.models.Product;
  if (!Product) return 0;
  return await Product.count({ where: { categoryId: this.id } });
};

Category.prototype.getActiveProducts = async function (options = {}) {
  const Product = sequelize.models.Product;
  if (!Product) return [];
  return await Product.findAll({
    where: { categoryId: this.id, availability: "In stock" },
    ...options
  });
};

Category.prototype.toPublicJSON = function () {
  const category = this.toJSON();
  return {
    ...category,
    content: category.content || {}
  };
};

// Static Methods
Category.getFeatured = function (limit = 10) {
  return this.findAll({
    where: { featured: true, active: true },
    limit,
    order: [["sortOrder", "ASC"], ["name", "ASC"]]
  });
};

Category.getByType = function (type, options = {}) {
  return this.findAll({
    where: { categoryType: type, active: true },
    order: [["sortOrder", "ASC"], ["name", "ASC"]],
    ...options
  });
};

Category.getParentCategories = function (options = {}) {
  return this.findAll({
    where: { parentId: null, active: true },
    order: [["sortOrder", "ASC"], ["name", "ASC"]],
    ...options
  });
};

Category.prototype.getChildren = function (options = {}) {
  return Category.findAll({
    where: { parentId: this.id, active: true },
    order: [["sortOrder", "ASC"], ["name", "ASC"]],
    ...options
  });
};

export default Category;
