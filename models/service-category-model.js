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
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'service_categories',
  indexes: [
    { unique: true, fields: ['name'] }
  ],
  hooks: {
    beforeValidate: (category) => {
      if (category.name) category.name = category.name.trim();
      if (category.description) category.description = category.description.trim();
    }
  }
});

export default ServiceCategory;
