import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Certificate = sequelize.define(
  "Certificate",
  {
    // this is the code users type (unique)
    certificateNo: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    fullName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    dateOfBirth: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    address: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    course: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    certificateIssuedDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    courseStartDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    courseEndDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    trainerName: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("Valid", "Expired"),
      defaultValue: "Valid",
      allowNull: false,
    },
    // single image like your product.image
    image: {
      type: DataTypes.STRING,
      allowNull: true, // set false if you want to enforce
    },
  },
  {
    timestamps: true,
    tableName: "certificates",
    indexes: [{ unique: true, fields: ["certificateNo"] }],
  }
);

export default Certificate;
