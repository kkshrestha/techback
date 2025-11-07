import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const ServiceCategory = sequelize.define("ServiceCategory", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: {
      msg: "Service category name must be unique"
    },
    validate: {
      notEmpty: {
        msg: "Service category name cannot be empty"
      },
      len: {
        args: [2, 100],
        msg: "Service category name must be between 2 and 100 characters"
      }
    }
  },
  slug: {
    type: DataTypes.STRING(150),
    allowNull: false,
    unique: {
      msg: "Service category slug must be unique"
    },
    validate: {
      notEmpty: {
        msg: "Slug cannot be empty"
      },
      is: {
        args: /^[a-z0-9-]+$/,
        msg: "Slug can only contain lowercase letters, numbers, and hyphens"
      }
    }
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  image: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'service_categories',
  indexes: [
    { unique: true, fields: ['name'] },
    { unique: true, fields: ['slug'] }
  ],
  hooks: {
    beforeValidate: (category) => {
      // Trim name and description
      if (category.name) category.name = category.name.trim();
      if (category.description) category.description = category.description.trim();
      
      // Auto-generate slug from name if not provided
      if (category.name && !category.slug) {
        category.slug = category.name
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
          .replace(/\s+/g, '-') // Replace spaces with hyphens
          .replace(/-+/g, '-') // Replace multiple hyphens with single
          .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
      }
    }
  }
});

export default ServiceCategory;