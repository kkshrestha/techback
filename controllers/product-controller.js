import Product from "../models/product-model.js";
import Category from "../models/category-model.js";
import fs from "fs";
import path from "path";
import nodeMailer from "nodemailer";
import { Op } from 'sequelize';

export const getProduct = async (req, res) => {
  try {
    const products = await Product.findAll({
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }],
      order: [['createdAt', 'DESC']]
    });

    const formattedProducts = products.map(product => product.toPublicJSON());

    res.status(200).json({
      success: true,
      data: formattedProducts,
      count: products.length
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ 
      success: false,
      message: "Unable to get products",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getProductById = async (req, res) => {
  const { id } = req.params;
  
  if (!id || isNaN(id)) {
    return res.status(400).json({ 
      success: false,
      message: "Invalid product ID" 
    });
  }

  try {
    const product = await Product.findByPk(id, {
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }]
    });

    if (!product) {
      return res.status(404).json({ 
        success: false,
        message: "Product not found" 
      });
    }

    res.status(200).json({
      success: true,
      data: product.toPublicJSON()
    });
  } catch (error) {
    console.error('Error fetching product by ID:', error);
    res.status(500).json({ 
      success: false,
      message: "Unable to get product",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getProductBySlug = async (req, res) => {
  const { slug } = req.params;
  
  if (!slug) {
    return res.status(400).json({ 
      success: false,
      message: "Product slug is required" 
    });
  }

  try {
    const product = await Product.findOne({
      where: { slug },
      include: {
        model: Category,
        attributes: ['name', 'id', 'slug'],
        as: 'category'
      }
    });

    if (!product) {
      return res.status(404).json({ 
        success: false,
        message: "Product not found" 
      });
    }

    res.status(200).json({
      success: true,
      data: product.toPublicJSON()
    });
  } catch (error) {
    console.error('Error fetching product by slug:', error);
    res.status(500).json({ 
      success: false,
      message: "Unable to get product",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const addProduct = async (req, res) => {
  const { 
    name, 
    price, 
    availability, 
    description, 
    categoryId, 
    slug, 
    featured, 
    mostPopular,
    productType,
    title,
    shortDescription,
    duration,
    level,
    modules,
    faqs,
    content
  } = req.body;

  // Basic validation
  if (!name || !price || !description || !categoryId || !slug) {
    return res.status(400).json({ 
      success: false,
      message: "Required fields: name, price, description, categoryId, slug" 
    });
  }

  const image = req.files?.image ? req.files.image[0].path : null;
  const thumbnails = req.files?.thumbnails ? req.files.thumbnails.map(file => file.path) : [];
  const thumbnailsString = thumbnails.length > 0 ? thumbnails.join(',') : '';

  if (!image) {
    return res.status(400).json({ 
      success: false,
      message: "Product image is required" 
    });
  }

  try {
    // Validate category exists
    const categoryExists = await Category.findByPk(categoryId);
    if (!categoryExists) {
      return res.status(400).json({ 
        success: false,
        message: "Invalid category ID" 
      });
    }

    // Parse JSON fields if they're strings
    let parsedModules = [];
    let parsedFaqs = [];
    let parsedContent = {};

    if (modules) {
      try {
        parsedModules = typeof modules === 'string' ? JSON.parse(modules) : modules;
      } catch (error) {
        return res.status(400).json({ 
          success: false,
          message: "Invalid modules format" 
        });
      }
    }

    if (faqs) {
      try {
        parsedFaqs = typeof faqs === 'string' ? JSON.parse(faqs) : faqs;
      } catch (error) {
        return res.status(400).json({ 
          success: false,
          message: "Invalid FAQs format" 
        });
      }
    }

    if (content) {
      try {
        parsedContent = typeof content === 'string' ? JSON.parse(content) : content;
      } catch (error) {
        return res.status(400).json({ 
          success: false,
          message: "Invalid content format" 
        });
      }
    }

    const newProduct = await Product.create({
      name: name.trim(),
      price: parseFloat(price),
      availability: availability || 'In stock',
      description: description.trim(),
      categoryId,
      slug: slug.toLowerCase().trim(),
      featured: featured === 'true' || featured === true,
      mostPopular: mostPopular === 'true' || mostPopular === true,
      productType: productType || 'physical',
      title: title ? title.trim() : null,
      shortDescription: shortDescription ? shortDescription.trim() : null,
      duration: duration || null,
      level: level || null,
      modules: parsedModules,
      faqs: parsedFaqs,
      content: parsedContent,
      image: image,
      thumbnails: thumbnailsString
    });

    const productWithCategory = await Product.findByPk(newProduct.id, {
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }]
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: productWithCategory.toPublicJSON()
    });
  } catch (error) {
    console.error('Error creating product:', error);
    
    // Clean up uploaded files on error
    if (image && fs.existsSync(image)) fs.unlinkSync(image);
    thumbnails.forEach(thumb => {
      if (fs.existsSync(thumb)) fs.unlinkSync(thumb);
    });

    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ 
        success: false,
        message: "Product name or slug already exists" 
      });
    }

    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ 
        success: false,
        message: "Validation error",
        errors: error.errors.map(err => err.message)
      });
    }

    res.status(500).json({ 
      success: false,
      message: "Unable to add product",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const updateProduct = async (req, res) => {
  const { 
    name, 
    price, 
    availability, 
    description, 
    slug, 
    categoryId, 
    featured, 
    mostPopular,
    productType,
    title,
    shortDescription,
    duration,
    level,
    modules,
    faqs,
    content
  } = req.body;
  
  const image = req.files?.image ? req.files.image[0].path : null;
  const thumbnails = req.files?.thumbnails ? req.files.thumbnails.map(file => file.path) : [];
  const thumbnailsString = thumbnails.length > 0 ? thumbnails.join(',') : '';
  const { id } = req.params;

  if (!id || isNaN(id)) {
    return res.status(400).json({ 
      success: false,
      message: "Invalid product ID" 
    });
  }

  try {
    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ 
        success: false,
        message: "Product not found" 
      });
    }

    // Validate category if provided
    if (categoryId) {
      const categoryExists = await Category.findByPk(categoryId);
      if (!categoryExists) {
        return res.status(400).json({ 
          success: false,
          message: "Invalid category ID" 
        });
      }
    }

    // Handle image replacement
    if (image && product.image) {
      const oldImagePath = path.join('.', product.image);
      if (fs.existsSync(oldImagePath)) {
        try {
          const stats = fs.lstatSync(oldImagePath);
          if (stats.isFile()) fs.unlinkSync(oldImagePath);
        } catch (error) {
          console.warn('Error deleting old image:', error.message);
        }
      }
    }

    // Handle thumbnail replacement
    if (thumbnails.length > 0 && product.thumbnails) {
      const oldThumbnails = product.thumbnails.split(',').map(thumb => thumb.trim()).filter(thumb => thumb);
      oldThumbnails.forEach(thumbnail => {
        const thumbnailPath = path.join('.', thumbnail);
        if (fs.existsSync(thumbnailPath)) {
          try {
            const stats = fs.lstatSync(thumbnailPath);
            if (stats.isFile()) fs.unlinkSync(thumbnailPath);
          } catch (error) {
            console.warn('Error deleting old thumbnail:', error.message);
          }
        }
      });
    }

    // Build update data
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (price !== undefined) updateData.price = parseFloat(price);
    if (availability !== undefined) updateData.availability = availability;
    if (description !== undefined) updateData.description = description.trim();
    if (slug !== undefined) updateData.slug = slug.toLowerCase().trim();
    if (categoryId !== undefined) updateData.categoryId = categoryId;
    if (featured !== undefined) updateData.featured = featured === 'true' || featured === true;
    if (mostPopular !== undefined) updateData.mostPopular = mostPopular === 'true' || mostPopular === true;
    if (productType !== undefined) updateData.productType = productType;
    if (title !== undefined) updateData.title = title ? title.trim() : null;
    if (shortDescription !== undefined) updateData.shortDescription = shortDescription ? shortDescription.trim() : null;
    if (duration !== undefined) updateData.duration = duration || null;
    if (level !== undefined) updateData.level = level || null;
    if (image) updateData.image = image;
    if (thumbnails.length > 0) updateData.thumbnails = thumbnailsString;

    // Handle JSON fields
    if (modules !== undefined) {
      try {
        updateData.modules = typeof modules === 'string' ? JSON.parse(modules) : modules;
      } catch (error) {
        return res.status(400).json({ 
          success: false,
          message: "Invalid modules format" 
        });
      }
    }

    if (faqs !== undefined) {
      try {
        updateData.faqs = typeof faqs === 'string' ? JSON.parse(faqs) : faqs;
      } catch (error) {
        return res.status(400).json({ 
          success: false,
          message: "Invalid FAQs format" 
        });
      }
    }

    if (content !== undefined) {
      try {
        updateData.content = typeof content === 'string' ? JSON.parse(content) : content;
      } catch (error) {
        return res.status(400).json({ 
          success: false,
          message: "Invalid content format" 
        });
      }
    }

    await product.update(updateData);

    const updatedProduct = await Product.findByPk(id, {
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }]
    });

    res.status(200).json({ 
      success: true,
      message: "Product updated successfully", 
      data: updatedProduct.toPublicJSON()
    });
  } catch (error) {
    console.error('Error updating product:', error);
    
    // Clean up uploaded files on error
    if (image && fs.existsSync(image)) fs.unlinkSync(image);
    thumbnails.forEach(thumb => {
      if (fs.existsSync(thumb)) fs.unlinkSync(thumb);
    });

    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ 
        success: false,
        message: "Product name or slug already exists" 
      });
    }

    if (error.name === 'SequelizeValidationError') {
      return res.status(400).json({ 
        success: false,
        message: "Validation error",
        errors: error.errors.map(err => err.message)
      });
    }

    res.status(500).json({ 
      success: false,
      message: "Unable to update product",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const deleteProduct = async (req, res) => {
  const { id } = req.params;

  if (!id || isNaN(id)) {
    return res.status(400).json({ 
      success: false,
      message: "Invalid product ID" 
    });
  }

  try {
    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({ 
        success: false,
        message: "Product not found" 
      });
    }

    // Delete main image
    if (product.image) {
      const mainImagePath = path.join('.', product.image);
      if (fs.existsSync(mainImagePath)) {
        try {
          const stats = fs.lstatSync(mainImagePath);
          if (stats.isFile()) fs.unlinkSync(mainImagePath);
        } catch (error) {
          console.warn('Error deleting main image:', error.message);
        }
      }
    }

    // Delete thumbnails
    if (product.thumbnails) {
      const thumbnails = product.thumbnails.split(',').map(thumb => thumb.trim()).filter(thumb => thumb);
      thumbnails.forEach(thumbnail => {
        const thumbnailPath = path.join('.', thumbnail);
        if (fs.existsSync(thumbnailPath)) {
          try {
            const stats = fs.lstatSync(thumbnailPath);
            if (stats.isFile()) fs.unlinkSync(thumbnailPath);
          } catch (error) {
            console.warn('Error deleting thumbnail:', error.message);
          }
        }
      });
    }

    await product.destroy();
    
    res.status(200).json({ 
      success: true,
      message: "Product deleted successfully" 
    });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ 
      success: false,
      message: "Unable to delete product",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const shopProducts = async (req, res) => {
  try {
    const { 
      category, 
      availability, 
      search, 
      page = 1, 
      limit = 12, 
      sortBy = 'createdAt', 
      sortOrder = 'DESC',
      minPrice,
      maxPrice,
      productType,
      level,
      featured,
      mostPopular
    } = req.query;
    
    const filter = {};
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Category filter
    if (category) {
      const categoryIds = category.split(',').map(id => parseInt(id.trim())).filter(id => !isNaN(id));
      if (categoryIds.length > 0) {
        filter.categoryId = { [Op.in]: categoryIds };
      }
    }

    // Availability filter
    if (availability) {
      filter.availability = availability === 'inStock' ? 'In stock' : 'Out of stock';
    }

    // Price range filter
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price[Op.gte] = parseFloat(minPrice);
      if (maxPrice) filter.price[Op.lte] = parseFloat(maxPrice);
    }

    // Product type filter
    if (productType) {
      const types = productType.split(',').map(type => type.trim());
      filter.productType = { [Op.in]: types };
    }

    // Level filter (for courses)
    if (level) {
      const levels = level.split(',').map(l => l.trim());
      filter.level = { [Op.in]: levels };
    }

    // Featured filter
    if (featured !== undefined) {
      filter.featured = featured === 'true';
    }

    // Most popular filter
    if (mostPopular !== undefined) {
      filter.mostPopular = mostPopular === 'true';
    }

    // Search filter
    if (search) {
      filter[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { description: { [Op.like]: `%${search}%` } },
        { title: { [Op.like]: `%${search}%` } },
        { shortDescription: { [Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows: products } = await Product.findAndCountAll({
      where: filter,
      include: {
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      },
      limit: parseInt(limit),
      offset: offset,
      order: [[sortBy, sortOrder.toUpperCase()]],
      distinct: true
    });

    const formattedProducts = products.map(product => product.toPublicJSON());

    res.status(200).json({
      success: true,
      data: formattedProducts,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching shop products:', error);
    res.status(500).json({ 
      success: false,
      message: "Unable to get products",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getFeaturedProducts = async (req, res) => {
  try {
    const products = await Product.findAll({
      where: { featured: true },
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }],
      order: [['createdAt', 'DESC']],
      limit: 8
    });

    const formattedProducts = products.map(product => product.toPublicJSON());

    res.status(200).json({
      success: true,
      data: formattedProducts
    });
  } catch (error) {
    console.error('Error fetching featured products:', error);
    res.status(500).json({ 
      success: false,
      message: "Unable to get featured products",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getMostPopularProducts = async (req, res) => {
  try {
    const products = await Product.findAll({
      where: { mostPopular: true },
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }],
      order: [['createdAt', 'DESC']],
      limit: 8
    });

    const formattedProducts = products.map(product => product.toPublicJSON());

    res.status(200).json({
      success: true,
      data: formattedProducts
    });
  } catch (error) {
    console.error('Error fetching most popular products:', error);
    res.status(500).json({ 
      success: false,
      message: "Unable to get most popular products",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// New methods for course-specific functionality
export const getCourses = async (req, res) => {
  try {
    const { 
      level, 
      featured, 
      page = 1, 
      limit = 12,
      sortBy = 'createdAt',
      sortOrder = 'DESC'
    } = req.query;

    const filter = { productType: 'course' };
    const offset = (parseInt(page) - 1) * parseInt(limit);

    if (level) {
      const levels = level.split(',').map(l => l.trim());
      filter.level = { [Op.in]: levels };
    }

    if (featured !== undefined) {
      filter.featured = featured === 'true';
    }

    const { count, rows: courses } = await Product.findAndCountAll({
      where: filter,
      include: [{
        model: Category,
        as: 'category',
        attributes: ['id', 'name', 'slug']
      }],
      limit: parseInt(limit),
      offset: offset,
      order: [[sortBy, sortOrder.toUpperCase()]],
      distinct: true
    });

    const formattedCourses = courses.map(course => course.toPublicJSON());

    res.status(200).json({
      success: true,
      data: formattedCourses,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching courses:', error);
    res.status(500).json({ 
      success: false,
      message: "Unable to get courses",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const addModuleToProduct = async (req, res) => {
  const { id } = req.params;
  const { title, duration, description, lessons } = req.body;

  if (!title || !lessons) {
    return res.status(400).json({
      success: false,
      message: "Module title and lessons are required"
    });
  }

  try {
    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    await product.addModule({
      title,
      duration,
      description,
      lessons
    });

    res.status(200).json({
      success: true,
      message: "Module added successfully",
      data: product.toPublicJSON()
    });
  } catch (error) {
    console.error('Error adding module:', error);
    res.status(500).json({
      success: false,
      message: "Unable to add module",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const addFAQToProduct = async (req, res) => {
  const { id } = req.params;
  const { question, answer, category } = req.body;

  if (!question || !answer) {
    return res.status(400).json({
      success: false,
      message: "Question and answer are required"
    });
  }

  try {
    const product = await Product.findByPk(id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    await product.addFAQ({
      question,
      answer,
      category
    });

    res.status(200).json({
      success: true,
      message: "FAQ added successfully",
      data: product.toPublicJSON()
    });
  } catch (error) {
    console.error('Error adding FAQ:', error);
    res.status(500).json({
      success: false,
      message: "Unable to add FAQ",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

export const getProductMessage = async (req, res) => {
  const { productName, name, phone, email, message } = req.body;

  if (!productName || !name || !phone || !email) {
    return res.status(400).json({ 
      success: false,
      message: "All required fields must be provided" 
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ 
      success: false,
      message: "Invalid email format" 
    });
  }

  try {
    const transporter = nodeMailer.createTransporter({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: process.env.CONTACT_EMAIL,
      subject: `Product Inquiry: ${productName} - From ${name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">New Product Inquiry</h2>
          <div style="background-color: #f9f9f9; padding: 20px; border-radius: 5px;">
            <p><strong>Product:</strong> ${productName}</p>
            <p><strong>Customer Name:</strong> ${name}</p>
            <p><strong>Phone:</strong> ${phone}</p>
            <p><strong>Email:</strong> ${email}</p>
            ${message ? `<p><strong>Message:</strong> ${message}</p>` : ''}
            <p><strong>Date:</strong> ${new Date().toLocaleString()}</p>
          </div>
        </div>
      `,
      replyTo: email
    };

    await transporter.sendMail(mailOptions);
    
    res.status(200).json({ 
      success: true,
      message: "Message sent successfully" 
    });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ 
      success: false,
      message: "Failed to send message",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};