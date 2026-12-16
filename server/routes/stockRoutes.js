
const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");

const {
  updateStock,
  getStockMovements,
} = require("../controllers/stockController");

router.use(protect);

router.post("/", updateStock);
router.get("/history", getStockMovements);

module.exports = router;
