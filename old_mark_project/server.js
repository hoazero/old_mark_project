const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const DEPOSITS_FILE = path.join(DATA_DIR, 'deposits.json');

function ensureDataFile(filePath, defaultValue) {
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(defaultValue, null, 2));
  }
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return [];
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

function initData() {
  ensureDataFile(USERS_FILE, []);
  ensureDataFile(PRODUCTS_FILE, []);
  ensureDataFile(DEPOSITS_FILE, []);

  const users = readJson(USERS_FILE);
  const adminExists = users.some((user) => user.email === 'admin@oldmark.com');
  if (!adminExists) {
    users.unshift({
      id: 'admin-1',
      name: 'Admin Old Mark',
      email: 'admin@oldmark.com',
      password: 'admin123',
      role: 'admin',
      balance: 10000,
      verified: true,
      verification: { step: 3, status: 'approved' },
    });
    writeJson(USERS_FILE, users);
  }
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function getUserById(userId) {
  const users = readJson(USERS_FILE);
  return users.find((user) => user.id === userId) || null;
}

function getUserByEmail(email) {
  const users = readJson(USERS_FILE);
  return users.find((user) => user.email.toLowerCase() === email.toLowerCase()) || null;
}

function saveUser(user) {
  const users = readJson(USERS_FILE);
  const index = users.findIndex((entry) => entry.id === user.id);
  if (index >= 0) {
    users[index] = user;
  } else {
    users.push(user);
  }
  writeJson(USERS_FILE, users);
}

function getProducts() {
  return readJson(PRODUCTS_FILE).sort((a, b) => b.createdAt - a.createdAt);
}

function saveProduct(product) {
  const products = readJson(PRODUCTS_FILE);
  const index = products.findIndex((entry) => entry.id === product.id);
  if (index >= 0) {
    products[index] = product;
  } else {
    products.push(product);
  }
  writeJson(PRODUCTS_FILE, products);
}

function deleteProduct(productId) {
  const products = readJson(PRODUCTS_FILE);
  const filtered = products.filter((entry) => entry.id !== productId);
  writeJson(PRODUCTS_FILE, filtered);
}

function buildAiSuggestions(query, products) {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  return products
    .map((product) => {
      const haystack = `${product.name} ${product.description} ${product.category} ${product.condition}`.toLowerCase();
      const score = terms.reduce((sum, term) => sum + (haystack.includes(term) ? 3 : 0), 0);
      return { ...product, score };
    })
    .filter((product) => product.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
}

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
  };
  const contentType = contentTypes[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

function handleApi(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;

  if (pathname === '/api/auth/register' && req.method === 'POST') {
    parseBody(req)
      .then((body) => {
        const { name, email, password } = body;
        if (!name || !email || !password) {
          return sendJson(res, 400, { error: 'Vui lòng nhập đầy đủ thông tin.' });
        }
        if (getUserByEmail(email)) {
          return sendJson(res, 400, { error: 'Email đã tồn tại.' });
        }
        const user = {
          id: `u-${Date.now()}`,
          name,
          email,
          password,
          role: 'user',
          balance: 0,
          verified: false,
          verification: { step: 0, status: 'not-started' },
        };
        const users = readJson(USERS_FILE);
        users.push(user);
        writeJson(USERS_FILE, users);
        return sendJson(res, 201, { user });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
    return;
  }

  if (pathname === '/api/auth/login' && req.method === 'POST') {
    parseBody(req)
      .then((body) => {
        const user = getUserByEmail(body.email || '');
        if (!user || user.password !== body.password) {
          return sendJson(res, 401, { error: 'Email hoặc mật khẩu không đúng.' });
        }
        return sendJson(res, 200, { user });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
    return;
  }

  if (pathname === '/api/products' && req.method === 'GET') {
    const products = getProducts();
    const userId = req.headers['x-user-id'];
    if (userId) {
      const filtered = products.filter((product) => product.sellerId === userId);
      return sendJson(res, 200, { products: filtered, allProducts: products });
    }
    return sendJson(res, 200, { products, allProducts: products });
  }

  if (pathname === '/api/products' && req.method === 'POST') {
    parseBody(req)
      .then((body) => {
        const user = getUserById(body.userId || req.headers['x-user-id']);
        if (!user) {
          return sendJson(res, 401, { error: 'Bạn cần đăng nhập trước.' });
        }
        if (user.role !== 'admin' && !user.verified) {
          return sendJson(res, 403, { error: 'Bạn cần xác minh danh tính trước khi đăng sản phẩm.' });
        }
        const product = {
          id: `p-${Date.now()}`,
          sellerId: user.id,
          sellerName: user.name,
          name: body.name,
          price: Number(body.price),
          description: body.description,
          category: body.category,
          condition: body.condition,
          image: body.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
          createdAt: Date.now(),
        };
        const products = readJson(PRODUCTS_FILE);
        products.push(product);
        writeJson(PRODUCTS_FILE, products);
        return sendJson(res, 201, { product });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
    return;
  }

  if (pathname.startsWith('/api/products/') && req.method === 'GET') {
    const productId = pathname.split('/').pop();
    const products = getProducts();
    const product = products.find((entry) => entry.id === productId);
    if (!product) {
      return sendJson(res, 404, { error: 'Không tìm thấy sản phẩm.' });
    }
    return sendJson(res, 200, { product });
  }

  if (pathname.startsWith('/api/products/') && req.method === 'PUT') {
    parseBody(req)
      .then((body) => {
        const user = getUserById(body.userId || req.headers['x-user-id']);
        if (!user) {
          return sendJson(res, 401, { error: 'Bạn cần đăng nhập trước.' });
        }
        const products = readJson(PRODUCTS_FILE);
        const index = products.findIndex((entry) => entry.id === pathname.split('/').pop());
        if (index < 0) {
          return sendJson(res, 404, { error: 'Không tìm thấy sản phẩm.' });
        }
        const product = products[index];
        if (product.sellerId !== user.id && user.role !== 'admin') {
          return sendJson(res, 403, { error: 'Bạn không có quyền chỉnh sửa sản phẩm này.' });
        }
        products[index] = { ...product, ...body, id: product.id, sellerId: product.sellerId, sellerName: product.sellerName, createdAt: product.createdAt };
        writeJson(PRODUCTS_FILE, products);
        return sendJson(res, 200, { product: products[index] });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
    return;
  }

  if (pathname.startsWith('/api/products/') && req.method === 'DELETE') {
    const productId = pathname.split('/').pop();
    const userId = req.headers['x-user-id'];
    const user = getUserById(userId);
    if (!user) {
      return sendJson(res, 401, { error: 'Bạn cần đăng nhập trước.' });
    }
    const products = readJson(PRODUCTS_FILE);
    const product = products.find((entry) => entry.id === productId);
    if (!product) {
      return sendJson(res, 404, { error: 'Không tìm thấy sản phẩm.' });
    }
    if (product.sellerId !== user.id && user.role !== 'admin') {
      return sendJson(res, 403, { error: 'Bạn không có quyền xoá sản phẩm này.' });
    }
    deleteProduct(productId);
    return sendJson(res, 200, { success: true });
  }

  if (pathname === '/api/verify' && req.method === 'POST') {
    parseBody(req)
      .then((body) => {
        const user = getUserById(body.userId || req.headers['x-user-id']);
        if (!user) {
          return sendJson(res, 401, { error: 'Bạn cần đăng nhập trước.' });
        }
        user.verification = {
          step: 3,
          status: body.status || 'pending',
          fullName: body.fullName,
          idNumber: body.idNumber,
          phone: body.phone,
          address: body.address,
        };
        user.verified = body.status === 'approved';
        saveUser(user);
        return sendJson(res, 200, { user });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
    return;
  }

  if (pathname === '/api/deposits' && req.method === 'GET') {
    const userId = req.headers['x-user-id'];
    const deposits = readJson(DEPOSITS_FILE);
    if (userId) {
      const user = getUserById(userId);
      if (!user) {
        return sendJson(res, 401, { error: 'Bạn cần đăng nhập trước.' });
      }
      if (user.role === 'admin') {
        return sendJson(res, 200, { deposits });
      }
      return sendJson(res, 200, { deposits: deposits.filter((item) => item.userId === userId) });
    }
    return sendJson(res, 200, { deposits });
  }

  if (pathname === '/api/deposits' && req.method === 'POST') {
    parseBody(req)
      .then((body) => {
        const user = getUserById(body.userId || req.headers['x-user-id']);
        if (!user) {
          return sendJson(res, 401, { error: 'Bạn cần đăng nhập trước.' });
        }
        const deposits = readJson(DEPOSITS_FILE);
        const deposit = {
          id: `d-${Date.now()}`,
          userId: user.id,
          userName: user.name,
          amount: Number(body.amount),
          method: body.method || 'Bank transfer',
          status: 'pending',
          createdAt: Date.now(),
        };
        deposits.push(deposit);
        writeJson(DEPOSITS_FILE, deposits);
        return sendJson(res, 201, { deposit });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
    return;
  }

  if (pathname.startsWith('/api/deposits/') && req.method === 'POST') {
    parseBody(req)
      .then((body) => {
        const requestingUser = getUserById(body.userId || req.headers['x-user-id']);
        if (!requestingUser || requestingUser.role !== 'admin') {
          return sendJson(res, 403, { error: 'Chỉ admin mới xác nhận nạp tiền.' });
        }
        const deposits = readJson(DEPOSITS_FILE);
        const depositId = pathname.split('/').pop();
        const deposit = deposits.find((entry) => entry.id === depositId);
        if (!deposit) {
          return sendJson(res, 404, { error: 'Không tìm thấy giao dịch.' });
        }
        deposit.status = 'confirmed';
        const user = getUserById(deposit.userId);
        if (user) {
          user.balance += deposit.amount;
          saveUser(user);
        }
        writeJson(DEPOSITS_FILE, deposits);
        return sendJson(res, 200, { deposit });
      })
      .catch((err) => sendJson(res, 400, { error: err.message }));
    return;
  }

  if (pathname === '/api/admin-stats' && req.method === 'GET') {
    const users = readJson(USERS_FILE);
    const products = readJson(PRODUCTS_FILE);
    const deposits = readJson(DEPOSITS_FILE);
    return sendJson(res, 200, {
      users: users.length,
      products: products.length,
      pendingDeposits: deposits.filter((item) => item.status === 'pending').length,
      verifiedUsers: users.filter((user) => user.verified).length,
    });
  }

  if (pathname === '/api/ai-suggest' && req.method === 'GET') {
    const query = parsedUrl.query.q || '';
    const products = getProducts();
    const suggestions = buildAiSuggestions(query, products);
    return sendJson(res, 200, { suggestions });
  }

  sendJson(res, 404, { error: 'Không tìm thấy API.' });
}

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  if (pathname.startsWith('/api/')) {
    handleApi(req, res, parsedUrl);
    return;
  }

  const safePath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(ROOT, 'public', safePath);
  const publicDir = path.join(ROOT, 'public');
  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }
  serveStaticFile(res, filePath);
});

initData();
server.listen(PORT, () => {
  console.log(`Old Mark running at http://localhost:${PORT}`);
});
