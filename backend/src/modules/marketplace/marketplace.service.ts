import { and, or } from '@prisma/orm-postgres/orm-client';
import { db } from '../../prisma/db.js';
import {
  AppError,
  parseMoneyInput,
  parseNonNegativeInt,
  toMoneyNumber,
} from '../../utils/http.js';

function formatProduct<T extends { price: string }>(product: T) {
  return {
    ...product,
    price: toMoneyNumber(product.price),
  };
}

export async function listPetShops() {
  return db.orm.public.PetShop
    .where({ isActive: true })
    .include('owner', (u) => u.select('id', 'name', 'email'))
    .orderBy((s) => s.createdAt.desc())
    .all();
}

export async function getOrCreateOwnerShop(ownerId: number) {
  const existing = await db.orm.public.PetShop
    .where((s) => s.ownerId.eq(ownerId))
    .first();

  if (existing) {
    return existing;
  }

  const owner = await db.orm.public.User
    .where((u) => u.id.eq(ownerId))
    .first();

  return db.orm.public.PetShop.create({
    name: owner ? `${owner.name}'s Pet Shop` : 'PetCare Partner Shop',
    description: 'PetCare Hub verified pet shop',
    phone: owner?.phone ?? null,
    city: 'Cairo',
    isActive: true,
    ownerId,
  });
}

export interface CreateShopInput {
  name: string;
  description?: string;
  phone?: string;
  address?: string;
  city?: string;
}

export async function createPetShop(ownerId: number, input: CreateShopInput) {
  const name = input.name?.trim();
  if (!name) {
    throw new AppError(400, 'Shop name is required');
  }

  return db.orm.public.PetShop.create({
    name,
    description: input.description?.trim() || null,
    phone: input.phone?.trim() || null,
    address: input.address?.trim() || null,
    city: input.city?.trim() || null,
    isActive: true,
    ownerId,
  });
}

export async function listProducts(filters: {
  category?: string;
  search?: string;
  shopId?: number;
  sort?: string;
  includeUnapproved?: boolean;
}) {
  const category = filters.category?.trim();
  const categoryFilter = category && category !== 'All' ? category : undefined;
  const search = filters.search?.trim();
  const shopId = filters.shopId;

  let query = db.orm.public.Product
    .with((q) => (!filters.includeUnapproved ? q.where({ isActive: true, isApproved: true }) : undefined))
    .with((q) => (categoryFilter ? q.where((p) => p.category.ilike(categoryFilter)) : undefined))
    .with((q) => (shopId !== undefined ? q.where({ shopId }) : undefined))
    .with(
      (q) =>
        search
          ? q.where((p) =>
              or(
                p.name.ilike(`%${search}%`),
                p.description.ilike(`%${search}%`),
                p.category.ilike(`%${search}%`)
              )
            )
          : undefined
    )
    .include('shop', (s) => s.select('id', 'name', 'city'));

  if (filters.sort === 'price_asc') {
    query = query.orderBy((p) => p.price.asc());
  } else if (filters.sort === 'price_desc') {
    query = query.orderBy((p) => p.price.desc());
  } else if (filters.sort === 'bestsellers') {
    query = query.orderBy([(p) => p.soldCount.desc(), (p) => p.id.asc()]);
  } else {
    query = query.orderBy((p) => p.createdAt.desc());
  }

  const products = await query.all();
  return products.map((p) => formatProduct(p));
}

export async function getProductById(productId: number) {
  const product = await db.orm.public.Product
    .where((p) => p.id.eq(productId))
    .include('shop', (s) => s.select('id', 'name', 'city', 'phone'))
    .first();

  if (!product || !product.isActive || !product.isApproved) {
    throw new AppError(404, 'Product not found');
  }

  return formatProduct(product);
}

export async function getShopInventory(actorId: number, actorRole: string) {
  let shopIds: number[] = [];
  let shop = null;

  if (actorRole === 'ADMINISTRATOR') {
    const products = await db.orm.public.Product
      .include('shop', (s) => s.select('id', 'name', 'ownerId'))
      .orderBy([(p) => p.soldCount.desc(), (p) => p.createdAt.desc()])
      .all();

    const formatted = products.map((p) => formatProduct(p));
    const lowStockCount = formatted.filter((p) => p.stock < 10).length;
    const totalUnitsSold = formatted.reduce((sum, p) => sum + p.soldCount, 0);

    return {
      shop: null,
      products: formatted,
      lowStockCount,
      totalUnitsSold,
    };
  }

  shop = await getOrCreateOwnerShop(actorId);
  const ownedShops = await db.orm.public.PetShop
    .where((s) => s.ownerId.eq(actorId))
    .all();
  shopIds = ownedShops.map((s) => s.id);

  const products = await db.orm.public.Product
    .where((p) => p.shopId.in(shopIds))
    .include('shop', (s) => s.select('id', 'name'))
    .orderBy([(p) => p.soldCount.desc(), (p) => p.createdAt.desc()])
    .all();

  const formatted = products.map((p) => formatProduct(p));
  const lowStockCount = formatted.filter((p) => p.stock < 10).length;
  const totalUnitsSold = formatted.reduce((sum, p) => sum + p.soldCount, 0);

  return {
    shop,
    products: formatted,
    lowStockCount,
    totalUnitsSold,
  };
}

export interface CreateProductInput {
  shopId?: number;
  name: string;
  category: string;
  description?: string;
  price: number | string;
  stock?: number;
  imageUrl?: string;
  isActive?: boolean;
}

export async function createProduct(
  actorId: number,
  actorRole: string,
  input: CreateProductInput
) {
  const name = input.name?.trim();
  const category = input.category?.trim();

  if (!name || !category) {
    throw new AppError(400, 'Product name and category are required');
  }

  if (input.price === undefined) {
    throw new AppError(400, 'Product price is required');
  }

  const price = parseMoneyInput(input.price, 'price');
  if (Number(price) <= 0) {
    throw new AppError(400, 'Product price must be greater than zero');
  }

  const stock =
    input.stock !== undefined
      ? parseNonNegativeInt(input.stock, 'stock')
      : 0;

  let shopId: number;
  if (input.shopId !== undefined) {
    const shop = await db.orm.public.PetShop
      .where((s) => s.id.eq(input.shopId!))
      .first();

    if (!shop) {
      throw new AppError(404, 'Pet shop not found');
    }
    if (shop.ownerId !== actorId && actorRole !== 'ADMINISTRATOR') {
      throw new AppError(403, 'You can only add products to your own pet shop');
    }
    shopId = shop.id;
  } else {
    const shop = await getOrCreateOwnerShop(actorId);
    shopId = shop.id;
  }

  const created = await db.orm.public.Product.create({
    shopId,
    name,
    category,
    description: input.description?.trim() || null,
    price,
    stock,
    soldCount: 0,
    imageUrl: input.imageUrl?.trim() || '/products/dog-food.svg',
    isActive: input.isActive ?? true,
    isApproved: true,
  });

  return formatProduct(created);
}

export async function updateProduct(
  productId: number,
  actorId: number,
  actorRole: string,
  input: Partial<CreateProductInput>
) {
  const existing = await db.orm.public.Product
    .where((p) => p.id.eq(productId))
    .include('shop')
    .first();

  if (!existing) {
    throw new AppError(404, 'Product not found');
  }

  if (existing.shop.ownerId !== actorId && actorRole !== 'ADMINISTRATOR') {
    throw new AppError(403, 'You can only update products in your own pet shop');
  }

  const data: Record<string, unknown> = {};

  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    if (!trimmed) throw new AppError(400, 'Product name cannot be empty');
    data.name = trimmed;
  }

  if (input.category !== undefined) {
    const trimmed = input.category.trim();
    if (!trimmed) throw new AppError(400, 'Product category cannot be empty');
    data.category = trimmed;
  }

  if (input.description !== undefined) {
    data.description = input.description.trim() || null;
  }

  if (input.imageUrl !== undefined) {
    data.imageUrl = input.imageUrl.trim() || null;
  }

  if (input.price !== undefined) {
    const price = parseMoneyInput(input.price, 'price');
    if (Number(price) <= 0) {
      throw new AppError(400, 'Product price must be greater than zero');
    }
    data.price = price;
  }

  if (input.stock !== undefined) {
    data.stock = parseNonNegativeInt(input.stock, 'stock');
  }

  if (typeof input.isActive === 'boolean') {
    data.isActive = input.isActive;
  }

  if (Object.keys(data).length === 0) {
    throw new AppError(400, 'No fields provided to update');
  }

  const updated = await db.orm.public.Product
    .where((p) => p.id.eq(productId))
    .updateFirst(data as any);

  if (!updated) {
    throw new AppError(404, 'Product not found');
  }

  return formatProduct(updated);
}

export async function adjustProductStock(
  productId: number,
  actorId: number,
  actorRole: string,
  input: { delta?: number; stock?: number }
) {
  const updated = await db.transaction(async (tx) => {
    const locked = await tx.orm.public.Product
      .where((p) => p.id.eq(productId))
      .forUpdate()
      .first();

    if (!locked) {
      throw new AppError(404, 'Product not found');
    }

    const shop = await tx.orm.public.PetShop
      .where((s) => s.id.eq(locked.shopId))
      .first();

    if (!shop || (shop.ownerId !== actorId && actorRole !== 'ADMINISTRATOR')) {
      throw new AppError(
        403,
        'You can only adjust stock for products in your own pet shop'
      );
    }

    let nextStock: number;
    if (input.stock !== undefined) {
      nextStock = parseNonNegativeInt(input.stock, 'stock');
    } else if (input.delta !== undefined) {
      if (typeof input.delta !== 'number' || !Number.isInteger(input.delta)) {
        throw new AppError(400, 'delta must be an integer');
      }
      nextStock = Math.max(0, locked.stock + input.delta);
      if (nextStock > 2147483647) {
        throw new AppError(400, 'Stock exceeds maximum limit');
      }
    } else {
      throw new AppError(400, 'Provide either stock or delta');
    }

    const saved = await tx.orm.public.Product
      .where((p) => and(p.id.eq(productId), p.shopId.eq(locked.shopId)))
      .updateFirst({ stock: nextStock });

    if (!saved) {
      throw new AppError(404, 'Product not found');
    }
    return saved;
  });

  return formatProduct(updated);
}

export async function deleteProduct(
  productId: number,
  actorId: number,
  actorRole: string
) {
  const existing = await db.orm.public.Product
    .where((p) => p.id.eq(productId))
    .include('shop')
    .first();

  if (!existing) {
    throw new AppError(404, 'Product not found');
  }

  if (existing.shop.ownerId !== actorId && actorRole !== 'ADMINISTRATOR') {
    throw new AppError(403, 'You can only delete products in your own pet shop');
  }

  const deleted = await db.orm.public.Product
    .where((p) => p.id.eq(productId))
    .deleteFirst();

  if (!deleted) {
    throw new AppError(404, 'Product not found');
  }

  return formatProduct(deleted);
}
