import json
import os
import re
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Dict, List

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / 'data'
USERS_FILE = DATA_DIR / 'users.json'
PRODUCTS_FILE = DATA_DIR / 'products.json'
DEPOSITS_FILE = DATA_DIR / 'deposits.json'
PUBLIC_DIR = ROOT / 'public'
PORT = int(os.environ.get('PORT', '3000'))


def ensure_data_file(path: Path, default: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        path.write_text(json.dumps(default, ensure_ascii=False, indent=2), encoding='utf-8')


def load_json(path: Path, default: Any = None) -> Any:
    if not path.exists():
        return default if default is not None else []
    try:
        return json.loads(path.read_text(encoding='utf-8'))
    except Exception:
        return default if default is not None else []


def save_json(path: Path, data: Any) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')


def init_data() -> None:
    ensure_data_file(USERS_FILE, [])
    ensure_data_file(PRODUCTS_FILE, [])
    ensure_data_file(DEPOSITS_FILE, [])

    users = load_json(USERS_FILE, [])
    if not any(user.get('email') == 'admin@oldmark.com' for user in users):
        users.insert(0, {
            'id': 'admin-1',
            'name': 'Admin Old Mark',
            'email': 'admin@oldmark.com',
            'password': 'admin123',
            'role': 'admin',
            'balance': 10000,
            'verified': True,
            'verification': {'step': 3, 'status': 'approved'},
        })
        save_json(USERS_FILE, users)

    products = load_json(PRODUCTS_FILE, [])
    if not products:
        sample_products = [
            {'id': 'sample-1', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Tai nghe Sony MDR-7506', 'price': 1800000, 'description': 'Tai nghe studio đã qua sử dụng, âm thanh rõ nét, điều kiện tốt.', 'category': 'Âm thanh', 'condition': 'Đẹp', 'image': 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000)},
            {'id': 'sample-2', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Máy ảnh Canon EOS 600D', 'price': 6500000, 'description': 'Máy ảnh nhập khẩu, khung máy đẹp, pin khỏe, sạc đầy.', 'category': 'Máy ảnh', 'condition': 'Tốt', 'image': 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000) + 1},
            {'id': 'sample-3', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Áo khoác da thật', 'price': 950000, 'description': 'Áo khoác thời trang, còn mới, thích hợp đi chơi và đi làm.', 'category': 'Thời trang', 'condition': 'Mới', 'image': 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000) + 2},
            {'id': 'sample-4', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Laptop Dell Inspiron 15', 'price': 9800000, 'description': 'Laptop dùng ổn định cho học tập và văn phòng.', 'category': 'Laptop', 'condition': 'Rất tốt', 'image': 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000) + 3},
            {'id': 'sample-5', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Bàn phím cơ Keychron K2', 'price': 1450000, 'description': 'Bàn phím cơ nhẹ, phù hợp lập trình và chơi game.', 'category': 'Phụ kiện', 'condition': 'Tốt', 'image': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000) + 4},
            {'id': 'sample-6', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Điện thoại iPhone 11', 'price': 8200000, 'description': 'Điện thoại còn pin tốt, màn hình đẹp, đã vệ sinh.', 'category': 'Điện thoại', 'condition': 'Tốt', 'image': 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000) + 5},
            {'id': 'sample-7', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Loa Bluetooth JBL Go 3', 'price': 700000, 'description': 'Loa nhỏ gọn, âm bass tốt, pin bền.', 'category': 'Âm thanh', 'condition': 'Tốt', 'image': 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000) + 6},
            {'id': 'sample-8', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Túi xách nữ Gucci', 'price': 2100000, 'description': 'Túi xách đẹp, chất liệu tốt, có thể sử dụng lâu dài.', 'category': 'Thời trang', 'condition': 'Đẹp', 'image': 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000) + 7},
            {'id': 'sample-9', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Xe đạp thể thao', 'price': 1500000, 'description': 'Xe đạp sử dụng ít, khung chắc, bánh mịn.', 'category': 'Xe cộ', 'condition': 'Rất tốt', 'image': 'https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000) + 8},
            {'id': 'sample-10', 'sellerId': 'admin-1', 'sellerName': 'Admin Old Mark', 'name': 'Màn hình máy tính 24 inch', 'price': 2800000, 'description': 'Màn hình sắc nét, hỗ trợ HDMI, phù hợp làm việc và giải trí.', 'category': 'Phụ kiện', 'condition': 'Tốt', 'image': 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=80', 'createdAt': int(__import__('time').time() * 1000) + 9},
        ]
        save_json(PRODUCTS_FILE, sample_products)


def get_users() -> List[Dict[str, Any]]:
    return load_json(USERS_FILE, [])


def save_users(users: List[Dict[str, Any]]) -> None:
    save_json(USERS_FILE, users)


def get_products(include_inactive: bool = True) -> List[Dict[str, Any]]:
    products = load_json(PRODUCTS_FILE, [])
    products = [product for product in products if include_inactive or product.get('status', 'active') != 'withdrawn']
    return sorted(products, key=lambda p: p.get('createdAt', 0), reverse=True)


def save_products(products: List[Dict[str, Any]]) -> None:
    save_json(PRODUCTS_FILE, products)


def get_user_by_email(email: str):
    users = get_users()
    for user in users:
        if user.get('email', '').lower() == email.lower():
            return user
    return None


def get_user_by_id(user_id: str):
    users = get_users()
    for user in users:
        if user.get('id') == user_id:
            return user
    return None


def save_user(user: Dict[str, Any]) -> None:
    users = get_users()
    for index, item in enumerate(users):
        if item.get('id') == user.get('id'):
            users[index] = user
            save_users(users)
            return
    users.append(user)
    save_users(users)


def build_ai_suggestions(query: str, products: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    terms = [term for term in re.split(r'\s+', query.lower()) if term]
    scored = []
    for product in products:
        haystack = f"{product.get('name','')} {product.get('description','')} {product.get('category','')} {product.get('condition','')}".lower()
        score = sum(3 for term in terms if term in haystack)
        if score > 0:
            scored.append((score, product))
    scored.sort(key=lambda item: item[0], reverse=True)
    return [product for _, product in scored[:5]]


def guess_content_type(path: Path) -> str:
    suffix = path.suffix.lower()
    mapping = {
        '.html': 'text/html; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.js': 'application/javascript; charset=utf-8',
        '.json': 'application/json; charset=utf-8',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.svg': 'image/svg+xml',
    }
    return mapping.get(suffix, 'application/octet-stream')


class OldMarkHandler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path.startswith('/api/'):
            self.handle_api('GET', path, parsed.query)
            return

        if path == '/':
            target = PUBLIC_DIR / 'index.html'
        else:
            target = PUBLIC_DIR / path.lstrip('/')

        if not target.exists() or not str(target).startswith(str(PUBLIC_DIR)):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', guess_content_type(target))
        self.end_headers()
        self.wfile.write(target.read_bytes())

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if path.startswith('/api/'):
            self.handle_api('POST', path, parsed.query)
            return
        self.send_json(404, {'error': 'Not found'})

    def do_PUT(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if path.startswith('/api/'):
            self.handle_api('PUT', path, parsed.query)
            return
        self.send_json(404, {'error': 'Not found'})

    def do_DELETE(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if path.startswith('/api/'):
            self.handle_api('DELETE', path, parsed.query)
            return
        self.send_json(404, {'error': 'Not found'})

    def handle_api(self, method: str, path: str, query: str) -> None:
        body = self.read_body()
        if path == '/api/auth/register' and method == 'POST':
            data = body or {}
            name = data.get('name', '').strip()
            email = data.get('email', '').strip()
            password = data.get('password', '').strip()
            if not name or not email or not password:
                return self.send_json(400, {'error': 'Vui lòng nhập đầy đủ thông tin.'})
            if get_user_by_email(email):
                return self.send_json(400, {'error': 'Email đã tồn tại.'})
            user = {
                'id': f"u-{int(__import__('time').time() * 1000)}",
                'name': name,
                'email': email,
                'password': password,
                'avatar': data.get('avatar', '').strip() or None,
                'role': 'user',
                'balance': 0,
                'verified': False,
                'verification': {'step': 0, 'status': 'not-started'},
            }
            users = get_users()
            users.append(user)
            save_users(users)
            return self.send_json(201, {'user': user})

        if path == '/api/auth/login' and method == 'POST':
            data = body or {}
            user = get_user_by_email(data.get('email', ''))
            if not user or user.get('password') != data.get('password'):
                return self.send_json(401, {'error': 'Email hoặc mật khẩu không đúng.'})
            return self.send_json(200, {'user': user})

        if path == '/api/products' and method == 'GET':
            products = get_products()
            user_id = self.headers.get('x-user-id')
            if user_id:
                my_products = [p for p in products if p.get('sellerId') == user_id]
                return self.send_json(200, {'products': my_products, 'allProducts': products})
            return self.send_json(200, {'products': products, 'allProducts': products})

        if path == '/api/products' and method == 'POST':
            data = body or {}
            user = get_user_by_id(data.get('userId') or self.headers.get('x-user-id'))
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            if user.get('role') != 'admin' and not user.get('verified'):
                return self.send_json(403, {'error': 'Bạn cần xác minh danh tính trước khi đăng sản phẩm.'})
            product = {
                'id': f"p-{int(__import__('time').time() * 1000)}",
                'sellerId': user.get('id'),
                'sellerName': user.get('name'),
                'name': data.get('name',''),
                'price': float(data.get('price', 0)),
                'description': data.get('description',''),
                'category': data.get('category',''),
                'condition': data.get('condition',''),
                'image': data.get('image') or 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
                'createdAt': int(__import__('time').time() * 1000),
                'status': 'active',
            }
            products = get_products()
            products.append(product)
            save_products(products)
            return self.send_json(201, {'product': product})

        if path.startswith('/api/products/') and method == 'GET':
            product_id = path.split('/')[-1]
            product = next((item for item in get_products() if item.get('id') == product_id), None)
            if not product:
                return self.send_json(404, {'error': 'Không tìm thấy sản phẩm.'})
            return self.send_json(200, {'product': product})

        if path.startswith('/api/products/') and method == 'PUT':
            data = body or {}
            user = get_user_by_id(data.get('userId') or self.headers.get('x-user-id'))
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            product_id = path.split('/')[-1]
            products = load_json(PRODUCTS_FILE, [])
            product = next((item for item in products if item.get('id') == product_id), None)
            if not product:
                return self.send_json(404, {'error': 'Không tìm thấy sản phẩm.'})
            if product.get('sellerId') != user.get('id') and user.get('role') != 'admin':
                return self.send_json(403, {'error': 'Bạn không có quyền chỉnh sửa sản phẩm này.'})
            updated = dict(product)
            updated.update({k: v for k, v in data.items() if k != 'userId'})
            updated['id'] = product_id
            index = products.index(product)
            products[index] = updated
            save_products(products)
            return self.send_json(200, {'product': updated})

        if path.startswith('/api/products/') and method == 'DELETE':
            product_id = path.split('/')[-1]
            user = get_user_by_id(self.headers.get('x-user-id'))
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            products = load_json(PRODUCTS_FILE, [])
            product = next((item for item in products if item.get('id') == product_id), None)
            if not product:
                return self.send_json(404, {'error': 'Không tìm thấy sản phẩm.'})
            if product.get('sellerId') != user.get('id') and user.get('role') != 'admin':
                return self.send_json(403, {'error': 'Bạn không có quyền xoá sản phẩm này.'})
            products = [item for item in products if item.get('id') != product_id]
            save_products(products)
            return self.send_json(200, {'success': True})

        if path.startswith('/api/products/') and path.endswith('/withdraw') and method == 'POST':
            product_id = path.split('/')[-2]
            user = get_user_by_id(self.headers.get('x-user-id'))
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            products = load_json(PRODUCTS_FILE, [])
            product = next((item for item in products if item.get('id') == product_id), None)
            if not product:
                return self.send_json(404, {'error': 'Không tìm thấy sản phẩm.'})
            if product.get('sellerId') != user.get('id') and user.get('role') != 'admin':
                return self.send_json(403, {'error': 'Bạn không có quyền thu hồi sản phẩm này.'})
            product['status'] = 'withdrawn'
            save_products(products)
            return self.send_json(200, {'product': product})

        if path.startswith('/api/products/') and path.endswith('/reactivate') and method == 'POST':
            product_id = path.split('/')[-2]
            user = get_user_by_id(self.headers.get('x-user-id'))
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            products = load_json(PRODUCTS_FILE, [])
            product = next((item for item in products if item.get('id') == product_id), None)
            if not product:
                return self.send_json(404, {'error': 'Không tìm thấy sản phẩm.'})
            if product.get('sellerId') != user.get('id') and user.get('role') != 'admin':
                return self.send_json(403, {'error': 'Bạn không có quyền đăng lại sản phẩm này.'})
            product['status'] = 'active'
            save_products(products)
            return self.send_json(200, {'product': product})

        if path == '/api/verify' and method == 'POST':
            data = body or {}
            user = get_user_by_id(data.get('userId') or self.headers.get('x-user-id'))
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            user['verification'] = {
                'step': 3,
                'status': data.get('status', 'pending'),
                'fullName': data.get('fullName'),
                'idNumber': data.get('idNumber'),
                'phone': data.get('phone'),
                'address': data.get('address'),
            }
            user['verified'] = data.get('status') == 'approved'
            save_user(user)
            return self.send_json(200, {'user': user})

        if path == '/api/profile/avatar' and method == 'POST':
            data = body or {}
            user = get_user_by_id(self.headers.get('x-user-id'))
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            user['avatar'] = data.get('avatar', '').strip() or None
            save_user(user)
            return self.send_json(200, {'user': user})

        if path == '/api/profile/password' and method == 'POST':
            data = body or {}
            user = get_user_by_id(self.headers.get('x-user-id'))
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            if user.get('password') != data.get('currentPassword', ''):
                return self.send_json(400, {'error': 'Mật khẩu hiện tại không đúng.'})
            new_password = str(data.get('newPassword', '')).strip()
            if not new_password:
                return self.send_json(400, {'error': 'Mật khẩu mới không được để trống.'})
            user['password'] = new_password
            save_user(user)
            return self.send_json(200, {'success': True})

        if path == '/api/deposits' and method == 'GET':
            deposits = load_json(DEPOSITS_FILE, [])
            user_id = self.headers.get('x-user-id')
            if not user_id:
                return self.send_json(200, {'deposits': deposits})
            user = get_user_by_id(user_id)
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            if user.get('role') == 'admin':
                return self.send_json(200, {'deposits': deposits})
            return self.send_json(200, {'deposits': [d for d in deposits if d.get('userId') == user_id]})

        if path == '/api/deposits' and method == 'POST':
            data = body or {}
            user = get_user_by_id(data.get('userId') or self.headers.get('x-user-id'))
            if not user:
                return self.send_json(401, {'error': 'Bạn cần đăng nhập trước.'})
            deposits = load_json(DEPOSITS_FILE, [])
            deposit = {
                'id': f"d-{int(__import__('time').time() * 1000)}",
                'userId': user.get('id'),
                'userName': user.get('name'),
                'amount': float(data.get('amount', 0)),
                'method': data.get('method', 'Bank transfer'),
                'status': 'pending',
                'createdAt': int(__import__('time').time() * 1000),
            }
            deposits.append(deposit)
            save_json(DEPOSITS_FILE, deposits)
            return self.send_json(201, {'deposit': deposit})

        if path.startswith('/api/deposits/') and method == 'POST':
            data = body or {}
            user = get_user_by_id(data.get('userId') or self.headers.get('x-user-id'))
            if not user or user.get('role') != 'admin':
                return self.send_json(403, {'error': 'Chỉ admin mới xác nhận nạp tiền.'})
            deposit_id = path.split('/')[-1]
            deposits = load_json(DEPOSITS_FILE, [])
            deposit = next((item for item in deposits if item.get('id') == deposit_id), None)
            if not deposit:
                return self.send_json(404, {'error': 'Không tìm thấy giao dịch.'})
            deposit['status'] = 'confirmed'
            user_target = get_user_by_id(deposit.get('userId'))
            if user_target:
                user_target['balance'] = float(user_target.get('balance', 0)) + float(deposit.get('amount', 0))
                save_user(user_target)
            save_json(DEPOSITS_FILE, deposits)
            return self.send_json(200, {'deposit': deposit})

        if path == '/api/users' and method == 'GET':
            users = get_users()
            return self.send_json(200, {'users': users})

        if path.startswith('/api/users/') and method == 'DELETE':
            user_id = path.split('/')[-1]
            requester = get_user_by_id(self.headers.get('x-user-id'))
            if not requester or requester.get('role') != 'admin':
                return self.send_json(403, {'error': 'Chỉ admin mới có thể xoá tài khoản.'})
            users = get_users()
            remaining = [user for user in users if user.get('id') != user_id]
            if len(remaining) == len(users):
                return self.send_json(404, {'error': 'Không tìm thấy tài khoản.'})
            save_users(remaining)
            return self.send_json(200, {'success': True})

        if path == '/api/admin-stats' and method == 'GET':
            users = get_users()
            products = get_products(include_inactive=True)
            deposits = load_json(DEPOSITS_FILE, [])
            return self.send_json(200, {
                'users': len(users),
                'products': len(products),
                'pendingDeposits': sum(1 for item in deposits if item.get('status') == 'pending'),
                'verifiedUsers': sum(1 for user in users if user.get('verified')),
            })

        if path == '/api/ai-suggest' and method == 'GET':
            query = urllib.parse.parse_qs(query).get('q', [''])[0]
            products = get_products()
            suggestions = build_ai_suggestions(query, products)
            return self.send_json(200, {'suggestions': suggestions})

        self.send_json(404, {'error': 'Không tìm thấy API.'})

    def read_body(self) -> Dict[str, Any]:
        content_length = int(self.headers.get('Content-Length', '0'))
        if content_length <= 0:
            return {}
        data = self.rfile.read(content_length).decode('utf-8')
        try:
            return json.loads(data)
        except Exception:
            return {}

    def send_json(self, status: int, payload: Dict[str, Any]) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format: str, *args: Any) -> None:
        return


init_data()

if __name__ == '__main__':
    server = ThreadingHTTPServer(('0.0.0.0', PORT), OldMarkHandler)
    print(f'Old Mark running at http://localhost:{PORT}')
    server.serve_forever()
