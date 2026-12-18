import {
  CUSTOMER_COOKIE_NAME,
  getCustomerSession,
  hashPassword,
  signCustomerToken,
  verifyPassword,
} from '../auth';
import { getDb, runInTransaction } from '../db';
import '../seed';
import type { CustomerSessionPayload, Order } from '../types';
import { getOrderItemsAndHistory, mapOrderRow } from './orders';

export interface CustomerAccountRecord {
  id: number;
  customer_id: number;
  name: string;
  email: string;
  phone: string;
  created_at: string;
}

export function registerCustomerAccount(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): { account: CustomerAccountRecord; token: string } {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();
  const password = input.password;

  if (!name) throw new Error('Please enter your full name.');
  if (!email || !email.includes('@')) throw new Error('Please enter a valid email address.');
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');

  return runInTransaction((db) => {
    const existingAcct = db
      .prepare('SELECT id FROM customer_accounts WHERE LOWER(email) = ?')
      .get(email) as { id: number } | undefined;
    if (existingAcct) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    const now = new Date().toISOString();
    let customerRow = db
      .prepare('SELECT id FROM customers WHERE LOWER(email) = ?')
      .get(email) as { id: number } | undefined;

    if (!customerRow && phone) {
      const digits = phone.replace(/\D/g, '').slice(-10);
      if (digits.length >= 10) {
        customerRow = db
          .prepare("SELECT id FROM customers WHERE REPLACE(REPLACE(phone, '+91', ''), ' ', '') LIKE ? LIMIT 1")
          .get(`%${digits}`) as { id: number } | undefined;
      }
    }

    let customerId: number;
    if (customerRow) {
      customerId = customerRow.id;
      db.prepare('UPDATE customers SET name = COALESCE(NULLIF(?, \'\'), name), phone = COALESCE(NULLIF(?, \'\'), phone) WHERE id = ?').run(
        name,
        phone,
        customerId
      );
    } else {
      const custRes = db
        .prepare(
          `INSERT INTO customers (name, email, phone, city, state, total_orders, total_spent, last_order_at, created_at)
           VALUES (?, ?, ?, '', '', 0, 0, NULL, ?)`
        )
        .run(name, email, phone, now);
      customerId = Number(custRes.lastInsertRowid);
    }

    const acctRes = db
      .prepare(
        `INSERT INTO customer_accounts (customer_id, name, email, phone, password_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(customerId, name, email, phone, hashPassword(password), now);

    const accountId = Number(acctRes.lastInsertRowid);
    const token = signCustomerToken({
      customerAccountId: accountId,
      customerId,
      email,
      name,
      phone,
    });

    return {
      account: {
        id: accountId,
        customer_id: customerId,
        name,
        email,
        phone,
        created_at: now,
      },
      token,
    };
  });
}

export function loginCustomerAccount(input: {
  email: string;
  password: string;
}): { account: CustomerAccountRecord; token: string } {
  const email = input.email.trim().toLowerCase();
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM customer_accounts WHERE LOWER(email) = ?')
    .get(email) as Record<string, unknown> | undefined;

  if (!row || !verifyPassword(input.password, String(row.password_hash))) {
    throw new Error('Invalid email address or password.');
  }

  const accountId = Number(row.id);
  const customerId = Number(row.customer_id || 0);
  const name = String(row.name);
  const phone = String(row.phone || '');

  const token = signCustomerToken({
    customerAccountId: accountId,
    customerId,
    email,
    name,
    phone,
  });

  return {
    account: {
      id: accountId,
      customer_id: customerId,
      name,
      email,
      phone,
      created_at: String(row.created_at),
    },
    token,
  };
}

export function listCustomerOrders(session: CustomerSessionPayload): Order[] {
  const db = getDb();
  const digits = session.phone.replace(/\D/g, '').slice(-10);
  const rows = (
    digits.length >= 10
      ? db
          .prepare(
            `SELECT * FROM orders
             WHERE customer_id = ?
                OR LOWER(customer_email) = ?
                OR REPLACE(REPLACE(customer_phone, '+91', ''), ' ', '') LIKE ?
             ORDER BY created_at DESC, id DESC`
          )
          .all(session.customerId, session.email.toLowerCase(), `%${digits}`)
      : db
          .prepare(
            `SELECT * FROM orders
             WHERE customer_id = ? OR LOWER(customer_email) = ?
             ORDER BY created_at DESC, id DESC`
          )
          .all(session.customerId, session.email.toLowerCase())
  ) as Record<string, unknown>[];

  return rows.map((row) => {
    const { items, history } = getOrderItemsAndHistory(Number(row.id));
    return mapOrderRow(row, items, history);
  });
}

export async function getAuthenticatedCustomerData() {
  const session = await getCustomerSession();
  if (!session) return null;
  const orders = listCustomerOrders(session);
  return { session, orders };
}

export { CUSTOMER_COOKIE_NAME };
