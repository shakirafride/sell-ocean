// Database query optimization helpers
// Reduces database load and improves response time

// Connection pooling configuration
export const dbPoolConfig = {
  max: 20, // Maximum connections
  min: 5, // Minimum connections
  idle: 10000, // Close idle connections after 10s
  acquire: 30000, // Max time to acquire connection
  evict: 1000, // Check for idle connections every 1s
};

// Batch query helper - reduces multiple queries to one
export function batchQueries<T>(
  queries: Array<() => Promise<T>>
): Promise<T[]> {
  return Promise.all(queries);
}

// Query result pagination helper
export function paginate(page: number = 1, limit: number = 24) {
  const offset = (page - 1) * limit;
  return {
    limit,
    offset,
  };
}

// Select only needed fields (reduces data transfer)
export const commonProductFields = [
  'id',
  'title',
  'price',
  'preview_url',
  'description',
  'category_id',
  'created_at',
  'live_demo_url',
] as const;

export const productDetailFields = [
  ...commonProductFields,
  'file_url',
  'product_type',
  'version',
  'tags',
  'status',
  'seller_id',
  'slug',
  'updated_at',
] as const;

// Index recommendations for database
export const recommendedIndexes = {
  products: [
    'CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id)',
    'CREATE INDEX IF NOT EXISTS idx_products_created ON products(created_at DESC)',
    'CREATE INDEX IF NOT EXISTS idx_products_status ON products(status)',
    'CREATE INDEX IF NOT EXISTS idx_products_price ON products(price)',
  ],
  categories: [
    'CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug)',
  ],
  users: [
    'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
  ],
};

// Query optimization tips
export const queryOptimizationTips = {
  // Use LIMIT to prevent fetching too much data
  useLimit: true,
  
  // Select only needed columns
  selectSpecificColumns: true,
  
  // Use indexes for WHERE, ORDER BY, JOIN
  useIndexes: true,
  
  // Avoid N+1 queries - use JOIN or batch queries
  avoidN1: true,
  
  // Cache frequently accessed data
  cacheResults: true,
};
