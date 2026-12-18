import { getDb } from './db';
import './seed';

const db = getDb();
const counts = {
  categories: (db.prepare('SELECT COUNT(*) AS c FROM categories').get() as { c: number }).c,
  products: (db.prepare('SELECT COUNT(*) AS c FROM products').get() as { c: number }).c,
  orders: (db.prepare('SELECT COUNT(*) AS c FROM orders').get() as { c: number }).c,
  coupons: (db.prepare('SELECT COUNT(*) AS c FROM coupons').get() as { c: number }).c,
  admins: (db.prepare('SELECT COUNT(*) AS c FROM admin_users').get() as { c: number }).c,
};
console.log('SN STORE SQLite initialized & seeded:', counts);
