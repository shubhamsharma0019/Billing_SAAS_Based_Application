// Generate unique invoice number
function generateInvoiceNumber() {
  const prefix = 'INV';
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}-${timestamp}-${random}`;
}

// Generate unique quotation number
function generateQuotationNumber() {
  const prefix = 'QUO';
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}-${timestamp}-${random}`;
}

// Generate unique client ID
function generateClientId() {
  const prefix = 'CLI';
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `${prefix}-${timestamp}-${random}`;
}

module.exports = {
  generateInvoiceNumber,
  generateQuotationNumber,
  generateClientId
};