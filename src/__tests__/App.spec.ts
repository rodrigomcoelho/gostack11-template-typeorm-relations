import request from 'supertest';

import { DataSource } from 'typeorm';
import createConnection from '@shared/infra/typeorm/index';

import Product from '@modules/products/infra/typeorm/entities/Product';

import app from '@shared/infra/http/app';

let connection: DataSource;

describe('App', () => {
  beforeAll(async () => {
    connection = await createConnection();

    await connection.query('DROP TABLE IF EXISTS orders_products');
    await connection.query('DROP TABLE IF EXISTS orders');
    await connection.query('DROP TABLE IF EXISTS products');
    await connection.query('DROP TABLE IF EXISTS customers');
    await connection.query('DROP TABLE IF EXISTS migrations');

    await connection.runMigrations();
  });

  beforeEach(async () => {
    await connection.query('DELETE FROM orders_products');
    await connection.query('DELETE FROM orders');
    await connection.query('DELETE FROM products');
    await connection.query('DELETE FROM customers');
  });

  afterAll(async () => {
    await connection.destroy();
  });

  it('should be able to create a new customer', async () => {
    const response = await request(app).post('/customers').send({
      name: 'Rocketseat',
      email: 'oi@rocketseat.com.br',
    });

    expect(response.body).toEqual(
      expect.objectContaining({
        name: 'Rocketseat',
        email: 'oi@rocketseat.com.br',
      }),
    );
  });

  it('should not be able to create a customer with one e-mail thats already registered', async () => {
    const customer = await request(app).post('/customers').send({
      name: 'Rocketseat',
      email: 'oi@rocketseat.com.br',
    });

    expect(customer.body).toEqual(
      expect.objectContaining({
        name: 'Rocketseat',
        email: 'oi@rocketseat.com.br',
      }),
    );

    const response = await request(app).post('/customers').send({
      name: 'Rocketseat',
      email: 'oi@rocketseat.com.br',
    });

    expect(response.status).toBe(400);
  });

  it('should be able to create a new product', async () => {
    const response = await request(app).post('/products').send({
      name: 'Produto 01',
      price: 500,
      quantity: 50,
    });

    expect(response.body).toEqual(
      expect.objectContaining({
        name: 'Produto 01',
        price: 500,
        quantity: 50,
      }),
    );
  });

  it('should not be able to create a customer with one e-mail thats already registered', async () => {
    const product = await request(app).post('/products').send({
      name: 'Produto 01',
      price: 500,
      quantity: 50,
    });

    expect(product.body).toEqual(
      expect.objectContaining({
        name: 'Produto 01',
        price: 500,
        quantity: 50,
      }),
    );

    const response = await request(app).post('/products').send({
      name: 'Produto 01',
      price: 500,
      quantity: 50,
    });

    expect(response.status).toBe(400);
  });

  it('should be able to create a new order', async () => {
    const product = await request(app).post('/products').send({
      name: 'Produto 01',
      price: 500,
      quantity: 50,
    });

    const customer = await request(app).post('/customers').send({
      name: 'Rocketseat',
      email: 'oi@rocketseat.com.br',
    });

    const response = await request(app)
      .post('/orders')
      .send({
        customer_id: customer.body.id,
        products: [
          {
            id: product.body.id,
            quantity: 5,
          },
        ],
      });

    expect(response.body).toEqual(
      expect.objectContaining({
        customer: expect.objectContaining({
          id: customer.body.id,
          name: 'Rocketseat',
          email: 'oi@rocketseat.com.br',
        }),
        order_products: expect.arrayContaining([
          expect.objectContaining({
            product_id: product.body.id,
            price: '500.00',
            quantity: 5,
          }),
        ]),
      }),
    );
  });

  it('should not be able to create an order with a invalid customer', async () => {
    const response = await request(app).post('/orders').send({
      customer_id: '6a1922c8-af6e-470e-9a34-621cb0643911',
    });

    expect(response.status).toEqual(400);
  });

  it('should not be able to create an order with invalid products', async () => {
    const customer = await request(app).post('/customers').send({
      name: 'Rocketseat',
      email: 'oi@rocketseat.com.br',
    });

    const response = await request(app)
      .post('/orders')
      .send({
        customer_id: customer.body.id,
        products: [
          {
            id: '6a1922c8-af6e-470e-9a34-621cb0643911',
          },
        ],
      });

    expect(response.status).toEqual(400);
  });

  it('should not be able to create an order with products with insufficient quantities', async () => {
    const customer = await request(app).post('/customers').send({
      name: 'Rocketseat',
      email: 'oi@rocketseat.com.br',
    });

    const product = await request(app).post('/products').send({
      name: 'Produto 01',
      price: 500,
      quantity: 50,
    });

    const response = await request(app)
      .post('/orders')
      .send({
        customer_id: customer.body.id,
        products: [
          {
            id: product.body.id,
            quantity: 500,
          },
        ],
      });

    expect(response.status).toEqual(400);
  });

  it('should be able to subtract an product total quantity when it is ordered', async () => {
    const productsRepository = connection.getRepository(Product);

    const customer = await request(app).post('/customers').send({
      name: 'Rocketseat',
      email: 'oi@rocketseat.com.br',
    });

    const product = await request(app).post('/products').send({
      name: 'Produto 01',
      price: 500,
      quantity: 50,
    });

    await request(app)
      .post('/orders')
      .send({
        customer_id: customer.body.id,
        products: [
          {
            id: product.body.id,
            quantity: 5,
          },
        ],
      });

    let foundProduct = await productsRepository.findOneBy({
      id: product.body.id,
    });

    expect(foundProduct).toEqual(
      expect.objectContaining({
        quantity: 45,
      }),
    );

    await request(app)
      .post('/orders')
      .send({
        customer_id: customer.body.id,
        products: [
          {
            id: product.body.id,
            quantity: 5,
          },
        ],
      });

    foundProduct = await productsRepository.findOneBy({ id: product.body.id });

    expect(foundProduct).toEqual(
      expect.objectContaining({
        quantity: 40,
      }),
    );
  });

  it('should be able to list one specific order', async () => {
    const customer = await request(app).post('/customers').send({
      name: 'Rocketseat',
      email: 'oi@rocketseat.com.br',
    });

    const product = await request(app).post('/products').send({
      name: 'Produto 01',
      price: 500,
      quantity: 50,
    });

    const order = await request(app)
      .post('/orders')
      .send({
        customer_id: customer.body.id,
        products: [
          {
            id: product.body.id,
            quantity: 5,
          },
        ],
      });

    const response = await request(app).get(`/orders/${order.body.id}`);

    expect(response.body).toEqual(
      expect.objectContaining({
        customer: expect.objectContaining({
          id: customer.body.id,
          name: 'Rocketseat',
          email: 'oi@rocketseat.com.br',
        }),
        order_products: expect.arrayContaining([
          expect.objectContaining({
            product_id: product.body.id,
            price: '500.00',
            quantity: 5,
          }),
        ]),
      }),
    );
  });
});
