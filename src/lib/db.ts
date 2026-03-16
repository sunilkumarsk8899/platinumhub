import mysql, { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { randomUUID } from "crypto";

type QueryValue = string | number | boolean | Date | null;
const SCHEMA_STATEMENTS = [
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
] as const;

export interface DbProduct {
  id: string;
  name: string;
  niche: string;
  affiliateNetwork: string;
  affiliateLink: string;
  description: string;
  price: number | null;
  commission: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DbImage {
  id: string;
  filename: string;
  productId: string;
  createdAt: string;
}

export interface DbProductWithImages extends DbProduct {
  images: DbImage[];
}

export interface DbPost {
  id: string;
  productId: string;
  platform: string;
  niche: string;
  templateId: string | null;
  aiEnhanced: boolean;
  pinTitle: string | null;
  pinDescription: string | null;
  pinHashtags: string | null;
  pinImagePrompt: string | null;
  redditTitle: string | null;
  redditBody: string | null;
  redditSubreddits: string | null;
  imageId: string | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DbPostWithRelations extends DbPost {
  imageFilename: string | null;
  product: {
    name: string;
    affiliateLink: string;
  };
}

interface ProductRow extends RowDataPacket {
  id: string;
  name: string;
  niche: string;
  affiliateNetwork: string;
  affiliateLink: string;
  description: string | null;
  price: string | number | null;
  commission: string | number | null;
  isActive: number | boolean;
  createdAt: string;
  updatedAt: string;
}

interface ImageRow extends RowDataPacket {
  id: string;
  filename: string;
  productId: string;
  createdAt: string;
}

interface PostRow extends RowDataPacket {
  id: string;
  productId: string;
  platform: string;
  niche: string;
  templateId: string | null;
  aiEnhanced: number | boolean;
  pinTitle: string | null;
  pinDescription: string | null;
  pinHashtags: string | null;
  pinImagePrompt: string | null;
  redditTitle: string | null;
  redditBody: string | null;
  redditSubreddits: string | null;
  imageId: string | null;
  isFavorite: number | boolean;
  createdAt: string;
  updatedAt: string;
}

interface PostWithJoinRow extends PostRow {
  imageFilename: string | null;
  productName: string;
  productAffiliateLink: string;
}

interface SettingRow extends RowDataPacket {
  id: string;
  key: string;
  value: string;
  createdAt: string;
  updatedAt: string;
}

declare global {
  var mysqlPool: mysql.Pool | undefined;
  var mysqlSchemaInitPromise: Promise<void> | undefined;
}

function getPool() {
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

  if (globalThis.mysqlPool) {
    return globalThis.mysqlPool;
  }

  const url = new URL(databaseUrl);

  const pool = mysql.createPool({
    host: url.hostname,
    port: url.port ? Number(url.port) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ""),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
    dateStrings: true,
  });

  if (process.env.NODE_ENV !== "production") {
    globalThis.mysqlPool = pool;
  }

  return pool;
}

async function queryRows<T extends RowDataPacket>(sql: string, values: QueryValue[] = []) {
  await ensureSchema();
  const [rows] = await getPool().query<T[]>(sql, values);
  return rows;
}

async function execute(sql: string, values: QueryValue[] = []) {
  await ensureSchema();
  const [result] = await getPool().execute<ResultSetHeader>(sql, values);
  return result;
}

async function ensureSchema() {
  if (!globalThis.mysqlSchemaInitPromise) {
    globalThis.mysqlSchemaInitPromise = (async () => {
      const pool = getPool();

      try {
        for (const statement of SCHEMA_STATEMENTS) {
          await pool.query(statement);
        }
      } catch (error) {
        globalThis.mysqlSchemaInitPromise = undefined;
        throw error;
      }
    })();
  }

  return globalThis.mysqlSchemaInitPromise;
}

export async function initDatabase() {
  await ensureSchema();
  return { ok: true };
}

function toNumber(value: string | number | null) {
  return value === null ? null : Number(value);
}

function mapProduct(row: ProductRow): DbProduct {
  return {
    id: row.id,
    name: row.name,
    niche: row.niche,
    affiliateNetwork: row.affiliateNetwork,
    affiliateLink: row.affiliateLink,
    description: row.description ?? "",
    price: toNumber(row.price),
    commission: toNumber(row.commission),
    isActive: Boolean(row.isActive),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapImage(row: ImageRow): DbImage {
  return {
    id: row.id,
    filename: row.filename,
    productId: row.productId,
    createdAt: row.createdAt,
  };
}

function mapPost(row: PostRow): DbPost {
  return {
    id: row.id,
    productId: row.productId,
    platform: row.platform,
    niche: row.niche,
    templateId: row.templateId,
    aiEnhanced: Boolean(row.aiEnhanced),
    pinTitle: row.pinTitle,
    pinDescription: row.pinDescription,
    pinHashtags: row.pinHashtags,
    pinImagePrompt: row.pinImagePrompt,
    redditTitle: row.redditTitle,
    redditBody: row.redditBody,
    redditSubreddits: row.redditSubreddits,
    imageId: row.imageId,
    isFavorite: Boolean(row.isFavorite),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function mapPostWithRelations(row: PostWithJoinRow): DbPostWithRelations {
  return {
    ...mapPost(row),
    imageFilename: row.imageFilename,
    product: {
      name: row.productName,
      affiliateLink: row.productAffiliateLink,
    },
  };
}

export async function listProducts(filters?: { niche?: string | null; network?: string | null }) {
  const where: string[] = [];
  const values: QueryValue[] = [];

  if (filters?.niche) {
    where.push("niche = ?");
    values.push(filters.niche);
  }

  if (filters?.network) {
    where.push("affiliateNetwork = ?");
    values.push(filters.network);
  }

  const sql = `
    SELECT *
    FROM products
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY createdAt DESC
  `;

  const rows = await queryRows<ProductRow>(sql, values);
  return rows.map(mapProduct);
}

export async function listActiveProductsForDailyPlan() {
  const rows = await queryRows<ProductRow>(
    `
      SELECT *
      FROM products
      WHERE isActive = 1
      ORDER BY createdAt DESC
    `
  );

  return rows.map(mapProduct);
}

export async function getProductById(id: string) {
  const rows = await queryRows<ProductRow>("SELECT * FROM products WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? mapProduct(rows[0]) : null;
}

export async function getProductWithImagesById(id: string) {
  const product = await getProductById(id);

  if (!product) {
    return null;
  }

  const images = await listImages(id);
  return {
    ...product,
    images,
  } satisfies DbProductWithImages;
}

export async function createProduct(data: {
  name: string;
  niche: string;
  affiliateNetwork: string;
  affiliateLink: string;
  description: string;
  price: number | null;
  commission: number | null;
}) {
  const id = randomUUID();

  await execute(
    `
      INSERT INTO products (
        id, name, niche, affiliateNetwork, affiliateLink, description, price, commission, isActive
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `,
    [
      id,
      data.name,
      data.niche,
      data.affiliateNetwork,
      data.affiliateLink,
      data.description,
      data.price,
      data.commission,
    ]
  );

  return getProductById(id);
}

export async function updateProduct(
  id: string,
  data: {
    name: string;
    niche: string;
    affiliateNetwork: string;
    affiliateLink: string;
    description: string;
    price: number | null;
    commission: number | null;
  }
) {
  await execute(
    `
      UPDATE products
      SET
        name = ?,
        niche = ?,
        affiliateNetwork = ?,
        affiliateLink = ?,
        description = ?,
        price = ?,
        commission = ?,
        updatedAt = CURRENT_TIMESTAMP(3)
      WHERE id = ?
    `,
    [
      data.name,
      data.niche,
      data.affiliateNetwork,
      data.affiliateLink,
      data.description,
      data.price,
      data.commission,
      id,
    ]
  );

  return getProductById(id);
}

export async function deleteProduct(id: string) {
  await execute("DELETE FROM products WHERE id = ?", [id]);
}

export async function listImages(productId?: string | null) {
  const rows = productId
    ? await queryRows<ImageRow>(
        "SELECT * FROM images WHERE productId = ? ORDER BY createdAt DESC",
        [productId]
      )
    : await queryRows<ImageRow>("SELECT * FROM images ORDER BY createdAt DESC");

  return rows.map(mapImage);
}

export async function getImageById(id: string) {
  const rows = await queryRows<ImageRow>("SELECT * FROM images WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? mapImage(rows[0]) : null;
}

export async function createImage(filename: string, productId: string) {
  const id = randomUUID();

  await execute(
    "INSERT INTO images (id, filename, productId) VALUES (?, ?, ?)",
    [id, filename, productId]
  );

  return getImageById(id);
}

export async function deleteImage(id: string) {
  await execute("DELETE FROM images WHERE id = ?", [id]);
}

function buildPostQuery(filters: {
  platform?: string | null;
  niche?: string | null;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  order?: "asc" | "desc";
}) {
  const where: string[] = [];
  const values: QueryValue[] = [];

  if (filters.platform) {
    where.push("posts.platform = ?");
    values.push(filters.platform);
  }

  if (filters.niche) {
    where.push("posts.niche = ?");
    values.push(filters.niche);
  }

  if (filters.startDate) {
    where.push("posts.createdAt >= ?");
    values.push(filters.startDate);
  }

  if (filters.endDate) {
    where.push("posts.createdAt < ?");
    values.push(filters.endDate);
  }

  const order = filters.order === "asc" ? "ASC" : "DESC";
  const limitClause = typeof filters.limit === "number" ? `LIMIT ${filters.limit}` : "";

  return {
    sql: `
      SELECT
        posts.*,
        products.name AS productName,
        products.affiliateLink AS productAffiliateLink,
        images.filename AS imageFilename
      FROM posts
      INNER JOIN products ON products.id = posts.productId
      LEFT JOIN images ON images.id = posts.imageId
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY posts.createdAt ${order}
      ${limitClause}
    `,
    values,
  };
}

export async function listPosts(filters?: { platform?: string | null; niche?: string | null }) {
  const { sql, values } = buildPostQuery({
    platform: filters?.platform,
    niche: filters?.niche,
    order: "desc",
  });

  const rows = await queryRows<PostWithJoinRow>(sql, values);
  return rows.map(mapPostWithRelations);
}

export async function listPostsForMonth(startDate: Date, endDate: Date) {
  const { sql, values } = buildPostQuery({
    startDate,
    endDate,
    order: "asc",
  });

  const rows = await queryRows<PostWithJoinRow>(sql, values);
  return rows.map(mapPostWithRelations);
}

export async function listPostsForDateRange(startDate: Date, endDate: Date) {
  const rows = await queryRows<PostRow>(
    `
      SELECT *
      FROM posts
      WHERE createdAt >= ? AND createdAt < ?
      ORDER BY createdAt DESC
    `,
    [startDate, endDate]
  );

  return rows.map(mapPost);
}

export async function listRecentPosts(limit: number) {
  const rows = await queryRows<PostRow>(
    `
      SELECT *
      FROM posts
      ORDER BY createdAt DESC
      LIMIT ${limit}
    `
  );

  return rows.map(mapPost);
}

export async function getPostById(id: string) {
  const rows = await queryRows<PostRow>("SELECT * FROM posts WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? mapPost(rows[0]) : null;
}

export async function createPost(data: {
  productId: string;
  platform: string;
  niche: string;
  templateId?: string | null;
  aiEnhanced?: boolean;
  pinTitle?: string | null;
  pinDescription?: string | null;
  pinHashtags?: string | null;
  pinImagePrompt?: string | null;
  redditTitle?: string | null;
  redditBody?: string | null;
  redditSubreddits?: string | null;
  imageId?: string | null;
  isFavorite?: boolean;
}) {
  const id = randomUUID();

  await execute(
    `
      INSERT INTO posts (
        id, productId, platform, niche, templateId, aiEnhanced, pinTitle, pinDescription,
        pinHashtags, pinImagePrompt, redditTitle, redditBody, redditSubreddits, imageId, isFavorite
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      id,
      data.productId,
      data.platform,
      data.niche,
      data.templateId ?? null,
      data.aiEnhanced ? 1 : 0,
      data.pinTitle ?? null,
      data.pinDescription ?? null,
      data.pinHashtags ?? null,
      data.pinImagePrompt ?? null,
      data.redditTitle ?? null,
      data.redditBody ?? null,
      data.redditSubreddits ?? null,
      data.imageId ?? null,
      data.isFavorite ? 1 : 0,
    ]
  );

  return getPostById(id);
}

export async function updatePost(id: string, body: Record<string, unknown>) {
  const allowedFields = [
    "productId",
    "platform",
    "niche",
    "templateId",
    "aiEnhanced",
    "pinTitle",
    "pinDescription",
    "pinHashtags",
    "pinImagePrompt",
    "redditTitle",
    "redditBody",
    "redditSubreddits",
    "imageId",
    "isFavorite",
  ] as const;

  const assignments: string[] = [];
  const values: QueryValue[] = [];

  for (const field of allowedFields) {
    if (!(field in body)) {
      continue;
    }

    let value = body[field];

    if (field === "pinHashtags" || field === "redditSubreddits") {
      if (Array.isArray(value)) {
        value = JSON.stringify(value);
      }
    }

    if (field === "aiEnhanced" || field === "isFavorite") {
      value = value ? 1 : 0;
    }

    assignments.push(`${field} = ?`);
    values.push((value as QueryValue) ?? null);
  }

  if (assignments.length === 0) {
    return getPostById(id);
  }

  assignments.push("updatedAt = CURRENT_TIMESTAMP(3)");
  values.push(id);

  await execute(
    `
      UPDATE posts
      SET ${assignments.join(", ")}
      WHERE id = ?
    `,
    values
  );

  return getPostById(id);
}

export async function deletePost(id: string) {
  await execute("DELETE FROM posts WHERE id = ?", [id]);
}

export async function countProducts() {
  const rows = await queryRows<RowDataPacket>("SELECT COUNT(*) AS total FROM products");
  return Number(rows[0].total);
}

export async function countPosts() {
  const rows = await queryRows<RowDataPacket>("SELECT COUNT(*) AS total FROM posts");
  return Number(rows[0].total);
}

export async function countPostsSince(startDate: Date) {
  const rows = await queryRows<RowDataPacket>(
    "SELECT COUNT(*) AS total FROM posts WHERE createdAt >= ?",
    [startDate]
  );
  return Number(rows[0].total);
}

export async function getSetting(key: string) {
  const rows = await queryRows<SettingRow>(
    "SELECT * FROM settings WHERE `key` = ? LIMIT 1",
    [key]
  );

  return rows[0] ?? null;
}

export async function listSettings() {
  return queryRows<SettingRow>("SELECT * FROM settings ORDER BY `key` ASC");
}

export async function upsertSetting(key: string, value: string) {
  await execute(
    `
      INSERT INTO settings (id, \`key\`, value)
      VALUES (?, ?, ?)
      ON DUPLICATE KEY UPDATE
        value = VALUES(value),
        updatedAt = CURRENT_TIMESTAMP(3)
    `,
    [randomUUID(), key, value]
  );
}
