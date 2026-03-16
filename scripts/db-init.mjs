import mysql from "mysql2/promise";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

if (
  databaseUrl.includes("DB_USER") ||
  databaseUrl.includes("DB_PASSWORD") ||
  databaseUrl.includes("DB_HOST") ||
  databaseUrl.includes("DB_NAME")
) {
  throw new Error("DATABASE_URL still contains placeholder values");
}

const statements = [
  `CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    niche VARCHAR(50) NOT NULL,
    affiliateNetwork VARCHAR(50) NOT NULL,
    affiliateLink TEXT NOT NULL,
    description TEXT NOT NULL,
    price DECIMAL(10,2) NULL,
    commission DECIMAL(10,2) NULL,
    isActive TINYINT(1) NOT NULL DEFAULT 1,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_products_niche (niche),
    KEY idx_products_affiliateNetwork (affiliateNetwork)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS images (
    id VARCHAR(36) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    productId VARCHAR(36) NOT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_images_productId (productId),
    CONSTRAINT fk_images_product
      FOREIGN KEY (productId) REFERENCES products(id)
      ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS posts (
    id VARCHAR(36) NOT NULL,
    productId VARCHAR(36) NOT NULL,
    platform VARCHAR(50) NOT NULL,
    niche VARCHAR(50) NOT NULL,
    templateId VARCHAR(255) NULL,
    aiEnhanced TINYINT(1) NOT NULL DEFAULT 0,
    pinTitle VARCHAR(255) NULL,
    pinDescription TEXT NULL,
    pinHashtags TEXT NULL,
    pinImagePrompt TEXT NULL,
    redditTitle VARCHAR(255) NULL,
    redditBody LONGTEXT NULL,
    redditSubreddits TEXT NULL,
    imageId VARCHAR(36) NULL,
    isFavorite TINYINT(1) NOT NULL DEFAULT 0,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_posts_platform (platform),
    KEY idx_posts_niche (niche),
    KEY idx_posts_productId (productId),
    KEY idx_posts_createdAt (createdAt),
    KEY idx_posts_imageId (imageId),
    CONSTRAINT fk_posts_product
      FOREIGN KEY (productId) REFERENCES products(id)
      ON DELETE CASCADE,
    CONSTRAINT fk_posts_image
      FOREIGN KEY (imageId) REFERENCES images(id)
      ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS settings (
    id VARCHAR(36) NOT NULL,
    \`key\` VARCHAR(191) NOT NULL,
    value LONGTEXT NOT NULL,
    createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uniq_settings_key (\`key\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

const url = new URL(databaseUrl);
const pool = mysql.createPool({
  host: url.hostname,
  port: url.port ? Number(url.port) : 3306,
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.replace(/^\//, ""),
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  charset: "utf8mb4",
});

try {
  for (const statement of statements) {
    await pool.query(statement);
  }

  console.log("Database tables are ready.");
} finally {
  await pool.end();
}
