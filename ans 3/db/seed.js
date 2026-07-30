const pool = require('./connection');

async function seed() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      INSERT INTO Suppliers (SupplierName, ContactNumber) VALUES
      ('Alpha Supplies', '01012345678'),
      ('Beta Traders',   '01098765432')
    `);

    await conn.query(`
      INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES
      ('Notebook',   5.99,  100, 1),
      ('Pen',        1.49,  500, 1),
      ('Stapler',   12.00,   50, 2),
      ('Tape Roll',  3.25,  200, 2)
    `);

    await conn.query(`
      INSERT INTO Sales (ProductID, QuantitySold, SaleDate) VALUES
      (1, 10, '2025-01-05'),
      (2, 50, '2025-01-06'),
      (3,  5, '2025-01-07'),
      (1, 20, '2025-01-08')
    `);

    console.log('Seed data inserted successfully.');
  } finally {
    conn.release();
    await pool.end();
  }
}

seed().catch(console.error);
