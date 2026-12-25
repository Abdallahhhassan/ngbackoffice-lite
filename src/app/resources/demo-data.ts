import type { Row } from '../engine/core';

/**
 * Demo data for the live preview. Generated from a fixed seed, so every visitor sees the
 * same numbers and screenshots stay stable. Delete this file once you use a real API.
 */
export function demoSeed(now = new Date()): Record<string, Row[]> {
  const rand = mulberry32(20261223);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const between = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000);
  const iso = (d: Date) => d.toISOString();
  const day = (d: Date) => d.toISOString().slice(0, 10);

  const first = ['Sara', 'Omar', 'Lina', 'Youssef', 'Mona', 'Karim', 'Nour', 'Ahmed', 'Hana', 'Ali', 'Emma', 'Liam', 'Sofia', 'Noah', 'Mia', 'Lucas', 'Aya', 'Hassan', 'Farah', 'Adam', 'Laila', 'Zain', 'Olivia', 'Ethan'];
  const last = ['Hassan', 'Mostafa', 'Khalil', 'Saleh', 'Farouk', 'Nasser', 'Haddad', 'Mansour', 'Smith', 'Müller', 'Brown', 'Rossi', 'Garcia', 'Ibrahim', 'Aziz', 'Fischer'];
  const companies = ['Nile Trading', 'Desert Rose Co.', 'Bluewave Ltd', 'Cairo Crafts', 'Gulf Retail', 'Northwind', 'Atlas Supply', 'Palm Studio', 'Orbit Labs', ''];
  const places: [string, string[]][] = [
    ['EG', ['Cairo', 'Alexandria', 'Giza']],
    ['AE', ['Dubai', 'Abu Dhabi', 'Ras Al Khaimah']],
    ['SA', ['Riyadh', 'Jeddah']],
    ['US', ['New York', 'Austin']],
    ['GB', ['London', 'Manchester']],
    ['DE', ['Berlin', 'Munich']],
  ];
  const palette = ['#4f46e5', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6'];

  // Customers
  const customers: Row[] = [];
  for (let i = 1; i <= 40; i++) {
    const name = `${pick(first)} ${pick(last)}`;
    const [country, cities] = pick(places);
    const created = daysAgo(between(20, 520));
    customers.push({
      id: i,
      name,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}${i}@example.com`,
      phone: `+${between(1, 971)} ${between(100, 999)} ${between(1000, 9999)}`,
      company: pick(companies),
      country,
      city: pick(cities),
      tags: rand() < 0.2 ? ['vip'] : rand() < 0.3 ? ['wholesale'] : rand() < 0.5 ? ['returning'] : ['new'],
      totalSpent: between(0, 60) * 25,
      ordersCount: between(0, 24),
      active: rand() > 0.1,
      avatar: initialsAvatar(name, palette[i % palette.length]),
      notes: '',
      createdAt: iso(created),
      updatedAt: iso(created),
    });
  }

  // Products
  const catalog: [string, string, string, number][] = [
    ['electronics', 'ELC', 'Wireless Earbuds', 59], ['electronics', 'ELC', 'Smart Watch', 149], ['electronics', 'ELC', 'USB-C Hub', 39],
    ['electronics', 'ELC', 'Mechanical Keyboard', 99], ['electronics', 'ELC', 'Portable Speaker', 79], ['electronics', 'ELC', '4K Webcam', 119],
    ['electronics', 'ELC', 'Power Bank 20000mAh', 45], ['electronics', 'ELC', 'Noise Cancelling Headphones', 229],
    ['home', 'HOM', 'Ceramic Mug Set', 24], ['home', 'HOM', 'Linen Throw', 49], ['home', 'HOM', 'Desk Lamp', 35], ['home', 'HOM', 'Cast Iron Pan', 42],
    ['home', 'HOM', 'Scented Candle', 18], ['home', 'HOM', 'Coffee Grinder', 65], ['home', 'HOM', 'Plant Pot Trio', 29],
    ['fashion', 'FSH', 'Leather Wallet', 39], ['fashion', 'FSH', 'Canvas Sneakers', 69], ['fashion', 'FSH', 'Wool Scarf', 32], ['fashion', 'FSH', 'Denim Jacket', 89],
    ['fashion', 'FSH', 'Silk Tie', 28], ['fashion', 'FSH', 'Sunglasses', 55], ['fashion', 'FSH', 'Backpack', 74],
    ['beauty', 'BTY', 'Face Serum', 34], ['beauty', 'BTY', 'Hand Cream', 12], ['beauty', 'BTY', 'Argan Oil', 22], ['beauty', 'BTY', 'Lip Balm Set', 15], ['beauty', 'BTY', 'Perfume 50ml', 95],
    ['sports', 'SPT', 'Yoga Mat', 38], ['sports', 'SPT', 'Water Bottle', 19], ['sports', 'SPT', 'Running Shorts', 27], ['sports', 'SPT', 'Resistance Bands', 21],
    ['sports', 'SPT', 'Dumbbell Pair', 59], ['sports', 'SPT', 'Cycling Gloves', 25],
  ];
  const products: Row[] = catalog.map(([category, prefix, name, price], i) => {
    const created = daysAgo(between(60, 600));
    return {
      id: i + 1,
      name,
      sku: `${prefix}-${1000 + i * 7}`,
      category,
      price,
      discount: rand() < 0.25 ? pick([5, 10, 15, 20]) : 0,
      stock: rand() < 0.15 ? between(0, 8) : between(15, 240),
      sold: between(0, 400),
      status: rand() < 0.08 ? 'draft' : rand() < 0.05 ? 'archived' : 'active',
      tags: rand() < 0.3 ? ['bestseller'] : [],
      image: productImage(name, palette[i % palette.length]),
      description: `${name}. Demo product description you can edit.`,
      createdAt: iso(created),
      updatedAt: iso(created),
    };
  });

  return { products, customers };
}

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Small SVG avatar with initials, so the demo loads no outside images. */
function initialsAvatar(name: string, color: string): string {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${color}"/><text x="50%" y="54%" font-family="Arial,sans-serif" font-size="26" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="middle">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function productImage(name: string, color: string): string {
  const letter = name.charAt(0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".9"/><stop offset="1" stop-color="${color}" stop-opacity=".45"/></linearGradient></defs><rect width="64" height="64" rx="10" fill="url(#g)"/><text x="50%" y="56%" font-family="Arial,sans-serif" font-size="30" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="middle">${letter}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
