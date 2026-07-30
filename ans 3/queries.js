const pool = require('./db/connection');

async function addProduct(name, price, stock, supplierID) {
  const [result] = await pool.query(
    'INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)',
    [name, price, stock, supplierID]
  );
  console.log('Product added, ID:', result.insertId);
}

async function addSale(productID, qty, date) {
  const [result] = await pool.query(
    'INSERT INTO Sales (ProductID, QuantitySold, SaleDate) VALUES (?, ?, ?)',
    [productID, qty, date]
  );
  console.log('Sale recorded, ID:', result.insertId);
}

async function getAllProducts() {
  const [rows] = await pool.query(`
    SELECT p.ProductID, p.ProductName, p.Price, p.StockQuantity,
           s.SupplierName
    FROM Products p
    JOIN Suppliers s ON p.SupplierID = s.SupplierID
  `);
  console.table(rows);
}

async function getSalesByProduct(productID) {
  const [rows] = await pool.query(`
    SELECT s.SaleID, p.ProductName, s.QuantitySold, s.SaleDate
    FROM Sales s
    JOIN Products p ON s.ProductID = p.ProductID
    WHERE s.ProductID = ?
  `, [productID]);
  console.table(rows);
}

async function getLowStockProducts(threshold = 50) {
  const [rows] = await pool.query(
    'SELECT * FROM Products WHERE StockQuantity < ?',
    [threshold]
  );
  console.table(rows);
}

async function updatePrice(productID, newPrice) {
  const [result] = await pool.query(
    'UPDATE Products SET Price = ? WHERE ProductID = ?',
    [newPrice, productID]
  );
  console.log('Rows updated:', result.affectedRows);
}

async function updateStock(productID, newStock) {
  const [result] = await pool.query(
    'UPDATE Products SET StockQuantity = ? WHERE ProductID = ?',
    [newStock, productID]
  );
  console.log('Rows updated:', result.affectedRows);
}

async function deleteProduct(productID) {
  const [result] = await pool.query(
    'DELETE FROM Products WHERE ProductID = ?',
    [productID]
  );
  console.log('Rows deleted:', result.affectedRows);
}

async function getTotalSalesPerProduct() {
  const [rows] = await pool.query(`
    SELECT p.ProductName,
           SUM(s.QuantitySold)              AS TotalUnitsSold,
           SUM(s.QuantitySold * p.Price)    AS TotalRevenue
    FROM Sales s
    JOIN Products p ON s.ProductID = p.ProductID
    GROUP BY p.ProductID
    ORDER BY TotalRevenue DESC
  `);
  console.table(rows);
}

async function main() {
  console.log('\n--- All Products ---');
  await getAllProducts();

  console.log('\n--- Add a new product ---');
  await addProduct('Scissors', 7.50, 80, 2);

  console.log('\n--- Record a sale ---');
  await addSale(2, 25, '2025-02-01');

  console.log('\n--- Low stock (< 50 units) ---');
  await getLowStockProducts(50);

  console.log('\n--- Update price of ProductID 1 ---');
  await updatePrice(1, 6.49);

  console.log('\n--- Sales summary per product ---');
  await getTotalSalesPerProduct();

  await pool.end();
}

main().catch(console.error);
