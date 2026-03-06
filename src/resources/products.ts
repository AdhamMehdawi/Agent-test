import { HttpClient } from '../http-client';
import {
  Product,
  CreateProductInput,
  UpdateProductInput,
  PaginatedResponse,
  ListParams,
} from '../types';

export class Products {
  constructor(private http: HttpClient) {}

  async list(params?: ListParams): Promise<PaginatedResponse<Product>> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.pageSize) query.set('pageSize', String(params.pageSize));
    const qs = query.toString();
    return this.http.get(`/products${qs ? `?${qs}` : ''}`);
  }

  async get(productId: string): Promise<Product> {
    return this.http.get(`/products/${productId}`);
  }

  async create(input: CreateProductInput): Promise<Product> {
    return this.http.post('/products', input);
  }

  async update(productId: string, input: UpdateProductInput): Promise<Product> {
    return this.http.patch(`/products/${productId}`, input);
  }

  async delete(productId: string): Promise<void> {
    return this.http.delete(`/products/${productId}`);
  }
}
