# Product SDK

TypeScript SDK for SaaS product management — features, plans, and subscriptions.

## Installation

```bash
npm install product-sdk
```

## Quick Start

```typescript
import { ProductClient } from 'product-sdk';

const client = new ProductClient({
  baseUrl: 'https://api.example.com',
  apiKey: 'your-api-key',
});

// Products
const products = await client.products.list();
const product = await client.products.create({ name: 'My SaaS', description: 'A great product' });

// Features (scoped to a product)
const features = await client.features(product.id).list();
await client.features(product.id).create({
  name: 'Single Sign-On',
  key: 'sso',
  description: 'Enterprise SSO support',
  enabled: true,
});

// Plans (scoped to a product)
await client.plans(product.id).create({
  name: 'Pro',
  slug: 'pro',
  description: 'Professional plan',
  priceMonthly: 29,
  priceYearly: 290,
  featureIds: ['feature-id-1'],
});

// Subscriptions (scoped to a product)
const sub = await client.subscriptions(product.id).create({
  customerId: 'customer-123',
  planId: 'plan-id',
  billingCycle: 'monthly',
});
await client.subscriptions(product.id).cancel(sub.id);
```

## API Reference

### `ProductClient`

| Method | Description |
|--------|-------------|
| `products.list(params?)` | List all products |
| `products.get(id)` | Get a product by ID |
| `products.create(input)` | Create a product |
| `products.update(id, input)` | Update a product |
| `products.delete(id)` | Delete a product |
| `features(productId).list/get/create/update/delete` | Manage features for a product |
| `plans(productId).list/get/create/update/delete` | Manage plans for a product |
| `subscriptions(productId).list/get/create/update/cancel` | Manage subscriptions for a product |

### Error Handling

```typescript
import { ProductSDKError } from 'product-sdk';

try {
  await client.products.get('nonexistent');
} catch (err) {
  if (err instanceof ProductSDKError) {
    console.log(err.statusCode); // 404
    console.log(err.code);       // 'NOT_FOUND'
    console.log(err.message);    // 'Not found'
  }
}
```

## Development

```bash
npm install
npm test
npm run build
```
