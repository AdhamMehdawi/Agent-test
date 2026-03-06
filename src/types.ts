export interface ProductSDKConfig {
  baseUrl: string;
  apiKey: string;
  timeout?: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'inactive' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductInput {
  name: string;
  description: string;
}

export interface UpdateProductInput {
  name?: string;
  description?: string;
  status?: Product['status'];
}

export interface Feature {
  id: string;
  productId: string;
  name: string;
  key: string;
  description: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateFeatureInput {
  name: string;
  key: string;
  description: string;
  enabled?: boolean;
}

export interface UpdateFeatureInput {
  name?: string;
  description?: string;
  enabled?: boolean;
}

export interface Plan {
  id: string;
  productId: string;
  name: string;
  slug: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  featureIds: string[];
  status: 'active' | 'inactive' | 'archived';
  createdAt: string;
  updatedAt: string;
}

export interface CreatePlanInput {
  name: string;
  slug: string;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  featureIds?: string[];
}

export interface UpdatePlanInput {
  name?: string;
  description?: string;
  priceMonthly?: number;
  priceYearly?: number;
  featureIds?: string[];
  status?: Plan['status'];
}

export interface Subscription {
  id: string;
  customerId: string;
  planId: string;
  productId: string;
  status: 'active' | 'canceled' | 'past_due' | 'trialing';
  billingCycle: 'monthly' | 'yearly';
  currentPeriodStart: string;
  currentPeriodEnd: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubscriptionInput {
  customerId: string;
  planId: string;
  billingCycle: 'monthly' | 'yearly';
}

export interface UpdateSubscriptionInput {
  planId?: string;
  billingCycle?: 'monthly' | 'yearly';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface ListParams {
  page?: number;
  pageSize?: number;
}

export class ProductSDKError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code: string,
  ) {
    super(message);
    this.name = 'ProductSDKError';
  }
}
