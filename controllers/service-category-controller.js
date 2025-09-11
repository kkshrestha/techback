// controllers/service-category-controller.js
import ServiceCategory from "../models/service-category-model.js";
import Service from "../models/Service-model.js";

// Add Service Category
export const addServiceCategory = async (req, res) => {
  const { name, description } = req.body;

  try {
    const newCategory = await ServiceCategory.create({ name, description });
    res.status(201).json({
      success: true,
      message: "Service category added successfully",
      category: newCategory,
    });
  } catch (error) {
    console.error("Error adding service category:", error);
    res.status(500).json({ success: false, message: "Unable to add service category" });
  }
};

// Update Service Category
export const updateServiceCategory = async (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;

  try {
    const category = await ServiceCategory.findByPk(id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Service category not found" });
    }

    await category.update({ name, description });

    res.status(200).json({
      success: true,
      message: "Service category updated successfully",
      category,
    });
  } catch (error) {
    console.error("Error updating service category:", error);
    res.status(500).json({ success: false, message: "Unable to update service category" });
  }
};

// Delete Service Category
export const deleteServiceCategory = async (req, res) => {
  const { id } = req.params;

  try {
    const category = await ServiceCategory.findByPk(id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Service category not found" });
    }

    await category.destroy();
    res.status(200).json({ success: true, message: "Service category deleted successfully" });
  } catch (error) {
    console.error("Error deleting service category:", error);
    res.status(500).json({ success: false, message: "Unable to delete service category" });
  }
};

// Get all Service Categories
export const getServiceCategories = async (req, res) => {
  try {
    const categories = await ServiceCategory.findAll();
    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error("Error fetching service categories:", error);
    res.status(500).json({ success: false, message: "Unable to get service categories" });
  }
};

// Get Service Category by ID
export const getServiceCategoryById = async (req, res) => {
  const { id } = req.params;
  try {
    const category = await ServiceCategory.findByPk(id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Service category not found" });
    }
    res.status(200).json({ success: true, data: category });
  } catch (error) {
    console.error("Error fetching service category:", error);
    res.status(500).json({ success: false, message: "Unable to get service category" });
  }
};

// Get all Service Categories with Services
export const getServiceCategoriesWithServices = async (req, res) => {
  try {
    const categories = await ServiceCategory.findAll({
      include: { model: Service, as: "services" },
    });
    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error("Error fetching service categories with services:", error);
    res.status(500).json({ success: false, message: "Unable to get service categories with services" });
  }
};
