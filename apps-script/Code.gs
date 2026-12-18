/**
 * SN STORE — Google Sheets Backend API (Google Apps Script Web App)
 *
 * Setup:
 * 1. Create a Google Sheet and open Extensions -> Apps Script.
 * 2. Paste this file into Code.gs.
 * 3. Under Project Settings -> Script Properties, add:
 *    - API_SECRET = <matching APPS_SCRIPT_API_SECRET from .env.local>
 * 4. Run setupAllSheets() once to initialize the 9 tabs & headers.
 * 5. Deploy -> New deployment -> Web app (Execute as: Me, Who has access: Anyone).
 * 6. Copy the Web App URL into APPS_SCRIPT_WEB_APP_URL in .env.local.
 */

const SHEET_HEADERS = {
  Products: [
    'ID', 'SKU', 'Name', 'Slug', 'Category', 'Price (INR)', 'Compare At (INR)',
    'Stock', 'Low Stock Threshold', 'Bestseller', 'New Arrival', 'Personalisable',
    'Hamper Eligible', 'Demo Inventory', 'Active', 'Sales Count', 'Primary Image', 'Updated At'
  ],
  Categories: ['ID', 'Name', 'Slug', 'Description', 'Starting Price (INR)', 'Sort Order', 'Visible'],
  Orders: [
    'Order Number', 'Customer Name', 'Email', 'Mobile', 'Address Line 1', 'Address Line 2',
    'Locality', 'City', 'State', 'PIN Code', 'Landmark', 'Payment Method', 'Payment Status',
    'Order Status', 'Subtotal', 'Shipping Fee', 'Discount', 'Coupon Code', 'Total (INR)',
    'Gift Message', 'Courier Name', 'Tracking Number', 'Created At', 'Updated At'
  ],
  'Order Items': [
    'Order Number', 'Item Type', 'Product ID', 'Product Name', 'SKU', 'Variant',
    'Unit Price', 'Quantity', 'Line Total', 'Personalisation Note', 'Hamper Details JSON'
  ],
  Customers: [
    'Customer ID', 'Name', 'Email', 'Mobile', 'City', 'State', 'Total Orders', 'Total Spent (INR)', 'Last Order At'
  ],
  Inventory: ['SKU', 'Product Name', 'Category', 'Available Stock', 'Low Stock Threshold', 'Status', 'Last Updated'],
  Coupons: ['Code', 'Description', 'Type', 'Value', 'Min Order', 'Usage Limit', 'Used Count', 'Expires At', 'Active'],
  Reviews: ['Product ID', 'Order Number', 'Customer Name', 'City', 'Rating', 'Title', 'Comment', 'Verified', 'Created At'],
  'Store Settings': ['Key', 'Value JSON', 'Updated At']
};

function setupAllSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEET_HEADERS).forEach(function (tabName) {
    let sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(SHEET_HEADERS[tabName]);
      sheet.getRange(1, 1, 1, SHEET_HEADERS[tabName].length)
        .setFontWeight('bold')
        .setBackground('#F6DDE5')
        .setFontColor('#403238');
      sheet.setFrozenRows(1);
    }
  });
}

function authorize_(providedSecret) {
  const expected = PropertiesService.getScriptProperties().getProperty('API_SECRET') || '';
  if (!expected || providedSecret !== expected) {
    throw new Error('Unauthorized request.');
  }
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function sanitizeCell_(val) {
  if (typeof val !== 'string') return val;
  if (/^[=+\-@\t\r]/.test(val)) {
    return "'" + val;
  }
  return val;
}

function sanitizeRow_(arr) {
  return arr.map(sanitizeCell_);
}

function doGet(e) {
  try {
    authorize_(e && e.parameter ? e.parameter.secret : '');
    const action = (e && e.parameter && e.parameter.action) || 'health';
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (action === 'health') {
      return jsonResponse_({ ok: true, sheets: Object.keys(SHEET_HEADERS) });
    }
    if (action === 'getOrder') {
      const orderNumber = String((e.parameter && e.parameter.orderNumber) || '').toUpperCase().replace(/^#/, '');
      const ordersSheet = ss.getSheetByName('Orders');
      const itemsSheet = ss.getSheetByName('Order Items');
      if (!ordersSheet) return jsonResponse_({ ok: false, error: 'Orders sheet missing.' });
      const rows = ordersSheet.getDataRange().getValues();
      const headers = rows[0];
      for (var i = 1; i < rows.length; i++) {
        if (String(rows[i][0]).toUpperCase().replace(/^#/, '') === orderNumber) {
          var orderObj = {};
          headers.forEach(function (h, idx) { orderObj[h] = rows[i][idx]; });
          var itemList = [];
          if (itemsSheet) {
            var iRows = itemsSheet.getDataRange().getValues();
            for (var j = 1; j < iRows.length; j++) {
              if (String(iRows[j][0]).toUpperCase().replace(/^#/, '') === orderNumber) {
                itemList.push({
                  type: iRows[j][1],
                  name: iRows[j][3],
                  sku: iRows[j][4],
                  variant: iRows[j][5],
                  unitPrice: iRows[j][6],
                  quantity: iRows[j][7],
                  lineTotal: iRows[j][8]
                });
              }
            }
          }
          return jsonResponse_({ ok: true, order: orderObj, items: itemList });
        }
      }
      return jsonResponse_({ ok: false, error: 'Order not found.' });
    }
    return jsonResponse_({ ok: true });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    authorize_(body.secret);
    setupAllSheets();
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const payload = body.payload || {};

    if (body.action === 'upsertOrder' && payload.order) {
      const o = payload.order;
      const ordersSheet = ss.getSheetByName('Orders');
      ordersSheet.appendRow(sanitizeRow_([
        o.order_number, o.customer_name, o.customer_email, o.customer_phone,
        o.address_line1, o.address_line2 || '', o.locality || '', o.city, o.state, o.pincode,
        o.landmark || '', o.payment_method, o.payment_status, o.status,
        o.subtotal, o.shipping_fee, o.discount_amount, o.coupon_code || '',
        o.total, o.gift_message || '', o.courier_name || '', o.tracking_number || '',
        o.created_at, o.updated_at
      ]));

      const itemsSheet = ss.getSheetByName('Order Items');
      (o.items || []).forEach(function (it) {
        itemsSheet.appendRow([
          o.order_number, it.item_type, it.product_id || '', it.name, it.sku || '',
          it.variant || '', it.unit_price, it.quantity, it.line_total,
          it.personalisation_note || '', it.custom_box ? JSON.stringify(it.custom_box) : ''
        ]);
      });

      const custSheet = ss.getSheetByName('Customers');
      custSheet.appendRow([
        o.customer_id || '', o.customer_name, o.customer_email, o.customer_phone,
        o.city, o.state, '', o.total, o.created_at
      ]);

      return jsonResponse_({ ok: true, synced: o.order_number });
    }

    if (body.action === 'updateOrderStatus') {
      const ordersSheet = ss.getSheetByName('Orders');
      const rows = ordersSheet.getDataRange().getValues();
      const targetNum = String(payload.orderNumber || '').toUpperCase().replace(/^#/, '');
      for (var r = 1; r < rows.length; r++) {
        if (String(rows[r][0]).toUpperCase().replace(/^#/, '') === targetNum) {
          ordersSheet.getRange(r + 1, 13).setValue(payload.paymentStatus || rows[r][12]);
          ordersSheet.getRange(r + 1, 14).setValue(payload.status || rows[r][13]);
          ordersSheet.getRange(r + 1, 21).setValue(payload.courierName || rows[r][20]);
          ordersSheet.getRange(r + 1, 22).setValue(payload.trackingNumber || rows[r][21]);
          ordersSheet.getRange(r + 1, 24).setValue(payload.updatedAt || new Date().toISOString());
          break;
        }
      }
      return jsonResponse_({ ok: true });
    }

    if (body.action === 'upsertProduct' && payload.product) {
      const p = payload.product;
      const prodSheet = ss.getSheetByName('Products');
      const rows = prodSheet.getDataRange().getValues();
      const rowValues = [
        p.id, p.sku, p.name, p.slug, p.category_name || p.category_id,
        p.price, p.compare_at_price || '', p.stock, p.low_stock_threshold,
        p.is_bestseller ? 'Yes' : 'No', p.is_new_arrival ? 'Yes' : 'No',
        p.is_personalisable ? 'Yes' : 'No', p.is_gift_box_eligible ? 'Yes' : 'No',
        p.is_demo_inventory ? 'Yes' : 'No', p.is_active ? 'Yes' : 'No',
        p.sales_count || 0, (p.images && p.images[0]) || '', p.updated_at || new Date().toISOString()
      ];
      var found = false;
      for (var k = 1; k < rows.length; k++) {
        if (Number(rows[k][0]) === Number(p.id)) {
          prodSheet.getRange(k + 1, 1, 1, rowValues.length).setValues([rowValues]);
          found = true;
          break;
        }
      }
      if (!found) {
        prodSheet.appendRow(rowValues);
      }
      return jsonResponse_({ ok: true });
    }

    return jsonResponse_({ ok: false, error: 'Unsupported action' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: err.message });
  } finally {
    lock.releaseLock();
  }
}
