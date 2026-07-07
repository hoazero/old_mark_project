const state = {
  user: null,
  products: [],
  deposits: [],
  cart: [],
  currentView: 'marketplace',
  selectedProduct: null,
};

const elements = {};

function init() {
  cacheElements();
  bindEvents();
  restoreSession();
  loadInitialData();
}

function cacheElements() {
  elements.showLoginBtn = document.getElementById('showLoginBtn');
  elements.showRegisterBtn = document.getElementById('showRegisterBtn');
  elements.logoutBtn = document.getElementById('logoutBtn');
  elements.authSection = document.getElementById('authSection');
  elements.dashboardSection = document.getElementById('dashboardSection');
  elements.searchInput = document.getElementById('searchInput');
  elements.browseBtn = document.getElementById('browseBtn');
  elements.marketplaceGrid = document.getElementById('marketplaceGrid');
  elements.myListingsGrid = document.getElementById('myListingsGrid');
  elements.depositHistory = document.getElementById('depositHistory');
  elements.walletBalance = document.getElementById('walletBalance');
  elements.verificationStatus = document.getElementById('verificationStatus');
  elements.adminNavBtn = document.getElementById('adminNavBtn');
  elements.adminDeposits = document.getElementById('adminDeposits');
  elements.aiResults = document.getElementById('aiResults');
  elements.productModal = document.getElementById('productModal');
  elements.modalBody = document.getElementById('modalBody');
  elements.closeModalBtn = document.getElementById('closeModalBtn');
  elements.createModal = document.getElementById('createModal');
  elements.openCreateBtn = document.getElementById('openCreateBtn');
  elements.closeCreateModalBtn = document.getElementById('closeCreateModalBtn');
  elements.loginForm = document.getElementById('loginForm');
  elements.registerForm = document.getElementById('registerForm');
  elements.createProductForm = document.getElementById('createProductForm');
  elements.depositForm = document.getElementById('depositForm');
  elements.verifyForm = document.getElementById('verifyForm');
  elements.aiBtn = document.getElementById('aiBtn');
  elements.aiInput = document.getElementById('aiInput');
  elements.statUsers = document.getElementById('statUsers');
  elements.statProducts = document.getElementById('statProducts');
  elements.statVerified = document.getElementById('statVerified');
  elements.adminUsers = document.getElementById('adminUsers');
  elements.adminProducts = document.getElementById('adminProducts');
  elements.adminPending = document.getElementById('adminPending');
  elements.adminUsersList = document.getElementById('adminUsersList');
  elements.cartBtn = document.getElementById('cartBtn');
  elements.userBadge = document.getElementById('userBadge');
  elements.headerAvatar = document.getElementById('headerAvatar');
  elements.headerUserName = document.getElementById('headerUserName');
  elements.profileAvatar = document.getElementById('profileAvatar');
  elements.profileName = document.getElementById('profileName');
  elements.profileEmail = document.getElementById('profileEmail');
  elements.avatarInput = document.getElementById('avatarInput');
  elements.profileForm = document.getElementById('profileForm');
  elements.changePasswordForm = document.getElementById('changePasswordForm');
  elements.cartModal = document.getElementById('cartModal');
  elements.cartItems = document.getElementById('cartItems');
  elements.cartTotal = document.getElementById('cartTotal');
  elements.cartCount = document.getElementById('cartCount');
  elements.closeCartModalBtn = document.getElementById('closeCartModalBtn');
  elements.clearCartBtn = document.getElementById('clearCartBtn');
  elements.checkoutCartBtn = document.getElementById('checkoutCartBtn');
  elements.navChips = Array.from(document.querySelectorAll('.nav-chip'));
}

function bindEvents() {
  elements.showLoginBtn.addEventListener('click', () => {
    elements.authSection.classList.remove('hidden');
    document.getElementById('dashboardSection').classList.add('hidden');
  });
  elements.showRegisterBtn.addEventListener('click', () => {
    elements.authSection.classList.remove('hidden');
    document.getElementById('dashboardSection').classList.add('hidden');
  });
  elements.browseBtn.addEventListener('click', () => {
    elements.authSection.classList.add('hidden');
    elements.dashboardSection.classList.remove('hidden');
  });
  elements.logoutBtn.addEventListener('click', logout);
  elements.loginForm.addEventListener('submit', handleLogin);
  elements.registerForm.addEventListener('submit', handleRegister);
  elements.createProductForm.addEventListener('submit', handleCreateProduct);
  elements.depositForm.addEventListener('submit', handleDeposit);
  elements.profileForm.addEventListener('submit', handleProfileAvatar);
  elements.changePasswordForm.addEventListener('submit', handleChangePassword);
  elements.verifyForm.addEventListener('submit', handleVerify);
  elements.aiBtn.addEventListener('click', handleAiSuggest);
  elements.searchInput.addEventListener('input', () => renderMarketplace());
  elements.openCreateBtn.addEventListener('click', () => elements.createModal.classList.remove('hidden'));
  elements.closeCreateModalBtn.addEventListener('click', () => elements.createModal.classList.add('hidden'));
  elements.closeModalBtn.addEventListener('click', closeModal);
  elements.cartBtn.addEventListener('click', openCart);
  elements.closeCartModalBtn.addEventListener('click', closeCart);
  elements.clearCartBtn.addEventListener('click', clearCart);
  elements.checkoutCartBtn.addEventListener('click', checkoutCart);
  elements.productModal.addEventListener('click', (event) => {
    if (event.target === elements.productModal) closeModal();
  });
  elements.createModal.addEventListener('click', (event) => {
    if (event.target === elements.createModal) elements.createModal.classList.add('hidden');
  });
  elements.cartModal.addEventListener('click', (event) => {
    if (event.target === elements.cartModal) closeCart();
  });
  elements.navChips.forEach((chip) => chip.addEventListener('click', () => switchView(chip.dataset.view)));
  elements.userBadge.addEventListener('click', () => switchView('wallet'));
  document.addEventListener('click', handleCardActions);
}

async function loadInitialData() {
  try {
    const [productRes, statsRes, depositsRes] = await Promise.all([
      fetch('/api/products'),
      fetch('/api/admin-stats'),
      fetch('/api/deposits'),
    ]);
    const productsData = await productRes.json();
    const statsData = await statsRes.json();
    const depositsData = await depositsRes.json();
    state.products = productsData.products || [];
    state.deposits = depositsData.deposits || [];
    renderStats(statsData);
    renderMarketplace();
    renderAiSuggestions('');
    renderDeposits();
    renderAdminPanel();
  } catch (error) {
    console.error(error);
  }
}

function restoreSession() {
  const savedUser = localStorage.getItem('oldmark-user');
  if (savedUser) {
    state.user = JSON.parse(savedUser);
    renderAuthenticatedState();
  }
}

function getCartStorageKey() {
  return state.user ? `oldmark-cart-${state.user.id}` : 'oldmark-cart-guest';
}

function loadCart() {
  const savedCart = localStorage.getItem(getCartStorageKey());
  state.cart = savedCart ? JSON.parse(savedCart) : [];
  renderCart();
}

function saveSession() {
  localStorage.setItem('oldmark-user', JSON.stringify(state.user));
}

function saveCart() {
  localStorage.setItem(getCartStorageKey(), JSON.stringify(state.cart));
  renderCart();
}

function logout() {
  state.user = null;
  state.cart = [];
  localStorage.removeItem('oldmark-user');
  renderAuthenticatedState();
}

async function handleLogin(event) {
  event.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Đăng nhập thất bại');
    return;
  }
  state.user = data.user;
  saveSession();
  renderAuthenticatedState();
  elements.loginForm.reset();
}

async function handleRegister(event) {
  event.preventDefault();
  const name = document.getElementById('registerName').value;
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;
  const avatar = document.getElementById('registerAvatar').value;
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password, avatar }),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Đăng ký thất bại');
    return;
  }
  state.user = data.user;
  saveSession();
  renderAuthenticatedState();
  elements.registerForm.reset();
}

function buildInitialAvatar(name = 'U') {
  const initial = (name || 'U').trim().charAt(0).toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96">
    <rect width="100%" height="100%" rx="48" fill="#e11d48" />
    <text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" font-size="46" font-family="Inter, Arial, sans-serif" fill="white">${initial}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function applyUserAvatar(user) {
  const avatarSrc = user?.avatar ? user.avatar : buildInitialAvatar(user?.name || 'U');
  if (elements.headerAvatar) elements.headerAvatar.src = avatarSrc;
  if (elements.profileAvatar) elements.profileAvatar.src = avatarSrc;
}

function renderAuthenticatedState() {
  const isLoggedIn = Boolean(state.user);
  elements.authSection.classList.toggle('hidden', isLoggedIn);
  elements.dashboardSection.classList.toggle('hidden', !isLoggedIn);
  elements.showLoginBtn.classList.toggle('hidden', isLoggedIn);
  elements.logoutBtn.classList.toggle('hidden', !isLoggedIn);
  elements.userBadge.classList.toggle('hidden', !isLoggedIn);
  elements.adminNavBtn.classList.toggle('hidden', !(state.user && state.user.role === 'admin'));
  if (isLoggedIn) {
    elements.headerUserName.textContent = state.user.name;
    applyUserAvatar(state.user);
    elements.profileName.textContent = state.user.name;
    elements.profileEmail.textContent = state.user.email;
    elements.avatarInput.value = state.user.avatar || '';
    loadCart();
    renderMarketplace();
    renderMyListings();
    renderWallet();
    renderVerification();
    renderAdminPanel();
  } else {
    state.cart = [];
    renderCart();
  }
}

function switchView(view) {
  state.currentView = view;
  elements.navChips.forEach((chip) => chip.classList.toggle('active', chip.dataset.view === view));
  document.getElementById('marketplaceView').classList.toggle('hidden', view !== 'marketplace');
  document.getElementById('myListingsView').classList.toggle('hidden', view !== 'my-listings');
  document.getElementById('walletView').classList.toggle('hidden', view !== 'wallet');
  document.getElementById('verificationView').classList.toggle('hidden', view !== 'verification');
  document.getElementById('adminView').classList.toggle('hidden', view !== 'admin');
}

function renderMarketplace() {
  if (!state.products.length) {
    elements.marketplaceGrid.innerHTML = '<p>Chưa có sản phẩm nào.</p>';
    return;
  }
  const query = (elements.searchInput.value || '').toLowerCase();
  const filtered = state.products.filter((product) => product.name.toLowerCase().includes(query));
  elements.marketplaceGrid.innerHTML = filtered.map(productCardHTML).join('');
}

function renderWallet() {
  if (!state.user) return;
  elements.walletBalance.textContent = `${Number(state.user.balance || 0).toLocaleString('vi-VN')}đ`;
  renderDeposits();
}

async function handleProfileAvatar(event) {
  event.preventDefault();
  if (!state.user) return;
  const avatar = elements.avatarInput.value.trim();
  const response = await fetch('/api/profile/avatar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-id': state.user.id },
    body: JSON.stringify({ avatar }),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Cập nhật ảnh thất bại');
    return;
  }
  state.user = data.user;
  saveSession();
  renderAuthenticatedState();
  alert('Đã cập nhật ảnh đại diện');
}

async function handleChangePassword(event) {
  event.preventDefault();
  if (!state.user) return;
  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  if (newPassword !== confirmPassword) {
    alert('Mật khẩu mới không khớp');
    return;
  }
  const response = await fetch('/api/profile/password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-id': state.user.id },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Đổi mật khẩu thất bại');
    return;
  }
  elements.changePasswordForm.reset();
  alert('Đổi mật khẩu thành công');
}

function renderAiSuggestions(query = '') {
  const keyword = (query || '').trim();
  if (!keyword) {
    elements.aiResults.innerHTML = '<p>Nhập từ khóa để AI gợi ý sản phẩm phù hợp.</p>';
    return;
  }
  fetch(`/api/ai-suggest?q=${encodeURIComponent(keyword)}`)
    .then((response) => response.json())
    .then((payload) => {
      elements.aiResults.innerHTML = payload.suggestions.length
        ? payload.suggestions.map((product) => `
            <article class="product-card">
              <img src="${product.image}" alt="${product.name}" />
              <h4>${product.name}</h4>
              <div class="price">${Number(product.price).toLocaleString('vi-VN')}đ</div>
              <button class="primary-btn" data-action="detail" data-id="${product.id}">Xem nhanh</button>
            </article>
          `).join('')
        : '<p>Không có gợi ý phù hợp.</p>';
    })
    .catch(() => {
      elements.aiResults.innerHTML = '<p>Không thể tải gợi ý lúc này.</p>';
    });
}

function renderMyListings() {
  if (!state.user) return;
  const myProducts = state.products.filter((product) => product.sellerId === state.user.id);
  elements.myListingsGrid.innerHTML = myProducts.length
    ? myProducts.map(productCardHTML).join('')
    : '<p>Bạn chưa đăng sản phẩm nào.</p>';
}

function productCardHTML(product) {
  const isOwner = state.user && product.sellerId === state.user.id;
  const isAdmin = state.user && state.user.role === 'admin';
  const withdrawn = product.status === 'withdrawn';
  return `
    <article class="product-card">
      <img src="${product.image}" alt="${product.name}" />
      <h4>${product.name}</h4>
      <p>${product.description.slice(0, 70)}...</p>
      <div class="price">${Number(product.price).toLocaleString('vi-VN')}đ</div>
      <div class="product-actions">
        <button class="primary-btn" data-action="detail" data-id="${product.id}">Xem chi tiết</button>
        <button class="secondary-btn" data-action="add-to-cart" data-id="${product.id}">Thêm vào giỏ</button>
        ${isOwner ? `<button class="secondary-btn" data-action="edit" data-id="${product.id}">Sửa</button>` : ''}
        ${(isOwner || isAdmin) ? `<button class="ghost-btn" data-action="withdraw-product" data-id="${product.id}">${withdrawn ? 'Đăng lại' : 'Thu hồi'}</button>` : ''}
        ${(isOwner || isAdmin) ? `<button class="ghost-btn" data-action="delete" data-id="${product.id}">Xoá</button>` : ''}
      </div>
    </article>
  `;
}

function renderCart() {
  elements.cartCount.textContent = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = state.cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  elements.cartTotal.textContent = `Tổng: ${total.toLocaleString('vi-VN')}đ`;
  if (!state.cart.length) {
    elements.cartItems.innerHTML = '<p>Giỏ hàng đang trống.</p>';
    return;
  }
  elements.cartItems.innerHTML = state.cart.map((item) => `
    <div class="cart-item">
      <div>
        <strong>${item.product.name}</strong>
        <div>${item.quantity} × ${Number(item.product.price).toLocaleString('vi-VN')}đ</div>
      </div>
      <div class="product-actions">
        <button class="ghost-btn" data-action="remove-from-cart" data-id="${item.product.id}">Xóa</button>
      </div>
    </div>
  `).join('');
}

function addToCart(productId) {
  const product = state.products.find((entry) => entry.id === productId);
  if (!product) return;
  const existing = state.cart.find((entry) => entry.product.id === productId);
  if (existing) {
    existing.quantity += 1;
  } else {
    state.cart.push({ product, quantity: 1 });
  }
  saveCart();
  alert(`${product.name} đã được thêm vào giỏ hàng.`);
}

function removeFromCart(productId) {
  state.cart = state.cart.filter((item) => item.product.id !== productId);
  saveCart();
}

function clearCart() {
  state.cart = [];
  saveCart();
}

function openCart() {
  renderCart();
  elements.cartModal.classList.remove('hidden');
}

function closeCart() {
  elements.cartModal.classList.add('hidden');
}

function checkoutCart() {
  if (!state.cart.length) {
    alert('Giỏ hàng đang trống.');
    return;
  }
  alert('Đặt hàng thành công! Chúng tôi sẽ liên hệ bạn sớm.');
  clearCart();
  closeCart();
}

async function handleCardActions(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  const id = button.dataset.id;
  if (!action || !id) return;
  if (action === 'detail') {
    await openProductModal(id);
  }
  if (action === 'delete') {
    await deleteProduct(id);
  }
  if (action === 'withdraw-product') {
    await toggleWithdrawal(id);
  }
  if (action === 'edit') {
    const product = state.products.find((entry) => entry.id === id);
    if (!product) return;
    const updatedName = prompt('Tên mới', product.name);
    const updatedPrice = prompt('Giá mới', product.price);
    const updatedDescription = prompt('Mô tả mới', product.description);
    if (updatedName && updatedPrice && updatedDescription) {
      await updateProduct(id, { name: updatedName, price: Number(updatedPrice), description: updatedDescription });
    }
  }
  if (action === 'add-to-cart') {
    addToCart(id);
  }
  if (action === 'remove-from-cart') {
    removeFromCart(id);
  }
}

async function openProductModal(productId) {
  const response = await fetch(`/api/products/${productId}`);
  const payload = await response.json();
  if (!response.ok) {
    alert(payload.error || 'Không thể tải sản phẩm');
    return;
  }
  state.selectedProduct = payload.product;
  elements.modalBody.innerHTML = `
    <div class="product-card">
      <img src="${payload.product.image}" alt="${payload.product.name}" />
      <h3>${payload.product.name}</h3>
      <p><strong>Danh mục:</strong> ${payload.product.category}</p>
      <p><strong>Tình trạng:</strong> ${payload.product.condition}</p>
      <p>${payload.product.description}</p>
      <div class="price">${Number(payload.product.price).toLocaleString('vi-VN')}đ</div>
      <p><strong>Người bán:</strong> ${payload.product.sellerName}</p>
      <div class="product-actions">
        <button class="primary-btn" data-action="add-to-cart" data-id="${payload.product.id}">Thêm vào giỏ</button>
      </div>
    </div>
  `;
  elements.productModal.classList.remove('hidden');
}

function closeModal() {
  elements.productModal.classList.add('hidden');
}

async function handleCreateProduct(event) {
  event.preventDefault();
  if (!state.user) {
    alert('Bạn cần đăng nhập để đăng sản phẩm.');
    return;
  }
  const payload = {
    userId: state.user.id,
    name: document.getElementById('productName').value,
    price: document.getElementById('productPrice').value,
    category: document.getElementById('productCategory').value,
    condition: document.getElementById('productCondition').value,
    description: document.getElementById('productDescription').value,
    image: document.getElementById('productImage').value,
  };
  const response = await fetch('/api/products', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': state.user.id,
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Đăng bán thất bại');
    return;
  }
  elements.createProductForm.reset();
  elements.createModal.classList.add('hidden');
  await refreshProducts();
  alert('Đăng sản phẩm thành công');
}

async function updateProduct(productId, changes) {
  const response = await fetch(`/api/products/${productId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': state.user.id,
    },
    body: JSON.stringify({ ...changes, userId: state.user.id }),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Cập nhật thất bại');
    return;
  }
  await refreshProducts();
}

async function deleteProduct(productId) {
  const response = await fetch(`/api/products/${productId}`, {
    method: 'DELETE',
    headers: { 'x-user-id': state.user.id },
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Xoá thất bại');
    return;
  }
  await refreshProducts();
}

async function toggleWithdrawal(productId) {
  const product = state.products.find((entry) => entry.id === productId);
  const endpoint = product && product.status === 'withdrawn' ? 'reactivate' : 'withdraw';
  const response = await fetch(`/api/products/${productId}/${endpoint}`, {
    method: 'POST',
    headers: { 'x-user-id': state.user.id },
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Thao tác thất bại');
    return;
  }
  await refreshProducts();
  alert(endpoint === 'withdraw' ? 'Đã thu hồi sản phẩm.' : 'Đã đăng lại sản phẩm.');
}

async function refreshProducts() {
  const response = await fetch('/api/products');
  const payload = await response.json();
  state.products = payload.products || [];
  renderMarketplace();
  renderMyListings();
  renderAdminPanel();
}

async function handleDeposit(event) {
  event.preventDefault();
  if (!state.user) {
    alert('Bạn cần đăng nhập trước');
    return;
  }
  const amount = Number(document.getElementById('depositAmount').value);
  const method = document.getElementById('depositMethod').value;
  const response = await fetch('/api/deposits', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': state.user.id,
    },
    body: JSON.stringify({ userId: state.user.id, amount, method }),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Nạp tiền thất bại');
    return;
  }
  document.getElementById('depositForm').reset();
  await loadDeposits();
  alert('Yêu cầu nạp tiền đã được gửi. Admin sẽ xác nhận trong chốc lát.');
}

async function loadDeposits() {
  const response = await fetch('/api/deposits', {
    headers: { 'x-user-id': state.user ? state.user.id : '' },
  });
  const data = await response.json();
  state.deposits = data.deposits || [];
  renderDeposits();
  renderAdminPanel();
}

function renderDeposits() {
  if (!state.user) return;
  const userDeposits = state.deposits.filter((item) => item.userId === state.user.id);
  elements.depositHistory.innerHTML = userDeposits.length
    ? userDeposits.map(renderDepositItem).join('')
    : '<p>Chưa có giao dịch nào.</p>';
  if (state.user) {
    elements.walletBalance.textContent = `${Number(state.user.balance || 0).toLocaleString('vi-VN')}đ`;
  }
}

function renderDepositItem(deposit) {
  return `<div class="history-item"><strong>${deposit.amount.toLocaleString('vi-VN')}đ</strong><div>${deposit.method} • ${deposit.status}</div></div>`;
}

async function handleVerify(event) {
  event.preventDefault();
  if (!state.user) return;
  const response = await fetch('/api/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': state.user.id,
    },
    body: JSON.stringify({
      userId: state.user.id,
      fullName: document.getElementById('verifyName').value,
      idNumber: document.getElementById('verifyId').value,
      phone: document.getElementById('verifyPhone').value,
      address: document.getElementById('verifyAddress').value,
      status: 'pending',
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Gửi xác minh thất bại');
    return;
  }
  state.user = data.user;
  saveSession();
  renderVerification();
  alert('Đã gửi thông tin xác minh. Admin sẽ xem xét trong thời gian sớm nhất.');
}

function renderVerification() {
  if (!state.user) return;
  const status = state.user.verification || {};
  let label = 'Chưa bắt đầu';
  if (status.status === 'pending') label = 'Đang chờ admin duyệt';
  if (status.status === 'approved') label = 'Đã xác minh';
  elements.verificationStatus.textContent = `Trạng thái: ${label}`;
  document.getElementById('verifyName').value = status.fullName || '';
  document.getElementById('verifyId').value = status.idNumber || '';
  document.getElementById('verifyPhone').value = status.phone || '';
  document.getElementById('verifyAddress').value = status.address || '';
}

async function renderAdminPanel() {
  if (!state.user || state.user.role !== 'admin') return;
  const statsResponse = await fetch('/api/admin-stats');
  const statsData = await statsResponse.json();
  elements.adminUsers.textContent = statsData.users;
  elements.adminProducts.textContent = statsData.products;
  elements.adminPending.textContent = statsData.pendingDeposits;
  const usersResponse = await fetch('/api/users', { headers: { 'x-user-id': state.user.id } });
  const usersData = await usersResponse.json();
  elements.adminUsersList.innerHTML = (usersData.users || [])
    .filter((user) => user.id !== state.user.id)
    .map((user) => `
      <div class="history-item">
        <strong>${user.name}</strong>
        <div>${user.email} • ${user.role}</div>
        <button class="ghost-btn" data-action="delete-user" data-id="${user.id}">Xóa tài khoản</button>
      </div>
    `).join('');
  const depositsResponse = await fetch('/api/deposits', { headers: { 'x-user-id': state.user.id } });
  const depositsData = await depositsResponse.json();
  const pendingDeposits = (depositsData.deposits || []).filter((item) => item.status === 'pending');
  elements.adminDeposits.innerHTML = pendingDeposits.length
    ? pendingDeposits.map((deposit) => `
        <div class="history-item">
          <strong>${deposit.userName} • ${deposit.amount.toLocaleString('vi-VN')}đ</strong>
          <div>${deposit.method}</div>
          <button class="primary-btn" data-action="confirm-deposit" data-id="${deposit.id}">Xác nhận</button>
        </div>
      `).join('')
    : '<p>Không có yêu cầu nạp tiền nào.</p>';
}

function handleAiSuggest() {
  renderAiSuggestions(elements.aiInput.value);
}

async function confirmDeposit(depositId) {
  const response = await fetch(`/api/deposits/${depositId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-id': state.user.id },
    body: JSON.stringify({ userId: state.user.id }),
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Xác nhận thất bại');
    return;
  }
  await loadDeposits();
  alert('Đã xác nhận nạp tiền');
}

async function deleteUser(userId) {
  const response = await fetch(`/api/users/${userId}`, {
    method: 'DELETE',
    headers: { 'x-user-id': state.user.id },
  });
  const data = await response.json();
  if (!response.ok) {
    alert(data.error || 'Xoá tài khoản thất bại');
    return;
  }
  await renderAdminPanel();
  alert('Đã xóa tài khoản người dùng');
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'confirm-deposit') {
    await confirmDeposit(button.dataset.id);
  }
  if (action === 'delete-user') {
    await deleteUser(button.dataset.id);
  }
});

function renderStats(stats) {
  elements.statUsers.textContent = stats.users || 0;
  elements.statProducts.textContent = stats.products || 0;
  elements.statVerified.textContent = stats.verifiedUsers || 0;
}

init();
