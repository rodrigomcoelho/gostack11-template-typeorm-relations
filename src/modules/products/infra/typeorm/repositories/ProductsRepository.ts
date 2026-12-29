import { In, Repository } from 'typeorm';
import dataSource from '@shared/infra/typeorm/dataSource';

import IProductsRepository from '@modules/products/repositories/IProductsRepository';
import ICreateProductDTO from '@modules/products/dtos/ICreateProductDTO';
import IUpdateProductsQuantityDTO from '@modules/products/dtos/IUpdateProductsQuantityDTO';
import Product from '../entities/Product';

interface IFindProducts {
  id: string;
}

class ProductsRepository implements IProductsRepository {
  private ormRepository: Repository<Product>;

  constructor() {
    this.ormRepository = dataSource.getRepository(Product);
  }

  public async create({
    name,
    price,
    quantity,
  }: ICreateProductDTO): Promise<Product> {
    const product = this.ormRepository.create({ name, price, quantity });
    await this.ormRepository.save(product);

    return product;
  }

  public async findByName(name: string): Promise<Product | undefined> {
    const product = await this.ormRepository.findOne({
      where: {
        name,
      },
    });

    return product ?? undefined;
  }

  public async findAllById(products: IFindProducts[]): Promise<Product[]> {
    const productsArray = await this.ormRepository.findBy({
      id: In(products.map(product => product.id)),
    });

    return productsArray;
  }

  public async updateQuantity(
    products: IUpdateProductsQuantityDTO[],
  ): Promise<Product[]> {
    const stockProducts = await this.ormRepository.findBy({
      id: In(products.map(product => product.id)),
    });
    const newStock = stockProducts.map(product => {
      const productIndex = products.findIndex(p => p.id === product.id);

      return {
        ...product,
        quantity: product.quantity - products[productIndex].quantity,
      };
    });

    await this.ormRepository.save(newStock);

    return stockProducts;
  }
}

export default ProductsRepository;
