import Blog from "../models/blog-model.js";
import fs from "fs";
import path from "path";

// Helper to get image path relative to project root
const getImagePath = (image) => path.join(process.cwd(), image);

export const getBlog = async (req, res) => {
  try {
    const blogs = await Blog.findAll();

    // Prepend backend URL for frontend if image exists
    const host = process.env.HOST_URL || "http://localhost:8000";
    const blogsWithFullImage = blogs.map(blog => ({
      ...blog.toJSON(),
      image: blog.image ? `${host}/${blog.image.replace(/\\/g, "/")}` : null
    }));

    res.status(200).json(blogsWithFullImage);
  } catch (error) {
    res.status(500).json({ message: "Unable to get blogs", error });
  }
};

export const getBlogById = async (req, res) => {
  const { id } = req.params;
  try {
    const blog = await Blog.findByPk(id);
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    const host = process.env.HOST_URL || "http://localhost:8000";
    const blogData = {
      ...blog.toJSON(),
      image: blog.image ? `${host}/${blog.image.replace(/\\/g, "/")}` : null
    };

    res.status(200).json(blogData);
  } catch (error) {
    res.status(500).json({ message: "Unable to get blog", error });
  }
};

export const getBlogBySlug = async (req, res) => {
  const { slug } = req.params;
  try {
    const blog = await Blog.findOne({ where: { slug } });
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    const host = process.env.HOST_URL || "http://localhost:8000";
    const blogData = {
      ...blog.toJSON(),
      image: blog.image ? `${host}/${blog.image.replace(/\\/g, "/")}` : null
    };

    res.status(200).json(blogData);
  } catch (error) {
    res.status(500).json({ message: "Unable to get blog", error });
  }
};

export const addBlog = async (req, res) => {
  const { name, description, slug } = req.body;
  const image = req.file ? req.file.path.replace(/\\/g, "/") : null;

  try {
    const newBlog = await Blog.create({ name, description, slug, image });
    res.status(201).json(newBlog);
  } catch (error) {
    res.status(500).json({ message: "Unable to add blog", error });
  }
};

export const updateBlog = async (req, res) => {
  const { name, description, slug } = req.body;
  const { id } = req.params;
  const newImage = req.file ? req.file.path.replace(/\\/g, "/") : null;

  try {
    const blog = await Blog.findByPk(id);
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    // Delete old image if new one is uploaded
    if (newImage && blog.image && fs.existsSync(getImagePath(blog.image))) {
      fs.unlinkSync(getImagePath(blog.image));
    }

    await blog.update({ name, description, slug, image: newImage || blog.image });
    res.status(200).json({ message: "Blog updated successfully", blog });
  } catch (error) {
    res.status(500).json({ message: "Unable to update blog", error });
  }
};

export const deleteBlog = async (req, res) => {
  const { id } = req.params;

  try {
    const blog = await Blog.findByPk(id);
    if (!blog) return res.status(404).json({ message: "Blog not found" });

    if (blog.image && fs.existsSync(getImagePath(blog.image))) {
      fs.unlinkSync(getImagePath(blog.image));
    }

    await blog.destroy();
    res.status(200).json({ message: "Blog deleted successfully", blog });
  } catch (error) {
    res.status(500).json({ message: "Unable to delete blog", error });
  }
};
