var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('checkout allows the last sellable units and keeps wholesale holds intact', function () {
  var products = [
    { id: 6, name: 'Ghee', stock: 1, reserved: 0 },
    { id: 11, name: 'Chilli powder', stock: 4, reserved: 3 }
  ];
  var items = [{ id: 6, qty: 1 }, { id: 11, qty: 1 }];

  assert.deepEqual(inventory.check(products, items), { ok: true });
  inventory.reserve(products, items);

  assert.deepEqual(products.map(function (p) { return p.stock; }), [0, 3]);
  assert.deepEqual(products.map(inventory.getSellableStock), [0, 0]);
  assert.equal(products[1].reserved, 3);
  assert.equal(inventory.check(products, [{ id: 11, qty: 1 }]).ok, false);
});

test('checkout counts repeated lines for a product against the same sellable stock', function () {
  var products = [{ id: 11, name: 'Chilli powder', stock: 10, reserved: 6 }];

  assert.equal(inventory.check(products, [{ id: 11, qty: 5 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 11, qty: 3 }, { id: '11', qty: 2 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 11, qty: 2 }, { id: '11', qty: 2 }]).ok, true);
  assert.equal(products[0].stock, 10);
});

test('cancelling a pending Khata order restores physical stock and reverses the debit once', function () {
  var order = {
    id: 1007, status: 'pending', paymentMode: 'khata', customerId: 1, total: 400,
    items: [{ id: 6, qty: 2 }, { id: 11, qty: 1 }]
  };
  var db = {
    products: [
      { id: 6, stock: 6, reserved: 3 },
      { id: 11, stock: 2, reserved: 0 }
    ],
    orders: [order],
    customers: [{ id: 1, openingBalance: 200, totalBilled: 900, totalSettled: 100, balance: 1000 }]
  };
  inventory.reserve(db.products, order.items);
  assert.deepEqual(db.products.map(function (p) { return p.stock; }), [4, 1]);

  assert.equal(orders.cancel(db, 1007, 'Customer cancelled').ok, true);
  assert.equal(order.status, 'cancelled');
  assert.equal(order.cancelReason, 'Customer cancelled');
  assert.equal(orders.cancel(db, 1007).ok, false);
  assert.deepEqual(db.products.map(function (p) { return p.stock; }), [6, 2]);
  assert.deepEqual(db.products.map(function (p) { return p.reserved; }), [3, 0]);
  assert.deepEqual(db.products.map(inventory.getSellableStock), [3, 2]);
  assert.equal(db.customers[0].totalBilled, 500);
  assert.equal(db.customers[0].balance, 600);
});

test('releasing a wholesale hold reduces reserved units without changing physical stock', function () {
  var products = [{ id: 11, stock: 4, reserved: 3 }];

  inventory.release(products, [{ productId: 11, qty: 2 }]);

  assert.deepEqual(products[0], { id: 11, stock: 4, reserved: 1 });
});
