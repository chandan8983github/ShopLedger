var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

var orderDb = {
  orders: [
    { id: 1001, date: '28/12/2021', status: 'completed' },
    { id: 1002, date: '01/01/2022', status: 'completed' },
    { id: 1003, date: '15/01/2022', status: 'cancelled' },
    { id: 1004, date: '31/01/2022', status: 'completed' },
    { id: 1007, date: '04/03/2022', status: 'completed' },
    { id: 1008, date: '15/03/2022', status: 'completed' },
    { id: 1009, date: '15/03/2022', status: 'completed' }
  ]
};

function orderIds(filters) {
  return orders.list(orderDb, filters).map(function (order) { return order.id; });
}

function settlementDb() {
  return {
    customers: [{ id: 1, name: 'Sample customer', openingBalance: 450, totalBilled: 1982.01, totalSettled: 1200, balance: 1232.01 }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('order history sorts newest first across months and years', function () {
  assert.deepEqual(orderIds(), [1009, 1008, 1007, 1004, 1003, 1002, 1001]);
  assert.equal(orderDb.orders[0].id, 1001);
});

test('order history applies inclusive calendar date bounds and a status filter', function () {
  assert.deepEqual(orderIds({ from: '2022-01-01', to: '2022-01-31' }), [1004, 1003, 1002]);
  assert.deepEqual(orderIds({ from: '01/01/2022', to: '2022-01-31', status: 'completed' }), [1004, 1002]);
  assert.deepEqual(orderIds({ from: '2022-03-04' }), [1009, 1008, 1007]);
  assert.deepEqual(orderIds({ to: '2022-01-01' }), [1002, 1001]);
});

test('fiscal year still rolls over on 1 April for both date formats', function () {
  assert.equal(dates.getFiscalYear('31/03/2022'), 'FY21-22');
  assert.equal(dates.getFiscalYear('2022-04-01'), 'FY22-23');
});

test('a Khata settlement from a text amount updates the balance numerically', function () {
  var db = settlementDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi', 'Part payment');

  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
  assert.deepEqual(db.settlements, [result.settlement]);
  assert.equal(db.nextSettlementId, 502);
});

test('invalid Khata settlement amounts leave the ledger unchanged', function () {
  var db = settlementDb();
  var invalidAmounts = ['', 'abc', 0, -20, 'Infinity', NaN, true, [500]];

  for (var i = 0; i < invalidAmounts.length; i++) {
    assert.equal(ledger.recordSettlement(db, 1, invalidAmounts[i]).ok, false);
    assert.deepEqual(db, settlementDb());
  }
});

test('the settlement route audits the numeric amount recorded in the ledger', function (t) {
  var store = require('../lib/store');
  var router = require('../routes/customers');
  var db = settlementDb();
  t.mock.method(store, 'read', function () { return db; });
  var write = t.mock.method(store, 'write', function (saved) { assert.equal(saved, db); });
  var statusCode;
  var response;

  router.handle({ method: 'POST', url: '/customers/1/settle', body: { amount: ' 00500.5 ' } }, {
    status: function (code) { statusCode = code; return this; },
    json: function (body) { response = body; }
  }, function (err) { assert.ifError(err); });

  assert.equal(statusCode, 201);
  assert.equal(response.settlement.amount, 500.50);
  assert.equal(response.customer.balance, 731.51);
  assert.equal(db.auditLog[0].details, 'Sample customer settled ₹500.50 via UPI');
  assert.equal(write.mock.callCount(), 1);
});
