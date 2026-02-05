import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Product = sequelize.define(
  "Product",
  {
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    price: {
      type: DataTypes.FLOAT,
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    availability: {
      type: DataTypes.STRING,
      defaultValue: "In stock",
    },
    productType: {
      type: DataTypes.STRING,
      defaultValue: "physical",
    },
    title: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    shortDescription: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    duration: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    level: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    modules: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    faqs: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    content: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    image: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    thumbnails: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    featured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    mostPopular: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
  },
  {
    tableName: "products",
    timestamps: true,
  }
);

// ✅ Add instance methods via prototype
Product.prototype.getTotalDuration = function () {
  const modules = this.modules;
  if (!Array.isArray(modules)) return 0;

  return modules.reduce((total, module) => {
    return total + (Number(module.duration) || 0);
  }, 0);
};

Product.prototype.toPublicJSON = function () {
  return {
    id: this.id,
    name: this.name,
    price: this.price,
    description: this.description,
    slug: this.slug,
    availability: this.availability,
    productType: this.productType,
    title: this.title,
    shortDescription: this.shortDescription,
    duration: this.duration,
    level: this.level,
    modules: Array.isArray(this.modules) ? this.modules : [],
    faqs: Array.isArray(this.faqs) ? this.faqs : [],
    content: this.content || {},
    totalDuration: this.getTotalDuration(),
    image: this.image,
    thumbnails: this.thumbnails
      ? this.thumbnails.split(",").map(t => t.trim())
      : [],
    featured: this.featured,
    mostPopular: this.mostPopular,
    category: this.category || null,
    createdAt: this.createdAt,
  };
};

export default Product;
