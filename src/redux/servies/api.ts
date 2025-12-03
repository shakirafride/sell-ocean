import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// Define types
export interface Product {
  id: number;
  title: string;
  price: number;
  description?: string;
  preview_url?: string;
  live_demo_url?: string;
  category_id?: number;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  img?: string;
}

export interface Plan {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: number;
  currency: string;
  billing_cycle: string;
  download_limit: number;
  features: string[];
}

// Create API slice with caching
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  // Cache for 60 seconds by default
  keepUnusedDataFor: 60,
  tagTypes: ['Products', 'Categories', 'Plans', 'ProductDetail'],
  endpoints: (builder) => ({
    // Get all products with pagination and filters
    getProducts: builder.query<any, { page?: number; limit?: number; categoryIds?: string }>({
      query: ({ page = 1, limit = 24, categoryIds }) => {
        let url = `/products/all?page=${page}&limit=${limit}`;
        if (categoryIds) {
          url += `&categoryIds=${categoryIds}`;
        }
        return url;
      },
      providesTags: ['Products'],
      // Keep cached data for 5 minutes
      keepUnusedDataFor: 300,
    }),

    // Get latest products
    getLatestProducts: builder.query<{ products: Product[] }, void>({
      query: () => '/products/latest',
      providesTags: ['Products'],
      // Keep cached data for 2 minutes
      keepUnusedDataFor: 120,
    }),

    // Get trending products
    getTrendingProducts: builder.query<{ products: Product[] }, void>({
      query: () => '/products/trending',
      providesTags: ['Products'],
      keepUnusedDataFor: 120,
    }),

    // Get product by ID
    getProductById: builder.query<{ product: any }, string | number>({
      query: (id) => `/products/${id}`,
      providesTags: (result, error, id) => [{ type: 'ProductDetail', id }],
      // Keep product details cached for 10 minutes
      keepUnusedDataFor: 600,
    }),

    // Get categories
    getCategories: builder.query<{ categories: Category[] }, void>({
      query: () => '/categories',
      providesTags: ['Categories'],
      // Categories rarely change, cache for 30 minutes
      keepUnusedDataFor: 1800,
    }),

    // Get subscription plans
    getPlans: builder.query<{ plans: Plan[] }, void>({
      query: () => '/subscription/plans',
      providesTags: ['Plans'],
      // Plans rarely change, cache for 30 minutes
      keepUnusedDataFor: 1800,
    }),

    // Search products
    searchProducts: builder.query<{ products: Product[] }, string>({
      query: (searchTerm) => `/products/search?q=${encodeURIComponent(searchTerm)}`,
      providesTags: ['Products'],
      keepUnusedDataFor: 180,
    }),

    // Get products by category
    getProductsByCategory: builder.query<{ products: Product[] }, string | number>({
      query: (categoryId) => `/products/category/${categoryId}`,
      providesTags: ['Products'],
      keepUnusedDataFor: 300,
    }),
  }),
});

// Export hooks for usage in components
export const {
  useGetProductsQuery,
  useGetLatestProductsQuery,
  useGetTrendingProductsQuery,
  useGetProductByIdQuery,
  useGetCategoriesQuery,
  useGetPlansQuery,
  useSearchProductsQuery,
  useGetProductsByCategoryQuery,
} = apiSlice;
