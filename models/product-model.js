// models/product-model.js
import { DataTypes } from "sequelize";
import sequelize from "../config/sequelize.js";

const Product = sequelize.define("Product", {
  id: { 
    type: DataTypes.INTEGER, 
    primaryKey: true, 
    autoIncrement: true 
  },
  
  // Basic Product Fields
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: { msg: "Product name must be unique" },
    validate: {
      notEmpty: { msg: "Product name cannot be empty" },
      len: { args: [2, 255], msg: "Product name must be between 2 and 255 characters" }
    }
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      notEmpty: { msg: "Price cannot be empty" },
      min: { args: [0], msg: "Price must be greater than or equal to 0" },
      isDecimal: { msg: "Price must be a valid decimal number" }
    }
  },
  availability: {
    type: DataTypes.ENUM('In stock', 'Out of stock'),
    allowNull: false,
    defaultValue: 'In stock',
    validate: {
      isIn: { args: [['In stock', 'Out of stock']], msg: "Availability must be either 'In stock' or 'Out of stock'" }
    }
  },
  
  // Course-specific Fields
  title: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      len: { args: [0, 255], msg: "Course title must be less than 255 characters" }
    }
  },
  shortDescription: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  duration: {
    type: DataTypes.STRING(100),
    allowNull: true,
    validate: {
      len: { args: [0, 100], msg: "Duration must be less than 100 characters" }
    }
  },
  level: {
    type: DataTypes.ENUM('Beginner', 'Intermediate', 'Advanced'),
    allowNull: true,
    validate: {
      isIn: { args: [['Beginner', 'Intermediate', 'Advanced']], msg: "Level must be Beginner, Intermediate, or Advanced" }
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
  
  // Course Modules (JSON field) - SIMPLIFIED
  modules: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: []
  },
  
  // FAQ (JSON field) - SIMPLIFIED
  faqs: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: []
  },
  
  // Product Type
  productType: {
    type: DataTypes.ENUM('physical', 'digital', 'course', 'service'),
    allowNull: false,
    defaultValue: 'physical',
    validate: {
      isIn: { args: [['physical', 'digital', 'course', 'service']], msg: "Product type must be physical, digital, course, or service" }
    }
  },
  
  // Media Fields
  image: {
    type: DataTypes.STRING(500),
    allowNull: false,
    validate: { 
      notEmpty: { msg: "Product image is required" } 
    }
  },
  thumbnails: {
    type: DataTypes.TEXT,
    defaultValue: ''
  },
  
  // SEO and Organization
  slug: {
    type: DataTypes.STRING(300),
    allowNull: false,
    unique: { msg: "Slug must be unique" },
    validate: {
      notEmpty: { msg: "Slug cannot be empty" }
    }
  },
  
  // Feature Flags
  featured: { 
    type: DataTypes.BOOLEAN, 
    allowNull: false, 
    defaultValue: false 
  },
  mostPopular: { 
    type: DataTypes.BOOLEAN, 
    allowNull: false, 
    defaultValue: false 
  },
  
  // Category Reference
  categoryId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'categories',
      key: 'id'
    },
    validate: {
      notEmpty: { msg: "Category ID is required" },
      isInt: { msg: "Category ID must be an integer" }
    }
  },
  
  // Additional Content (for flexible use)
  content: {
    type: DataTypes.JSON,
    allowNull: true,
    defaultValue: {}
  }
}, {
  timestamps: true,
  tableName: 'products',
  indexes: [
    { unique: true, fields: ['name'] },
    { unique: true, fields: ['slug'] },
    { fields: ['categoryId'] },
    { fields: ['featured'] },
    { fields: ['mostPopular'] },
    { fields: ['availability'] },
    { fields: ['price'] },
    { fields: ['productType'] },
    { fields: ['level'] },
    { fields: ['createdAt'] }
  ],
  hooks: {
    beforeValidate: (product) => {
      // Trim string fields only if they exist and are strings
      if (product.name && typeof product.name === 'string') {
        product.name = product.name.trim();
      }
      if (product.slug && typeof product.slug === 'string') {
        product.slug = product.slug.toLowerCase().trim();
      }
      if (product.description && typeof product.description === 'string') {
        product.description = product.description.trim();
      }
      if (product.title && typeof product.title === 'string') {
        product.title = product.title.trim();
      }
      if (product.shortDescription && typeof product.shortDescription === 'string') {
        product.shortDescription = product.shortDescription.trim();
      }
      
      // Ensure JSON fields are properly formatted
      if (product.modules === undefined || product.modules === null) {
        product.modules = [];
      }
      if (product.faqs === undefined || product.faqs === null) {
        product.faqs = [];
      }
      if (product.content === undefined || product.content === null) {
        product.content = {};
      }
    }
  }
});

// Instance Methods
Product.prototype.getThumbnailsArray = function() {
  return this.thumbnails
    ? this.thumbnails.split(',').map(thumb => thumb.trim()).filter(Boolean)
    : [];
};

Product.prototype.addModule = function(moduleData) {
  const modules = this.modules || [];
  modules.push({
    id: Date.now(),
    title: moduleData.title,
    duration: moduleData.duration || '0 min',
    description: moduleData.description || '',
    lessons: moduleData.lessons || [],
    createdAt: new Date()
  });
  this.modules = modules;
  return this.save();
};

Product.prototype.addFAQ = function(faqData) {
  const faqs = this.faqs || [];
  faqs.push({
    id: Date.now(),
    question: faqData.question,
    answer: faqData.answer,
    category: faqData.category || 'General',
    createdAt: new Date()
  });
  this.faqs = faqs;
  return this.save();
};

Product.prototype.getModuleById = function(moduleId) {
  const modules = this.modules || [];
  return modules.find(module => module.id == moduleId);
};

Product.prototype.getFAQsByCategory = function(category) {
  const faqs = this.faqs || [];
  return category ? faqs.filter(faq => faq.category === category) : faqs;
};

Product.prototype.getTotalDuration = function() {
  const modules = this.modules || [];
  return modules.reduce((total, module) => {
    const moduleDuration = this.parseDuration(module.duration || '0');
    const lessonsDuration = (module.lessons || []).reduce((lessonTotal, lesson) => {
      return lessonTotal + this.parseDuration(lesson.duration || '0');
    }, 0);
    return total + moduleDuration + lessonsDuration;
  }, 0);
};

Product.prototype.parseDuration = function(duration) {
  const match = duration.match(/(\d+(?:\.\d+)?)\s*(min|hour|hr)s?/i);
  if (!match) return 0;
  
  const value = parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  
  if (unit === 'min') return value;
  if (unit === 'hour' || unit === 'hr') return value * 60;
  return 0;
};

Product.prototype.toPublicJSON = function() {
  const product = this.toJSON();
  return {
    ...product,
    thumbnails: this.getThumbnailsArray(),
    price: parseFloat(product.price),
    totalDuration: this.getTotalDuration(),
    moduleCount: (this.modules || []).length,
    faqCount: (this.faqs || []).length
  };
};

// Static Methods
Product.getCourses = function(options = {}) {
  return this.findAll({
    where: { productType: 'course' },
    ...options
  });
};

Product.getFeaturedCourses = function(limit = 10) {
  return this.findAll({
    where: { 
      productType: 'course',
      featured: true 
    },
    limit,
    order: [['createdAt', 'DESC']]
  });
};

export default Product;