import { ProductClient, ProductSDKError } from '../src';

// Mock global fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('ProductClient', () => {
  let client: ProductClient;

  beforeEach(() => {
    mockFetch.mockReset();
    client = new ProductClient({
      baseUrl: 'https://api.example.com',
      apiKey: 'test-api-key',
    });
  });

  function mockResponse(body: unknown, status = 200) {
    mockFetch.mockResolvedValueOnce({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    });
  }

  describe('products', () => {
    it('should list products', async () => {
      const response = { data: [], total: 0, page: 1, pageSize: 20, hasMore: false };
      mockResponse(response);

      const result = await client.products.list();
      expect(result).toEqual(response);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/products',
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it('should list products with pagination', async () => {
      const response = { data: [], total: 50, page: 2, pageSize: 10, hasMore: true };
      mockResponse(response);

      await client.products.list({ page: 2, pageSize: 10 });
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/products?page=2&pageSize=10',
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it('should get a product by id', async () => {
      const product = { id: 'p1', name: 'My Product', status: 'active' };
      mockResponse(product);

      const result = await client.products.get('p1');
      expect(result).toEqual(product);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/products/p1',
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it('should create a product', async () => {
      const product = { id: 'p1', name: 'New Product', description: 'Desc', status: 'active' };
      mockResponse(product, 201);

      const result = await client.products.create({ name: 'New Product', description: 'Desc' });
      expect(result).toEqual(product);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/products',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ name: 'New Product', description: 'Desc' }),
        }),
      );
    });

    it('should update a product', async () => {
      const product = { id: 'p1', name: 'Updated', status: 'active' };
      mockResponse(product);

      const result = await client.products.update('p1', { name: 'Updated' });
      expect(result).toEqual(product);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/products/p1',
        expect.objectContaining({ method: 'PATCH' }),
      );
    });

    it('should delete a product', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, status: 204, json: async () => undefined });

      await client.products.delete('p1');
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/products/p1',
        expect.objectContaining({ method: 'DELETE' }),
      );
    });
  });

  describe('features', () => {
    it('should list features for a product', async () => {
      const response = { data: [], total: 0, page: 1, pageSize: 20, hasMore: false };
      mockResponse(response);

      const result = await client.features('p1').list();
      expect(result).toEqual(response);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/products/p1/features',
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it('should create a feature', async () => {
      const feature = { id: 'f1', productId: 'p1', name: 'SSO', key: 'sso', enabled: true };
      mockResponse(feature, 201);

      const result = await client.features('p1').create({
        name: 'SSO',
        key: 'sso',
        description: 'Single Sign-On',
        enabled: true,
      });
      expect(result).toEqual(feature);
    });
  });

  describe('plans', () => {
    it('should list plans for a product', async () => {
      const response = { data: [], total: 0, page: 1, pageSize: 20, hasMore: false };
      mockResponse(response);

      const result = await client.plans('p1').list();
      expect(result).toEqual(response);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/products/p1/plans',
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it('should create a plan', async () => {
      const plan = { id: 'pl1', productId: 'p1', name: 'Pro', slug: 'pro' };
      mockResponse(plan, 201);

      const result = await client.plans('p1').create({
        name: 'Pro',
        slug: 'pro',
        description: 'Professional plan',
        priceMonthly: 29,
        priceYearly: 290,
      });
      expect(result).toEqual(plan);
    });
  });

  describe('subscriptions', () => {
    it('should create a subscription', async () => {
      const sub = { id: 's1', customerId: 'c1', planId: 'pl1', status: 'active' };
      mockResponse(sub, 201);

      const result = await client.subscriptions('p1').create({
        customerId: 'c1',
        planId: 'pl1',
        billingCycle: 'monthly',
      });
      expect(result).toEqual(sub);
    });

    it('should cancel a subscription', async () => {
      const sub = { id: 's1', status: 'canceled' };
      mockResponse(sub);

      const result = await client.subscriptions('p1').cancel('s1');
      expect(result).toEqual(sub);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.example.com/products/p1/subscriptions/s1/cancel',
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });

  describe('error handling', () => {
    it('should throw ProductSDKError on API errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ message: 'Not found', code: 'NOT_FOUND' }),
      });

      await expect(client.products.get('unknown')).rejects.toThrow(ProductSDKError);
    });

    it('should include status code and error code', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({ message: 'Forbidden', code: 'FORBIDDEN' }),
      });

      try {
        await client.products.get('p1');
        fail('Should have thrown');
      } catch (err) {
        const error = err as ProductSDKError;
        expect(error.statusCode).toBe(403);
        expect(error.code).toBe('FORBIDDEN');
        expect(error.message).toBe('Forbidden');
      }
    });
  });

  describe('auth header', () => {
    it('should send the API key as Bearer token', async () => {
      mockResponse({ data: [] });

      await client.products.list();
      const callArgs = mockFetch.mock.calls[0];
      expect(callArgs[1].headers['Authorization']).toBe('Bearer test-api-key');
    });
  });
});
