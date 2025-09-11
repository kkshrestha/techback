// models/service-model.js
import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Service = sequelize.define("Service", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },

  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: { msg: "Service name must be unique" },
    validate: {
      notEmpty: { msg: "Service name cannot be empty" },
      len: { args: [2, 255], msg: "Service name must be between 2 and 255 characters" }
    }
  },

  availability: {
    type: DataTypes.ENUM("Available", "Unavailable"),
    allowNull: false,
    defaultValue: "Available",
    validate: {
      isIn: {
        args: [["Available", "Unavailable"]],
        msg: "Availability must be either 'Available' or 'Unavailable'"
      }
    }
  },

  description: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: {
      notEmpty: { msg: "Description cannot be empty" },
      len: { args: [10, 5000], msg: "Description must be between 10 and 5000 characters" }
    }
  },

  image: {
    type: DataTypes.STRING(500),
    allowNull: false,
    validate: { notEmpty: { msg: "Service image is required" } }
  },

  serviceCategoryId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: "service_categories", 
      key: "id"
    },
    validate: {
      notEmpty: { msg: "Service category ID is required" },
      isInt: { msg: "Service category ID must be an integer" }
    }
  }
}, {
  timestamps: true,
  tableName: "services",
  indexes: [
    { unique: true, fields: ["name"] },
    { fields: ["serviceCategoryId"] },
    { fields: ["availability"] },
    { fields: ["createdAt"] }
  ],
  hooks: {
    beforeValidate: (service) => {
      if (service.name) service.name = service.name.trim();
      if (service.description) service.description = service.description.trim();
    }
  }
});

Service.prototype.toPublicJSON = function () {
  return this.toJSON();
};

export default Service;
