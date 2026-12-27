import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateDailySales,
  buildOrderSmsMessage,
  buildOrdersCsv,
  calculateCartTotals,
  canTransitionOrderStatus,
  escapeCsvCell,
  isSafeImageUrl,
  isValidBDPhone,
  isValidTrxId,
  normalizeBDPhone,
} from './commerce';
import type { Order, Product } from '../types';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    name: 'ক্রিমসন হেডফোন',
    category: 'electronics',
    price: 2000,
    stock: 5,
    sku: 'GZ-E1',
    description: 'টেস্ট',
    image: '/src/assets/images/product_headphones_pro_1798338770299.jpg',
    variants: ['Crimson'],
    active: true,
  },
  {
    id: 'p2',
    name: 'গ্লো সিরাম',
    category: 'cosmetics',
    price: 1000,
    stock: 2,
    sku: 'GZ-C1',
    description: 'টেস্ট',
    image: '/src/assets/images/product_cosmetics_set_1798338769392.jpg',
    variants: ['30ml'],
    active: true,
  },
];

test('validates and normalizes Bangladesh phone numbers', () => {
  assert.equal(isValidBDPhone('01712345678'), true);
  assert.equal(isValidBDPhone('+8801812-345678'), true);
  assert.equal(isValidBDPhone('01212345678'), false);
  assert.equal(isValidBDPhone('12345'), false);
  assert.equal(normalizeBDPhone('+88 01912-345678'), '01912345678');
});

test('validates payment transaction IDs and safe image URLs', () => {
  assert.equal(isValidTrxId('BK99A88X'), true);
  assert.equal(isValidTrxId('ab'), false);
  assert.equal(isValidTrxId('<script>'), false);

  assert.equal(isSafeImageUrl('/src/assets/images/hero_genz_banner_1798338771069.jpg'), true);
  assert.equal(isSafeImageUrl('https://cdn.example.com/item.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('http://insecure.example.com/a.jpg'), false);
});

test('calculates cart totals with delivery fees, coupons, and stock caps', () => {
  const basic = calculateCartTotals(
    [{ productId: 'p1', variant: 'Crimson', quantity: 1 }],
    sampleProducts,
    'dhaka'
  );
  assert.equal(basic.subtotal, 2000);
  assert.equal(basic.deliveryFee, 70);
  assert.equal(basic.discount, 0);
  assert.equal(basic.total, 2070);

  const freeDelivery = calculateCartTotals(
    [
      { productId: 'p1', variant: 'Crimson', quantity: 1 },
      { productId: 'p2', variant: '30ml', quantity: 10 }, // capped at stock=2
    ],
    sampleProducts,
    'outside_dhaka'
  );
  assert.equal(freeDelivery.subtotal, 4000);
  assert.equal(freeDelivery.deliveryFee, 0);
  assert.equal(freeDelivery.total, 4000);
  assert.equal(freeDelivery.itemCount, 3);

  const couponed = calculateCartTotals(
    [{ productId: 'p1', variant: 'Crimson', quantity: 1 }],
    sampleProducts,
    'outside_dhaka',
    'genz10'
  );
  assert.equal(couponed.couponApplied, 'GENZ10');
  assert.equal(couponed.discount, 200);
  assert.equal(couponed.total, 1930);
});

test('enforces valid order status transitions and builds Bengali SMS', () => {
  assert.equal(canTransitionOrderStatus('pending', 'confirmed'), true);
  assert.equal(canTransitionOrderStatus('out_for_delivery', 'delivered'), true);
  assert.equal(canTransitionOrderStatus('delivered', 'pending'), false);
  assert.equal(canTransitionOrderStatus('cancelled', 'shipped'), false);

  const sms = buildOrderSmsMessage({
    id: 'GZ-2027-101',
    customerName: 'সাদিয়া',
    total: 2570,
    status: 'pending',
    paymentMethod: 'bkash',
  });
  assert.match(sms, /GZ-2027-101/);
  assert.match(sms, /bKash/);
  assert.match(sms, /৳2,570/);
});

test('neutralizes CSV formula injection and aggregates daily sales', () => {
  assert.equal(escapeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  const now = new Date('2026-12-26T12:00:00Z');
  const orders: Order[] = [
    {
      id: 'GZ-1',
      customerName: '=EVIL',
      phone: '01711111111',
      address: 'ঢাকা',
      zone: 'dhaka',
      items: [],
      subtotal: 1500,
      deliveryFee: 70,
      discount: 0,
      total: 1570,
      paymentMethod: 'cod',
      paymentStatus: 'cod_due',
      status: 'confirmed',
      events: [],
      createdAt: '2026-12-26T09:00:00Z',
      updatedAt: '2026-12-26T09:00:00Z',
    },
    {
      id: 'GZ-2',
      customerName: 'রাহাত',
      phone: '01811111111',
      address: 'চট্টগ্রাম',
      zone: 'outside_dhaka',
      items: [],
      subtotal: 2000,
      deliveryFee: 130,
      discount: 0,
      total: 2130,
      paymentMethod: 'bkash',
      paymentStatus: 'paid',
      status: 'cancelled',
      events: [],
      createdAt: '2026-12-26T10:00:00Z',
      updatedAt: '2026-12-26T10:00:00Z',
    },
  ];

  const csv = buildOrdersCsv(orders);
  assert.match(csv, /'=EVIL/);

  const daily = aggregateDailySales(orders, 7, now);
  assert.equal(daily.length, 7);
  assert.equal(daily[6].revenue, 1570);
  assert.equal(daily[6].orders, 1);
});
