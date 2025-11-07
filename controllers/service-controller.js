import fs from "fs";
import path from "path";
import nodeMailer from "nodemailer";
import { Op } from "sequelize";

import Service from "../models/Service-model.js";
import ServiceCategory from "../models/service-category-model.js";

// Get all services
export const getServices = async (req, res) => {
  try {
    const services = await Service.findAll({
      include: [
        {
          model: ServiceCategory,
          as: "serviceCategory",
          attributes: ["id", "name", "slug"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({
      success: true,
      data: services,
      count: services.length,
    });
  } catch (error) {
    console.error("Error fetching services:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get services",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Get service by ID or Slug
export const getServiceById = async (req, res) => {
  const { id } = req.params;

  if (!id) {
    return res.status(400).json({
      success: false,
      message: "Service identifier is required",
    });
  }

  try {
    // Try to find by slug first
    let service = await Service.findOne({
      where: { slug: id },
      include: [
        {
          model: ServiceCategory,
          as: "serviceCategory",
          attributes: ["id", "name", "slug"],
        },
      ],
    });

    // If not found and id is numeric, try by primary key
    if (!service && !isNaN(id)) {
      service = await Service.findByPk(id, {
        include: [
          {
            model: ServiceCategory,
            as: "serviceCategory",
            attributes: ["id", "name", "slug"],
          },
        ],
      });
    }

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    res.status(200).json({
      success: true,
      data: service,
    });
  } catch (error) {
    console.error("Error fetching service:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get service",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Add new service
export const addService = async (req, res) => {
  const { name, availability, description, serviceCategoryId, slug } = req.body;
  const image = req.files?.image ? req.files.image[0].path : null;

  if (!name || !availability || !description || !serviceCategoryId) {
    return res.status(400).json({
      success: false,
      message: "All required fields must be provided",
    });
  }

  if (!image) {
    return res.status(400).json({
      success: false,
      message: "Service image is required",
    });
  }

  try {
    // Validate category exists
    const categoryExists = await ServiceCategory.findByPk(serviceCategoryId);
    if (!categoryExists) {
      if (image && fs.existsSync(image)) fs.unlinkSync(image);
      return res.status(400).json({
        success: false,
        message: "Invalid service category ID",
      });
    }

    const serviceData = {
      name: String(name).trim(),
      availability,
      description: String(description).trim(),
      image,
      serviceCategoryId: parseInt(serviceCategoryId, 10),
    };

    // Add slug if provided, otherwise model hook will generate it
    if (slug) {
      serviceData.slug = String(slug).trim();
    }

    const newService = await Service.create(serviceData);

    const created = await Service.findByPk(newService.id, {
      include: [
        { model: ServiceCategory, as: "serviceCategory", attributes: ["id", "name", "slug"] },
      ],
    });

    res.status(201).json({
      success: true,
      message: "Service created successfully",
      data: created,
    });
  } catch (error) {
    console.error("Error creating service:", error);

    if (image && fs.existsSync(image)) fs.unlinkSync(image);

    if (error.name === "SequelizeUniqueConstraintError") {
      const field = error.errors[0]?.path;
      return res.status(409).json({
        success: false,
        message: `Service ${field} already exists`,
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to add service",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Update service
export const updateService = async (req, res) => {
  const { id } = req.params;
  const { name, availability, description, serviceCategoryId, slug } = req.body;
  const image = req.files?.image ? req.files.image[0].path : null;

  if (!id || isNaN(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid service ID",
    });
  }

  try {
    const service = await Service.findByPk(id);
    if (!service) {
      if (image && fs.existsSync(image)) fs.unlinkSync(image);
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // Validate category if provided
    if (serviceCategoryId) {
      const cat = await ServiceCategory.findByPk(serviceCategoryId);
      if (!cat) {
        if (image && fs.existsSync(image)) fs.unlinkSync(image);
        return res.status(400).json({
          success: false,
          message: "Invalid service category ID",
        });
      }
    }

    // If new image uploaded, remove old file
    if (image && service.image) {
      const oldImagePath = path.join(".", service.image);
      if (fs.existsSync(oldImagePath)) {
        try {
          const stats = fs.lstatSync(oldImagePath);
          if (stats.isFile()) fs.unlinkSync(oldImagePath);
        } catch (err) {
          console.warn("Error deleting old image:", err.message);
        }
      }
    }

    const updateData = {};
    if (name) updateData.name = String(name).trim();
    if (availability) updateData.availability = availability;
    if (description) updateData.description = String(description).trim();
    if (serviceCategoryId) updateData.serviceCategoryId = parseInt(serviceCategoryId, 10);
    if (image) updateData.image = image;
    if (slug) updateData.slug = String(slug).trim();

    await service.update(updateData);

    const updated = await Service.findByPk(id, {
      include: [
        { model: ServiceCategory, as: "serviceCategory", attributes: ["id", "name", "slug"] },
      ],
    });

    res.status(200).json({
      success: true,
      message: "Service updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Error updating service:", error);

    if (image && fs.existsSync(image)) fs.unlinkSync(image);

    if (error.name === "SequelizeUniqueConstraintError") {
      const field = error.errors[0]?.path;
      return res.status(409).json({
        success: false,
        message: `Service ${field} already exists`,
      });
    }

    res.status(500).json({
      success: false,
      message: "Unable to update service",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Delete service
export const deleteService = async (req, res) => {
  const { id } = req.params;

  if (!id || isNaN(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid service ID",
    });
  }

  try {
    const service = await Service.findByPk(id);
    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // Delete stored image
    if (service.image) {
      const imgPath = path.join(".", service.image);
      if (fs.existsSync(imgPath)) {
        try {
          const stats = fs.lstatSync(imgPath);
          if (stats.isFile()) fs.unlinkSync(imgPath);
        } catch (err) {
          console.warn("Error deleting image:", err.message);
        }
      }
    }

    await service.destroy();

    res.status(200).json({
      success: true,
      message: "Service deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting service:", error);
    res.status(500).json({
      success: false,
      message: "Unable to delete service",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Shop services with filters
export const shopServices = async (req, res) => {
  try {
    const {
      category,
      availability,
      search,
      page = 1,
      limit = 12,
      sortBy = "createdAt",
      sortOrder = "DESC",
    } = req.query;

    const filter = {};
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    if (category) {
      const categoryIds = category
        .split(",")
        .map((id) => parseInt(id.trim(), 10))
        .filter((id) => !isNaN(id));

      if (categoryIds.length > 0) {
        filter.serviceCategoryId = { [Op.in]: categoryIds };
      }
    }

    if (availability) {
      filter.availability = availability === "available" ? "Available" : "Unavailable";
    }

    if (search) {
      filter[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows: services } = await Service.findAndCountAll({
      where: filter,
      include: [
        { model: ServiceCategory, as: "serviceCategory", attributes: ["id", "name", "slug"] },
      ],
      limit: parseInt(limit, 10),
      offset,
      order: [[sortBy, String(sortOrder).toUpperCase()]],
      distinct: true,
    });

    res.status(200).json({
      success: true,
      data: services,
      pagination: {
        total: count,
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        totalPages: Math.ceil(count / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    console.error("Error fetching shop services:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get services",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Send service inquiry email
export const getServiceMessage = async (req, res) => {
  const { serviceName, name, phone, email, message } = req.body;

  if (!serviceName || !name || !phone || !email) {
    return res.status(400).json({
      success: false,
      message: "All required fields must be provided",
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: "Invalid email format",
    });
  }

  try {
    const transporter = nodeMailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: process.env.CONTACT_EMAIL,
      subject: `Service Inquiry: ${serviceName} - From ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">New Service Inquiry</h2>
          <div style="background-color: #f9f9f9; padding: 20px; border-radius: 5px;">
            <p><strong>Service:</strong> ${serviceName}</p>
            <p><strong>Customer Name:</strong> ${name}</p>
            <p><strong>Phone:</strong> ${phone}</p>
            <p><strong>Email:</strong> ${email}</p>
            ${message ? `<p><strong>Message:</strong> ${message}</p>` : ""}
            <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
          </div>
        </div>
      `,
      replyTo: email,
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({
      success: true,
      message: "Message sent successfully",
    });
  } catch (error) {
    console.error("Error sending email:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send message",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};