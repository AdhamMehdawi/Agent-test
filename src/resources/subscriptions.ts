import { HttpClient } from '../http-client';
import {
  Subscription,
  CreateSubscriptionInput,
  UpdateSubscriptionInput,
  PaginatedResponse,
  ListParams,
} from '../types';

export class Subscriptions {
  constructor(
    private http: HttpClient,
    private productId: string,
  ) {}

  async list(params?: ListParams): Promise<PaginatedResponse<Subscription>> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.pageSize) query.set('pageSize', String(params.pageSize));
    const qs = query.toString();
    return this.http.get(`/products/${this.productId}/subscriptions${qs ? `?${qs}` : ''}`);
  }

  async get(subscriptionId: string): Promise<Subscription> {
    return this.http.get(`/products/${this.productId}/subscriptions/${subscriptionId}`);
  }

  async create(input: CreateSubscriptionInput): Promise<Subscription> {
    return this.http.post(`/products/${this.productId}/subscriptions`, input);
  }

  async update(subscriptionId: string, input: UpdateSubscriptionInput): Promise<Subscription> {
    return this.http.patch(`/products/${this.productId}/subscriptions/${subscriptionId}`, input);
  }

  async cancel(subscriptionId: string): Promise<Subscription> {
    return this.http.post(`/products/${this.productId}/subscriptions/${subscriptionId}/cancel`, {});
  }
}
