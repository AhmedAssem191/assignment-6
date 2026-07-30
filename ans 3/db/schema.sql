CREATE DATABASE IF NOT EXISTS retail_store;
USE retail_store;

CREATE TABLE Suppliers (
  SupplierID     INT PRIMARY KEY AUTO_INCREMENT,
  SupplierName   VARCHAR(255) NOT NULL,
  ContactNumber  VARCHAR(50)
);

CREATE TABLE Products (
  ProductID      INT PRIMARY KEY AUTO_INCREMENT,
  ProductName    VARCHAR(255) NOT NULL,
  Price          DECIMAL(10,2) NOT NULL,
  StockQuantity  INT NOT NULL DEFAULT 0,
  SupplierID     INT,
  FOREIGN KEY (SupplierID) REFERENCES Suppliers(SupplierID)
);

CREATE TABLE Sales (
  SaleID         INT PRIMARY KEY AUTO_INCREMENT,
  ProductID      INT,
  QuantitySold   INT NOT NULL,
  SaleDate       DATE NOT NULL,
  FOREIGN KEY (ProductID) REFERENCES Products(ProductID)
);
