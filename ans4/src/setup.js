import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const {
  DB_HOST = 'localhost',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'retail_store',
  STORE_MANAGER_PASSWORD = 'Manager@123'
} = process.env;

let pool;

async function ensureDatabase() {
  const connection = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    multipleStatements: true
  });

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;`);
  await connection.end();
}

async function getPool() {
  if (!pool) {
    await ensureDatabase();
    pool = mysql.createPool({
      host: DB_HOST,
      port: Number(DB_PORT),
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      multipleStatements: true
    });
  }
  return pool;
}

async function createTables() {
  const conn = await getPool();
  await conn.query(`
    CREATE TABLE IF NOT EXISTS Suppliers (
      SupplierID INT PRIMARY KEY AUTO_INCREMENT,
      SupplierName VARCHAR(255) NOT NULL,
      ContactNumber VARCHAR(50)
    );

    CREATE TABLE IF NOT EXISTS Products (
      ProductID INT PRIMARY KEY AUTO_INCREMENT,
      ProductName VARCHAR(255) NOT NULL,
      Price DECIMAL(10,2) NOT NULL,
      StockQuantity INT NOT NULL DEFAULT 0,
      SupplierID INT,
      FOREIGN KEY (SupplierID) REFERENCES Suppliers(SupplierID)
    );

    CREATE TABLE IF NOT EXISTS Sales (
      SaleID INT PRIMARY KEY AUTO_INCREMENT,
      ProductID INT,
      QuantitySold INT NOT NULL,
      SaleDate DATE NOT NULL,
      FOREIGN KEY (ProductID) REFERENCES Products(ProductID)
    );
  `);
  console.log('✅ 1. Tables created successfully.');
}

async function addCategoryColumn() {
  const conn = await getPool();
  await conn.query(`ALTER TABLE Products ADD COLUMN IF NOT EXISTS Category VARCHAR(100);`);
  console.log('✅ 2. Column "Category" added to Products.');
}

async function dropCategoryColumn() {
  const conn = await getPool();
  await conn.query(`ALTER TABLE Products DROP COLUMN IF EXISTS Category;`);
  console.log('✅ 3. Column "Category" removed from Products.');
}

async function changeContactNumber() {
  const conn = await getPool();
  await conn.query(`ALTER TABLE Suppliers MODIFY COLUMN ContactNumber VARCHAR(15);`);
  console.log('✅ 4. ContactNumber changed to VARCHAR(15).');
}

async function addNotNullProductName() {
  const conn = await getPool();
  await conn.query(`ALTER TABLE Products MODIFY COLUMN ProductName VARCHAR(255) NOT NULL;`);
  console.log('✅ 5. NOT NULL constraint applied to ProductName.');
}

async function basicInserts() {
  const conn = await getPool();

  await conn.query(
    `INSERT INTO Suppliers (SupplierName, ContactNumber)
     SELECT 'FreshFoods', '01001234567'
     WHERE NOT EXISTS (
       SELECT 1 FROM Suppliers WHERE SupplierName = 'FreshFoods'
     );`
  );

  const [[supplier]] = await conn.query(
    `SELECT SupplierID FROM Suppliers WHERE SupplierName = 'FreshFoods' LIMIT 1;`
  );

  await conn.query(
    `INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID)
     SELECT * FROM (SELECT 'Milk', 15.00, 50, ?) AS tmp
     WHERE NOT EXISTS (SELECT 1 FROM Products WHERE ProductName = 'Milk');`,
    [supplier.SupplierID]
  );

  await conn.query(
    `INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID)
     SELECT * FROM (SELECT 'Bread', 10.00, 30, ?) AS tmp
     WHERE NOT EXISTS (SELECT 1 FROM Products WHERE ProductName = 'Bread');`,
    [supplier.SupplierID]
  );

  await conn.query(
    `INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID)
     SELECT * FROM (SELECT 'Eggs', 20.00, 40, ?) AS tmp
     WHERE NOT EXISTS (SELECT 1 FROM Products WHERE ProductName = 'Eggs');`,
    [supplier.SupplierID]
  );

  const [[milk]] = await conn.query(
    `SELECT ProductID FROM Products WHERE ProductName = 'Milk' LIMIT 1;`
  );

  await conn.query(
    `INSERT INTO Sales (ProductID, QuantitySold, SaleDate)
     SELECT ?, 2, '2025-05-20'
     WHERE NOT EXISTS (
       SELECT 1 FROM Sales
       WHERE ProductID = ? AND QuantitySold = 2 AND SaleDate = '2025-05-20'
     );`,
    [milk.ProductID, milk.ProductID]
  );

  console.log("✅ 6. Inserts completed (FreshFoods, products, and sale).");
}

async function updateBreadPrice() {
  const conn = await getPool();
  const [result] = await conn.query(
    `UPDATE Products SET Price = 25.00 WHERE ProductName = 'Bread';`
  );
  console.log(`✅ 7. 'Bread' price updated (${result.affectedRows} row affected).`);
}

async function deleteEggs() {
  const conn = await getPool();
  const [result] = await conn.query(
    `DELETE FROM Products WHERE ProductName = 'Eggs';`
  );
  console.log(`✅ 8. Product 'Eggs' deleted (${result.affectedRows} row affected).`);
}

async function totalQtySoldPerProduct() {
  const conn = await getPool();
  const [rows] = await conn.query(`
    SELECT p.ProductName, COALESCE(SUM(s.QuantitySold), 0) AS TotalQuantitySold
    FROM Products p
    LEFT JOIN Sales s ON p.ProductID = s.ProductID
    GROUP BY p.ProductID, p.ProductName
    ORDER BY TotalQuantitySold DESC;
  `);
  console.log('✅ 9. Total quantity sold per product:');
  console.table(rows);
}

async function highestStockProduct() {
  const conn = await getPool();
  const [rows] = await conn.query(`
    SELECT ProductID, ProductName, StockQuantity
    FROM Products
    ORDER BY StockQuantity DESC
    LIMIT 1;
  `);
  console.log('✅ 10. Product with highest stock:');
  console.table(rows);
}

async function suppliersStartingWithF() {
  const conn = await getPool();
  const [rows] = await conn.query(
    `SELECT * FROM Suppliers WHERE SupplierName LIKE 'F%';`
  );
  console.log("✅ 11. Suppliers starting with 'F':");
  console.table(rows);
}

async function unsoldProducts() {
  const conn = await getPool();
  const [rows] = await conn.query(`
    SELECT p.ProductID, p.ProductName, p.Price, p.StockQuantity
    FROM Products p
    LEFT JOIN Sales s ON p.ProductID = s.ProductID
    WHERE s.SaleID IS NULL;
  `);
  console.log('✅ 12. Products never sold:');
  console.table(rows);
}

async function salesWithProductDetails() {
  const conn = await getPool();
  const [rows] = await conn.query(`
    SELECT s.SaleID, p.ProductName, s.QuantitySold, s.SaleDate
    FROM Sales s
    JOIN Products p ON s.ProductID = p.ProductID
    ORDER BY s.SaleDate;
  `);
  console.log('✅ 13. All sales with product details:');
  console.table(rows);
}

async function createUserAndGrant() {
  const conn = await getPool();
  await conn.query(`
    CREATE USER IF NOT EXISTS 'store_manager'@'%'
    IDENTIFIED BY '${STORE_MANAGER_PASSWORD}';

    GRANT SELECT, INSERT, UPDATE
    ON ${DB_NAME}.*
    TO 'store_manager'@'%';

    FLUSH PRIVILEGES;
  `);
  console.log('✅ 14. User "store_manager" created with SELECT, INSERT, UPDATE.');
}

async function revokeUpdate() {
  const conn = await getPool();
  await conn.query(`
    REVOKE UPDATE
    ON ${DB_NAME}.*
    FROM 'store_manager'@'%';

    FLUSH PRIVILEGES;
  `);
  console.log('✅ 15. UPDATE permission revoked from "store_manager".');
}

async function grantDeleteOnSales() {
  const conn = await getPool();
  await conn.query(`
    GRANT DELETE
    ON ${DB_NAME}.Sales
    TO 'store_manager'@'%';

    FLUSH PRIVILEGES;
  `);
  console.log('✅ 16. DELETE permission granted on Sales table to "store_manager".');
}

async function main() {
  try {
    await createTables();
    await addCategoryColumn();
    await dropCategoryColumn();
    await changeContactNumber();
    await addNotNullProductName();
    await basicInserts();
    await updateBreadPrice();
    await deleteEggs();
    await totalQtySoldPerProduct();
    await highestStockProduct();
    await suppliersStartingWithF();
    await unsoldProducts();
    await salesWithProductDetails();
    await createUserAndGrant();
    await revokeUpdate();
    await grantDeleteOnSales();
  } catch (err) {
    console.error('❌ Error:', err.message);
  } finally {
    if (pool) {
      await pool.end();
    }
    console.log('\nAll tasks completed. Connection closed.');
  }
}

main();
