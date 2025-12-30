-- 001_create_tables.sql

SET XACT_ABORT ON;

BEGIN TRANSACTION;

-- SystemConfig: single-row config table
IF OBJECT_ID('dbo.SystemConfig', 'U') IS NULL
CREATE TABLE dbo.SystemConfig (
  Id INT IDENTITY(1,1) PRIMARY KEY,
  LastSyncTimestamp DATETIMEOFFSET NULL,
  RefreshToken NVARCHAR(MAX) NULL,
  LastRefresh DATETIMEOFFSET NULL,
  LastSuccessfulSync DATETIMEOFFSET NULL,
  CreatedAt DATETIMEOFFSET DEFAULT SYSUTCDATETIME(),
  UpdatedAt DATETIMEOFFSET DEFAULT SYSUTCDATETIME()
);

-- QBO_Invoices header table
IF OBJECT_ID('dbo.QBO_Invoices', 'U') IS NULL
CREATE TABLE dbo.QBO_Invoices (
  QboId NVARCHAR(128) PRIMARY KEY,
  TxnDate DATE NULL,
  CustomerId NVARCHAR(128) NULL,
  TotalAmt DECIMAL(18,4) NULL,
  MetaData_LastUpdatedTime DATETIMEOFFSET NULL,
  CreatedAt DATETIMEOFFSET DEFAULT SYSUTCDATETIME(),
  UpdatedAt DATETIMEOFFSET DEFAULT SYSUTCDATETIME()
);
CREATE INDEX IX_QBO_Invoices_TxnDate ON dbo.QBO_Invoices(TxnDate);
CREATE INDEX IX_QBO_Invoices_CustomerId ON dbo.QBO_Invoices(CustomerId);

-- QBO_InvoiceLines detail table
IF OBJECT_ID('dbo.QBO_InvoiceLines', 'U') IS NULL
CREATE TABLE dbo.QBO_InvoiceLines (
  LineId NVARCHAR(128),
  InvoiceQboId NVARCHAR(128) NOT NULL,
  ItemId NVARCHAR(128) NULL,
  ItemName NVARCHAR(512) NULL,
  Qty DECIMAL(18,4) NULL,
  Amount DECIMAL(18,4) NULL,
  CreatedAt DATETIMEOFFSET DEFAULT SYSUTCDATETIME(),
  UpdatedAt DATETIMEOFFSET DEFAULT SYSUTCDATETIME(),
  CONSTRAINT FK_InvoiceLines_Invoice FOREIGN KEY (InvoiceQboId) REFERENCES dbo.QBO_Invoices(QboId) ON DELETE CASCADE,
  PRIMARY KEY(InvoiceQboId, LineId)
);
CREATE INDEX IX_QBO_InvoiceLines_Invoice ON dbo.QBO_InvoiceLines(InvoiceQboId);
CREATE INDEX IX_QBO_InvoiceLines_ItemId ON dbo.QBO_InvoiceLines(ItemId);

COMMIT TRANSACTION;

-- Seed a single SystemConfig row if none exists
IF NOT EXISTS (SELECT 1 FROM dbo.SystemConfig)
BEGIN
  INSERT INTO dbo.SystemConfig (LastSyncTimestamp, RefreshToken) VALUES (NULL, NULL);
END
