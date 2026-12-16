
const Product = require("../models/Product");
const StockMovement = require("../models/StockMovement");

// Stock IN / Stock OUT
const updateStock = async (req, res) => {
  try {
    const { productId, type, quantity, note } = req.body;

    if (!productId || !["IN", "OUT"].includes(type)) {
      return res.status(400).json({
        message: "Valid productId and type (IN or OUT) are required",
      });
    }

    const amount = Number(quantity);

    if (!Number.isInteger(amount) || amount <= 0) {
      return res.status(400).json({
        message: "Quantity must be a positive whole number",
      });
    }

    // Find product belonging to logged-in user
    const product = await Product.findOne({
      _id: productId,
      owner: req.user.id,
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    let updatedProduct;

    if (type === "IN") {
      updatedProduct = await Product.findOneAndUpdate(
        { _id: productId, owner: req.user.id },
        { $inc: { quantity: amount } },
        { new: true, runValidators: true }
      );
    } else {
      // Prevent stock from becoming negative
      updatedProduct = await Product.findOneAndUpdate(
        {
          _id: productId,
          owner: req.user.id,
          quantity: { $gte: amount },
        },
        { $inc: { quantity: -amount } },
        { new: true, runValidators: true }
      );

      if (!updatedProduct) {
        return res.status(400).json({
          message: "Insufficient stock available",
        });
      }
    }

    // Save movement history
    const movement = await StockMovement.create({
      product: productId,
      user: req.user.id,
      type,
      quantity: amount,
      note: note || "",
    });

    res.status(200).json({
      message: `Stock ${type} successful`,
      product: updatedProduct,
      movement,
    });
  } catch (error) {
    res.status(500).json({
      message: "Stock update failed",
      error: error.message,
    });
  }
};

// Get stock movement history
const getStockMovements = async (req, res) => {
  try {
    const movements = await StockMovement.find({
      user: req.user.id,
    })
      .populate("product", "name sku")
      .sort({ createdAt: -1 });

    res.status(200).json(movements);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch stock history",
      error: error.message,
    });
  }
};

module.exports = {
  updateStock,
  getStockMovements,
};
