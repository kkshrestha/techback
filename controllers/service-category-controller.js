// controllers/service-category-controller.js
import ServiceCategory from "../models/service-category-model.js";
import Service from "../models/Service-model.js";

// Add Service Category
export const addServiceCategory = async (req, res) => {
  const { name, description } = req.body;
  const image = req.file ? req.file.filename : null;

  try {
    const newCategory = await ServiceCategory.create({ 
      name, 
      description,
      image 
    });
    res.status(201).json({
      success: true,
      message: "Service category added successfully",
      data: newCategory,
    });
  } catch (error) {
    console.error("Error adding service category:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message || "Unable to add service category" 
    });
  }
};

// Update Service Category
export const updateServiceCategory = async (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;
  const image = req.file ? req.file.filename : null;

  try {
    const category = await ServiceCategory.findByPk(id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Service category not found" });
    }

    const updateData = { name, description };
    if (image) updateData.image = image;

    await category.update(updateData);

    res.status(200).json({
      success: true,
      message: "Service category updated successfully",
      data: category,
    });
  } catch (error) {
    console.error("Error updating service category:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message || "Unable to update service category" 
    });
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
    res.status(200).json({ 
      success: true, 
      message: "Service category deleted successfully" 
    });
  } catch (error) {
    console.error("Error deleting service category:", error);
    res.status(500).json({ 
      success: false, 
      message: "Unable to delete service category" 
    });
  }
};

// Get all Service Categories
export const getServiceCategories = async (req, res) => {
  try {
    const categories = await ServiceCategory.findAll({
      order: [['createdAt', 'DESC']]
    });
    res.status(200).json({ success: true, data: categories });
  } catch (error) {
    console.error("Error fetching service categories:", error);
    res.status(500).json({ 
      success: false, 
      message: "Unable to get service categories" 
    });
  }
};

// Get Service Category by ID or Slug
export const getServiceCategoryById = async (req, res) => {
  const { id } = req.params;
  
  try {
    // Try to find by slug first
    let category = await ServiceCategory.findOne({ where: { slug: id } });
    
    // If not found and id is numeric, try by primary key
    if (!category && !isNaN(id)) {
      category = await ServiceCategory.findByPk(id);
    }
    
    if (!category) {
      return res.status(404).json({ 
        success: false, 
        message: "Service category not found" 
      });
    }

    // Include services in this category
    const services = await Service.findAll({
      where: { serviceCategoryId: category.id }
    });

    res.status(200).json({ 
      success: true, 
      data: {
        ...category.toJSON(),
        services
      }
    });
  } catch (error) {
    console.error("Error fetching service category:", error);
    res.status(500).json({ 
      success: false, 
      message: "Unable to get service category" 
    });
  }
};

// Get all Service Categories with their Services
export const getServiceCategoriesWithServices = async (req, res) => {
  try {
    const categories = await ServiceCategory.findAll({
      order: [['createdAt', 'DESC']]
    });

    // Fetch services for each category
    const categoriesWithServices = await Promise.all(
      categories.map(async (category) => {
        const services = await Service.findAll({
          where: { serviceCategoryId: category.id }
        });
        return {
          ...category.toJSON(),
          services
        };
      })
    );

    res.status(200).json({ 
      success: true, 
      data: categoriesWithServices 
    });
  } catch (error) {
    console.error("Error fetching service categories with services:", error);
    res.status(500).json({ 
      success: false, 
      message: "Unable to get service categories with services" 
    });
  }
};

/**
 * Get service categories for a specific service (by slug or id)
 * GET /service-category/service-category-services/:slug
 * 
 * This returns the category that the service belongs to
 * (Since each service has one serviceCategoryId)
 */
export const getServiceCategoriesByService = async (req, res) => {
  const { slug } = req.params;
  
  try {
    if (!slug || slug === 'undefined') {
      return res.status(400).json({ 
        success: false, 
        message: "Service identifier is required" 
      });
    }

    // Find service by slug first
    let service = await Service.findOne({ where: { slug } });

    // Fallback: if slug is numeric, try by id
    if (!service && !isNaN(slug)) {
      service = await Service.findByPk(Number(slug));
    }

    if (!service) {
      return res.status(404).json({ 
        success: false, 
        message: "Service not found" 
      });
    }

    // Get the category this service belongs to
    const category = await ServiceCategory.findByPk(service.serviceCategoryId);

    if (!category) {
      return res.status(404).json({ 
        success: false, 
        message: "Service category not found for this service" 
      });
    }

    // Return as array for consistency with frontend expectations
    res.status(200).json({ 
      success: true, 
      data: [category] // Array with single category
    });

  } catch (error) {
    console.error("Error fetching service category for service:", error);
    res.status(500).json({ 
      success: false, 
      message: error.message || "Unable to get service category for the service" 
    });
  }
};

/**
 * ALTERNATIVE: If you want to return ALL categories and their services
 * This would be useful for displaying service categories in a dropdown
 * where you want to show which category each service belongs to
 */
export const getServiceCategoriesGroupedByService = async (req, res) => {
  try {
    const categories = await ServiceCategory.findAll({
      order: [['name', 'ASC']]
    });

    const result = await Promise.all(
      categories.map(async (category) => {
        const services = await Service.findAll({
          where: { serviceCategoryId: category.id },
          order: [['name', 'ASC']]
        });
        return {
          id: category.id,
          name: category.name,
          slug: category.slug,
          description: category.description,
          image: category.image,
          services
        };
      })
    );

    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("Error fetching grouped service categories:", error);
    res.status(500).json({ 
      success: false, 
      message: "Unable to get service categories grouped by service" 
    });
  }
};