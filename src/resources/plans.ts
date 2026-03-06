import { HttpClient } from '../http-client';
import {
  Plan,
  CreatePlanInput,
  UpdatePlanInput,
  PaginatedResponse,
  ListParams,
} from '../types';

export class Plans {
  constructor(
    private http: HttpClient,
    private productId: string,
  ) {}

  async list(params?: ListParams): Promise<PaginatedResponse<Plan>> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.pageSize) query.set('pageSize', String(params.pageSize));
    const qs = query.toString();
    return this.http.get(`/products/${this.productId}/plans${qs ? `?${qs}` : ''}`);
  }

  async get(planId: string): Promise<Plan> {
    return this.http.get(`/products/${this.productId}/plans/${planId}`);
  }

  async create(input: CreatePlanInput): Promise<Plan> {
    return this.http.post(`/products/${this.productId}/plans`, input);
  }

  async update(planId: string, input: UpdatePlanInput): Promise<Plan> {
    return this.http.patch(`/products/${this.productId}/plans/${planId}`, input);
  }

  async delete(planId: string): Promise<void> {
    return this.http.delete(`/products/${this.productId}/plans/${planId}`);
  }
}
