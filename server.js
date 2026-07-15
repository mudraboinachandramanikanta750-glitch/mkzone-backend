// M.K MOBILE ZONE — Backend API Server
// Simple Express + JSON-file storage. Swap to MongoDB later without changing the frontend calls.

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;
const DATA_DIR = path.join(__dirname, 'data');

app.use(cors());          // allows index.html / admin.html (opened as local files) to call this API
app.use(express.json({ limit: '20mb' }));  // higher limit needed for base64 photo uploads from sell requests

// ---------- tiny JSON-file "database" helpers ----------
function readData(file) {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf-8'));
}
function writeData(file, data) {
  fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(data, null, 2));
}

// ================= PRODUCTS =================
app.get('/api/products', (req, res) => {
  res.json(readData('products.json'));
});

app.post('/api/products', (req, res) => {
  const products = readData('products.json');
  const nextId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
  const newProduct = { id: nextId, old: req.body.price ? Math.round(req.body.price * 1.35) : 0, warranty: '6 Months', ...req.body, id: nextId };
  products.unshift(newProduct);
  writeData('products.json', products);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', (req, res) => {
  const products = readData('products.json');
  const idx = products.findIndex(p => p.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  products[idx] = { ...products[idx], ...req.body, id: products[idx].id };
  writeData('products.json', products);
  res.json(products[idx]);
});

app.delete('/api/products/:id', (req, res) => {
  let products = readData('products.json');
  const exists = products.some(p => p.id === Number(req.params.id));
  if (!exists) return res.status(404).json({ error: 'Product not found' });
  products = products.filter(p => p.id !== Number(req.params.id));
  writeData('products.json', products);
  res.json({ success: true });
});

// ================= ORDERS =================
app.get('/api/orders', (req, res) => {
  res.json(readData('orders.json'));
});

app.post('/api/orders', (req, res) => {
  const orders = readData('orders.json');
  const newOrder = {
    id: 'MK' + Math.floor(100000 + Math.random() * 900000),
    status: 'Pending',
    date: 'Just now',
    ...req.body,
  };
  orders.unshift(newOrder);
  writeData('orders.json', orders);

  // reduce stock for ordered product if it matches a known product name
  if (req.body.items) {
    const products = readData('products.json');
    const p = products.find(p => p.name === req.body.items);
    if (p && p.stock > 0) { p.stock -= 1; writeData('products.json', products); }
  }

  res.status(201).json(newOrder);
});

app.put('/api/orders/:id', (req, res) => {
  const orders = readData('orders.json');
  const idx = orders.findIndex(o => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });
  orders[idx] = { ...orders[idx], ...req.body };
  writeData('orders.json', orders);
  res.json(orders[idx]);
});

// ================= CUSTOMERS =================
app.get('/api/customers', (req, res) => {
  res.json(readData('customers.json'));
});

// ================= COUPONS =================
app.get('/api/coupons', (req, res) => {
  res.json(readData('coupons.json'));
});

app.post('/api/coupons', (req, res) => {
  const coupons = readData('coupons.json');
  coupons.push(req.body);
  writeData('coupons.json', coupons);
  res.status(201).json(req.body);
});

app.delete('/api/coupons/:code', (req, res) => {
  let coupons = readData('coupons.json');
  coupons = coupons.filter(c => c.code !== req.params.code);
  writeData('coupons.json', coupons);
  res.json({ success: true });
});

// ================= SELL REQUESTS (customer wants to sell their phone to us) =================
app.get('/api/sell-requests', (req, res) => {
  res.json(readData('sellRequests.json'));
});

app.post('/api/sell-requests', (req, res) => {
  const requests = readData('sellRequests.json');
  const nextId = requests.length ? Math.max(...requests.map(r => r.id)) + 1 : 1;
  const newRequest = {
    id: nextId,
    status: 'New',
    submittedAt: new Date().toLocaleString('en-IN'),
    ...req.body,
  };
  requests.unshift(newRequest);
  writeData('sellRequests.json', requests);
  res.status(201).json(newRequest);
});

app.put('/api/sell-requests/:id', (req, res) => {
  const requests = readData('sellRequests.json');
  const idx = requests.findIndex(r => r.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'Request not found' });
  requests[idx] = { ...requests[idx], ...req.body };
  writeData('sellRequests.json', requests);
  res.json(requests[idx]);
});

app.delete('/api/sell-requests/:id', (req, res) => {
  let requests = readData('sellRequests.json');
  requests = requests.filter(r => r.id !== Number(req.params.id));
  writeData('sellRequests.json', requests);
  res.json({ success: true });
});

// ================= HEALTH CHECK =================
app.get('/', (req, res) => {
  res.send('M.K MOBILE ZONE API is running. Try /api/products');
});

const server = app.listen(PORT, () => {
  console.log(`\n  M.K MOBILE ZONE backend running at http://localhost:${PORT}`);
  console.log(`  Try it: http://localhost:${PORT}/api/products\n`);
  console.log(`  Leave this window open. Now open mk-mobile-zone.html and mk-mobile-zone-admin.html in your browser.\n`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`\n  ERROR: Port ${PORT} is already being used by something else.`);
    console.log(`  This usually means the server is already running in another window —`);
    console.log(`  check if you already have it open, or close that window and try again.\n`);
  } else {
    console.log(`\n  ERROR starting server: ${err.message}\n`);
  }
});
