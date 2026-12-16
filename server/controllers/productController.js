
const Product = require("../models/Product");

// Get all products belonging to logged-in user
exports.getProducts = async (req, res) => {
  try {
    const products = await Product.find({ owner: req.user.id })
      .sort({ createdAt: -1 });

    res.status(200).json(products);
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch products" });
  }
};

// Add new product
exports.createProduct = async (req, res) => {
  try {
    const {
      name,
      sku,
      category,
      description,
      price,
      quantity,
      reorderLevel,
    } = req.body;

    if (!name || !sku || !category || price == null || quantity == null) {
      return res.status(400).json({
        message: "Please provide all required product details",
      });
    }

    if (Number(price) < 0 || Number(quantity) < 0) {
      return res.status(400).json({
        message: "Price and quantity cannot be negative",
      });
    }

    const existingProduct = await Product.findOne({
      sku: sku.trim(),
      owner: req.user.id,
    });

    if (existingProduct) {
      return res.status(409).json({
        message: "SKU already exists",
      });
    }

    const product = await Product.create({
      name,
      sku,
      category,
      description,
      price: Number(price),
      quantity: Number(quantity),
      reorderLevel: reorderLevel ?? 10,
      owner: req.user.id,
    });

    res.status(201).json({
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to create product" });
  }
};

// Update product
exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      owner: req.user.id,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    const allowedFields = [
      "name",
      "category",
      "description",
      "price",
      "reorderLevel",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    }

    await product.save();

    res.status(200).json({
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    res.status(400).json({ message: "Failed to update product" });
  }
};

// Delete product
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to delete product" });
  }
};
