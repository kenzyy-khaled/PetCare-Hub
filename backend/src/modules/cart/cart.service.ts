import { and } from '@prisma/orm-postgres/orm-client';
import { db } from '../../prisma/db.js';
import { AppError, parseNonNegativeInt, parsePositiveInt, toMoneyNumber } from '../../utils/http.js';

async function ensureCartRecord(userId: number) {
  let cart = await db.orm.public.ShoppingCart
    .where((c) => c.userId.eq(userId))
    .first();

  if (!cart) {
    cart = await db.orm.public.ShoppingCart.create({ userId });
  }

  return cart;
}

export async function getUserCart(userId: number) {
  const cart = await ensureCartRecord(userId);

  const items = await db.orm.public.CartItem
    .where((ci) => ci.cartId.eq(cart.id))
    .include('product', (p) => p.include('shop', (s) => s.select('id', 'name')))
    .orderBy((ci) => ci.createdAt.asc())
    .all();

  let totalCents = 0;
  let itemCount = 0;

  const formattedItems = items
    .filter((ci): ci is typeof ci & { product: NonNullable<typeof ci.product> } => ci.product !== null)
    .map((ci) => {
      const unitCents = Math.round(Number(ci.product.price) * 100);
      const lineCents = unitCents * ci.quantity;
      totalCents += lineCents;
      itemCount += ci.quantity;

      return {
        id: ci.id,
        productId: ci.productId,
        quantity: ci.quantity,
        unitPrice: unitCents / 100,
        lineTotal: lineCents / 100,
        product: {
          ...ci.product,
          price: toMoneyNumber(ci.product.price),
        },
      };
    });

  return {
    id: cart.id,
    userId: cart.userId,
    itemCount,
    totalAmount: totalCents / 100,
    currency: 'EGP',
    items: formattedItems,
  };
}

export async function addCartItem(
  userId: number,
  productIdInput: unknown,
  quantityInput: unknown = 1
) {
  const productId = parsePositiveInt(productIdInput, 'product ID');
  const quantity = parsePositiveInt(quantityInput, 'quantity');

  const product = await db.orm.public.Product
    .where((p) => p.id.eq(productId))
    .first();

  if (!product || !product.isActive || !product.isApproved) {
    throw new AppError(404, 'Product is not available');
  }

  const cart = await ensureCartRecord(userId);

  const existingItem = await db.orm.public.CartItem
    .where((ci) => and(ci.cartId.eq(cart.id), ci.productId.eq(productId)))
    .first();

  const desiredQty = (existingItem?.quantity ?? 0) + quantity;
  if (desiredQty > product.stock) {
    throw new AppError(
      409,
      `Insufficient stock for ${product.name}. Only ${product.stock} available.`
    );
  }

  if (existingItem) {
    await db.orm.public.CartItem
      .where((ci) => ci.id.eq(existingItem.id))
      .updateFirst({ quantity: desiredQty });
  } else {
    await db.orm.public.CartItem.create({
      cartId: cart.id,
      productId,
      quantity,
    });
  }

  return getUserCart(userId);
}

export async function updateCartItemQuantity(
  userId: number,
  itemId: number,
  quantityInput: unknown
) {
  const quantity = parseNonNegativeInt(quantityInput, 'quantity');
  const cart = await ensureCartRecord(userId);

  const existing = await db.orm.public.CartItem
    .where((ci) => and(ci.id.eq(itemId), ci.cartId.eq(cart.id)))
    .include('product')
    .first();

  if (!existing) {
    throw new AppError(404, 'Cart item not found');
  }

  if (quantity === 0) {
    await db.orm.public.CartItem
      .where((ci) => ci.id.eq(existing.id))
      .deleteFirst();
    return getUserCart(userId);
  }

  if (quantity > existing.product.stock) {
    throw new AppError(
      409,
      `Insufficient stock for ${existing.product.name}. Only ${existing.product.stock} available.`
    );
  }

  await db.orm.public.CartItem
    .where((ci) => ci.id.eq(existing.id))
    .updateFirst({ quantity });

  return getUserCart(userId);
}

export async function removeCartItem(userId: number, itemId: number) {
  const cart = await ensureCartRecord(userId);

  const existing = await db.orm.public.CartItem
    .where((ci) => and(ci.id.eq(itemId), ci.cartId.eq(cart.id)))
    .first();

  if (!existing) {
    throw new AppError(404, 'Cart item not found');
  }

  await db.orm.public.CartItem
    .where((ci) => ci.id.eq(existing.id))
    .deleteFirst();

  return getUserCart(userId);
}

export async function clearUserCart(userId: number) {
  const cart = await ensureCartRecord(userId);
  await db.orm.public.CartItem
    .where((ci) => ci.cartId.eq(cart.id))
    .deleteAll();

  return getUserCart(userId);
}
