const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middleware/auth");
const { getInvoiceByNumber } = require("../controllers/invoiceController");

router.get("/by-number/:invoiceNumber", authenticateToken, getInvoiceByNumber);
router.put("/:id", authenticateToken, updateInvoice);


module.exports = router;
