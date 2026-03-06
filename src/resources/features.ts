import { HttpClient } from '../http-client';
import {
  Feature,
  CreateFeatureInput,
  UpdateFeatureInput,
  PaginatedResponse,
  ListParams,
} from '../types';

export class Features {
  constructor(
    private http: HttpClient,
    private productId: string,
  ) {}

  async list(params?: ListParams): Promise<PaginatedResponse<Feature>> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.pageSize) query.set('pageSize', String(params.pageSize));
    const qs = query.toString();
    return this.http.get(`/products/${this.productId}/features${qs ? `?${qs}` : ''}`);
  }

  async get(featureId: string): Promise<Feature> {
    return this.http.get(`/products/${this.productId}/features/${featureId}`);
  }

  async create(input: CreateFeatureInput): Promise<Feature> {
    return this.http.post(`/products/${this.productId}/features`, input);
  }

  async update(featureId: string, input: UpdateFeatureInput): Promise<Feature> {
    return this.http.patch(`/products/${this.productId}/features/${featureId}`, input);
  }

  async delete(featureId: string): Promise<void> {
    return this.http.delete(`/products/${this.productId}/features/${featureId}`);
  }
}
