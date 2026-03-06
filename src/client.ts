import { HttpClient } from './http-client';
import { Products } from './resources/products';
import { Features } from './resources/features';
import { Plans } from './resources/plans';
import { Subscriptions } from './resources/subscriptions';
import { ProductSDKConfig } from './types';

export class ProductClient {
  private http: HttpClient;
  public products: Products;

  constructor(private config: ProductSDKConfig) {
    this.http = new HttpClient(config);
    this.products = new Products(this.http);
  }

  features(productId: string): Features {
    return new Features(this.http, productId);
  }

  plans(productId: string): Plans {
    return new Plans(this.http, productId);
  }

  subscriptions(productId: string): Subscriptions {
    return new Subscriptions(this.http, productId);
  }
}
