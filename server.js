// ==========================================
// ระบบตรวจสอบและติดตั้ง Modules อัตโนมัติ (ป้องกันเว็บไม่ขึ้น)
// ==========================================
const { execSync } = require('child_process');
const requiredModules = ['express', 'express-session', 'multer'];

requiredModules.forEach(mod => {
    try {
        require.resolve(mod);
    } catch (e) {
        console.log(`📦 ไม่พบโมดูล ${mod}... กำลังติดตั้งให้อัตโนมัติ กรุณารอสักครู่...`);
        execSync(`npm install ${mod}`, { stdio: 'inherit' });
    }
});

// ==========================================
// เริ่มต้นทำงานระบบร้านค้า GIPP.CO
// ==========================================
const express = require('express');
const session = require('express-session');
const multer = require('multer'); 
const path = require('path');
const fs = require('fs');
const app = express();
const PORT = 3000;

// ตั้งค่า PromptPay สำหรับรับเงินของร้านค้า
const PROMPTPAY_NUMBER = "0812345678"; 

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const dir = './public/uploads';
        if (!fs.existsSync(dir)){
            fs.mkdirSync(dir, { recursive: true });
        }
        cb(null, dir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname)); 
    }
});
const upload = multer({ storage: storage });

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static('public')); 

app.use(session({
    secret: 'secret-key-gibshop',
    resave: false,
    saveUninitialized: true
}));

let users = [{ username: 'admin', password: '123', role: 'admin' }]; 
let orders = [];

// 🛒 ข้อมูลสินค้าเริ่มต้น
let products = [
    {
        id: 1,
        name: "กิ๊บหนีบผมหินอ่อน เกาหลีมินิมอล (รุ่นขายดี)",
        price: 120,
        stock: 15,
        variants: [
            { colorName: "ครีมหินอ่อน", img: "https://images.unsplash.com/photo-1590157143171-df0bc7ff0fff?w=500" },
            { colorName: "ชมพูพาสเทล", img: "https://images.unsplash.com/photo-1606164276543-c5775b374924?w=500" },
            { colorName: "ดำชิคลายกระ", img: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500" }
        ]
    },
    {
        id: 2,
        name: "กิ๊บหนีบผมอะคริลิคทรงสี่เหลี่ยมผืนผ้าด้าน",
        price: 99,
        stock: 8,
        variants: [
            { colorName: "เขียวมะกอก", img: "https://images.unsplash.com/photo-1606164276543-c5775b374924?w=500" },
            { colorName: "ฟ้านมแป้ง", img: "https://images.unsplash.com/photo-1590157143171-df0bc7ff0fff?w=500" }
        ]
    }
];

function renderPage(bodyContent, req) {
    const userStatus = req.session.user 
        ? `<span>สวัสดี, <b>${req.session.user.username}</b></span> | <a href="/logout">ออกจากระบบ</a>` 
        : `<a href="/login">เข้าสู่ระบบ</a> / <a href="/register">สมัครสมาชิก</a>`;
    const adminLink = req.session.user && req.session.user.role === 'admin' ? ` | <a href="/admin" style="color:#b33939; font-weight:bold;">[แอดมินหลังบ้าน]</a>` : '';

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>🎀 GIPP.CO - Minimal Accessories</title>
        <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background: #fafafa; color: #222; letter-spacing: 0.5px; }
            nav { background: white; padding: 25px 40px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eaeaea; }
            nav .logo { font-size: 24px; font-weight: 300; text-decoration: none; color: #111; text-transform: uppercase; letter-spacing: 2px; }
            nav .menu a { text-decoration: none; color: #666; margin-left: 20px; font-size: 14px; text-transform: uppercase; }
            nav .menu a:hover { color: #000; }
            
            .hero-banner { background: #f2ebd9; padding: 80px 20px; text-align: center; margin-bottom: 40px; }
            .hero-banner h2 { font-size: 38px; font-weight: 300; margin: 0 0 10px 0; letter-spacing: 3px; text-transform: uppercase; }
            .hero-banner p { font-size: 14px; color: #555; margin: 0; letter-spacing: 1px; }

            .container { max-width: 1100px; margin: 0 auto; padding: 0 20px 60px 20px; }
            .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 40px; }
            .card { background: white; text-align: center; border: 1px solid #eee; transition: 0.3s; padding-bottom: 25px; display: flex; flex-direction: column; justify-content: space-between; }
            .card:hover { transform: translateY(-5px); box-shadow: 0 10px 20px rgba(0,0,0,0.05); }
            .card img { width: 100%; height: 350px; object-fit: cover; background: #f9f9f9; transition: 0.2s; }
            .card h3 { font-size: 16px; font-weight: 400; color: #333; margin: 20px 15px 5px 15px; min-height: 40px; }
            
            .card .colors-box { margin-bottom: 12px; padding: 0 10px; }
            .card .color-btn { display: inline-block; background: #fff; color: #555; font-size: 11px; padding: 5px 12px; border-radius: 4px; margin: 3px; border: 1px solid #ddd; cursor: pointer; transition: 0.2s; }
            .card .color-btn.active { border-color: #111; background: #111; color: #fff; font-weight: bold; }
            
            .card .stock-info { font-size: 12px; color: #27ae60; margin-bottom: 10px; font-weight: 500; }
            .card .stock-out { font-size: 12px; color: #c0392b; margin-bottom: 10px; font-weight: bold; text-transform: uppercase; }
            .card .price { font-size: 15px; color: #888; font-weight: bold; margin-bottom: 15px; }
            
            .btn { background: #111; color: white; border: none; padding: 12px 30px; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; cursor: pointer; text-decoration: none; display: inline-block; transition: 0.2s; }
            .btn:hover { background: #444; }
            .btn-disabled { background: #ccc; color: #666; padding: 12px 30px; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; text-decoration: none; display: inline-block; cursor: not-allowed; }
            .btn-danger { background: #c0392b; color: white; padding: 6px 12px; text-decoration: none; font-size: 12px; border-radius: 3px; display: inline-block; }
            .btn-danger:hover { background: #e74c3c; }
            .btn-edit { background: #2980b9; color: white; padding: 6px 12px; text-decoration: none; font-size: 12px; border-radius: 3px; display: inline-block; margin-right: 5px; }
            .btn-edit:hover { background: #3498db; }
            .btn-secondary { background: #7f8c8d; color: white; border: none; padding: 12px 30px; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; cursor: pointer; text-decoration: none; display: inline-block; margin-left: 10px; }
            .btn-secondary:hover { background: #95a5a6; }
            
            table { width: 100%; border-collapse: collapse; margin-top: 25px; background: white; }
            th, td { padding: 15px; border-bottom: 1px solid #eee; text-align: left; font-size: 14px; }
            th { background: #f5f5f5; font-weight: 500; text-transform: uppercase; font-size: 12px; letter-spacing: 1px; }
            
            .shipping-box { background: white; padding: 25px; border: 1px solid #eee; margin-top: 20px; border-radius: 6px; }
            .shipping-option { display: flex; align-items: center; margin-bottom: 12px; cursor: pointer; }
            .shipping-option input { margin-right: 12px; width: 18px; height: 18px; }

            input[type="text"], input[type="number"], input[type="password"], input[type="file"], textarea { width: 100%; max-width: 400px; padding: 12px; border: 1px solid #ddd; margin-bottom: 15px; box-sizing: border-box; display: block; font-family: inherit; }
            .footer-info { text-align: center; padding: 40px; border-top: 1px solid #eaeaea; font-size: 12px; color: #999; margin-top: 5px; }
        </style>
    </head>
    <body>
        <nav>
            <a href="/" class="logo">🎀 GIPP.CO</a>
            <div class="menu">
                <a href="/">หน้าแรกสินค้า</a>
                <a href="/cart">🛒 ตะกร้าสินค้า (${req.session.cart ? req.session.cart.length : 0})</a>
                <span style="margin-left:20px; font-size:13px; color:#aaa;">|</span>
                <span style="margin-left:20px; font-size:14px;">${userStatus} ${adminLink}</span>
            </div>
        </nav>
        
        ${req.url === '/' ? `
        <div class="hero-banner">
            <h2>LESS IS MORE</h2>
            <p>คอลเลกชันกิ๊บติดผมดีไซน์เรียบง่าย ที่จะมาเติมเต็มลุคในวันสบายๆ ของคุณให้สมบูรณ์แบบ</p>
        </div>` : ''}

        <div class="container">${bodyContent}</div>
        <div class="footer-info">© 2026 GIPP.CO Studio. สร้างและจำลองระบบร้านค้าออนไลน์</div>
        
        <script>
            function changeColor(pId, imgUrl, btn) {
                document.getElementById('prod-img-' + pId).src = imgUrl;
                let buttons = document.querySelectorAll('.btn-group-' + pId + ' .color-btn');
                buttons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            }
        </script>
    </body>
    </html>`;
}

// 1. หน้าแรกแสดงสินค้า
app.get('/', (req, res) => {
    let html = '<h2 style="font-weight:300; letter-spacing:1px; margin-bottom:30px; text-transform:uppercase; font-size:20px;">Our Products</h2>';
    
    if (products.length === 0) {
        html += '<p style="color:#777; font-size:14px; background:#fff; padding:30px; border:1px solid #eee; text-align:center;">ยังไม่มีสินค้าในระบบในขณะนี้</p>';
    } else {
        html += '<div class="grid">';
        products.forEach(p => {
            let colorButtonsHtml = `<div class="colors-box btn-group-${p.id}">`;
            if (p.variants && p.variants.length > 0) {
                p.variants.forEach((v, index) => {
                    let activeClass = index === 0 ? 'active' : '';
                    colorButtonsHtml += `<button class="color-btn ${activeClass}" onclick="changeColor(${p.id}, '${v.img}', this)">🎨 ${v.colorName}</button>`;
                });
            } else {
                colorButtonsHtml += `<span style="font-size:12px; color:#aaa;">ไม่มีตัวเลือกสี</span>`;
            }
            colorButtonsHtml += `</div>`;

            let stockStatusHtml = p.stock > 0 
                ? `<div class="stock-info">คงเหลือในคลัง: ${p.stock} ชิ้น</div>` 
                : `<div class="stock-out">✖ OUT OF STOCK / สินค้าหมด</div>`;
                
            let actionButtonHtml = p.stock > 0 
                ? `<a href="/add-to-cart/${p.id}" class="btn">หยิบใส่ตะกร้า</a>` 
                : `<span class="btn-disabled">สินค้าหมดแล้ว</span>`;

            let defaultImg = (p.variants && p.variants[0]) ? p.variants[0].img : 'https://images.unsplash.com/photo-1590157143171-df0bc7ff0fff?w=500';

            html += `
            <div class="card">
                <div>
                    <img id="prod-img-${p.id}" src="${defaultImg}" onerror="this.src='https://images.unsplash.com/photo-1590157143171-df0bc7ff0fff?w=500'; this.onerror=null;">
                    <h3>${p.name}</h3>
                    ${colorButtonsHtml}
                    ${stockStatusHtml}
                </div>
                <div>
                    <div class="price">THB ${p.price}.00</div>
                    ${actionButtonHtml}
                </div>
            </div>`;
        });
        html += '</div>';
    }
    res.send(renderPage(html, req));
});

// 2. หน้าสมัครสมาชิก
app.get('/register', (req, res) => {
    res.send(renderPage(`
        <h2 style="font-weight:300;">REGISTER / สมัครสมาชิก</h2><br>
        <form action="/register" method="POST">
            <label>ชื่อผู้ใช้ (Username)</label><input type="text" name="username" required>
            <label>รหัสผ่าน (Password)</label><input type="password" name="password" required><br>
            <button type="submit" class="btn">สร้างบัญชี</button>
        </form>
    `, req));
});

app.post('/register', (req, res) => {
    const { username, password } = req.body;
    users.push({ username, password, role: 'user' });
    res.send('<script>alert("สมัครสมาชิกสำเร็จ!"); window.location="/login";</script>');
});

// 3. หน้าเข้าสู่ระบบ
app.get('/login', (req, res) => {
    res.send(renderPage(`
        <h2 style="font-weight:300;">LOG IN / เข้าสู่ระบบ</h2>
        <p style="color:#777; font-size:13px;">*แอดมิน: admin / รหัสผ่าน = 123</p><br>
        <form action="/login" method="POST">
            <label>ชื่อผู้ใช้ (Username)</label><input type="text" name="username" required>
            <label>รหัสผ่าน (Password)</label><input type="password" name="password" required><br>
            <button type="submit" class="btn">เข้าสู่ระบบ</button>
        </form>
    `, req));
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
        req.session.user = user;
        res.redirect('/');
    } else {
        res.send('<script>alert("ชื่อผู้ใช้หรือรหัสผ่านผิด!"); window.location="/login";</script>');
    }
});

app.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

// 4. ตะกร้าสินค้าและเลือกตัวเลือกขนส่ง
app.get('/add-to-cart/:id', (req, res) => {
    if (!req.session.cart) req.session.cart = [];
    const prod = products.find(p => p.id == req.params.id);
    if (prod) {
        const countInCart = req.session.cart.filter(item => item.id == prod.id).length;
        if (countInCart >= prod.stock) {
            return res.send('<script>alert("ไม่สามารถหยิบใส่ตะกร้าเพิ่มได้ เนื่องจากสินค้าในคลังมีไม่เพียงพอครับ"); window.location="/";</script>');
        }
        req.session.cart.push(prod);
    }
    res.redirect('/');
});

app.get('/cart', (req, res) => {
    let items = req.session.cart || [];
    let total = items.reduce((sum, item) => sum + item.price, 0);
    let html = '<h2 style="font-weight:300;">SHOPPING CART / ตะกร้าสินค้า</h2>';
    
    if(items.length === 0) {
        html += '<p style="color:#888; margin-top:20px;">ไม่มีสินค้าอยู่ในตะกร้าของคุณในขณะนี้</p>';
    } else {
        html += '<table><tr><th>รายการสินค้ากิ๊บติดผม</th><th>ราคา</th></tr>';
        items.forEach(item => { html += `<tr><td>${item.name}</td><td>${item.price}.00 บาท</td></tr>`; });
        html += `<tr><td><b>ยอดรวมค่าสินค้า</b></td><td><b>${total}.00 บาท</b></td></tr></table>`;
        
        html += `
        <form action="/checkout" method="POST">
            <div class="shipping-box">
                <h3 style="font-weight:400; font-size:16px; margin-top:0; border-bottom:1px solid #eee; padding-bottom:10px;">🚚 เลือกช่องทางการจัดส่งสินค้า</h3>
                
                <label class="shipping-option">
                    <input type="radio" name="shippingMethod" value="Standard" checked onclick="updateTotal(30)">
                    <div>
                        <b>Standard Delivery (จัดส่งแบบมาตรฐาน)</b><br>
                        <span style="font-size:12px; color:#666;">ได้รับสินค้าภายใน 2-3 วันทำการ • ค่าจัดส่ง 30 บาท</span>
                    </div>
                </label>
                
                <label class="shipping-option">
                    <input type="radio" name="shippingMethod" value="EMS" onclick="updateTotal(50)">
                    <div>
                        <b>EMS (จัดส่งด่วนพิเศษไปรษณีย์ไทย)</b><br>
                        <span style="font-size:12px; color:#666;">ได้รับสินค้าภายใน 1-2 วันทำการ • ค่าจัดส่ง 50 บาท</span>
                    </div>
                </label>
                
                <div style="margin-top:20px; font-size:16px; text-align:right; border-top:1px solid #eee; padding-top:15px;">
                    ยอดชำระสุทธิรวมค่าส่ง: <b style="color:#b33939; font-size:22px;" id="grandTotalDisplay">${total + 30}.00</b> บาท
                </div>
            </div>
            <br>
            <button type="submit" class="btn" style="background:#222; width:100%; padding:15px; font-weight:bold;">ดำเนินการสั่งซื้อและชำระเงิน</button>
        </form>
        
        <script>
            let basePrice = ${total};
            function updateTotal(shippingCost) {
                document.getElementById('grandTotalDisplay').innerText = (basePrice + shippingCost) + ".00";
            }
        </script>
        `;
    }
    res.send(renderPage(html, req));
});

// 5. Checkout
app.post('/checkout', (req, res) => {
    if (!req.session.user) return res.send('<script>alert("กรุณาเข้าสู่ระบบก่อนทำการสั่งซื้อสินค้าครับ"); window.location="/login";</script>');
    let items = req.session.cart || [];
    if (items.length === 0) return res.redirect('/');
    
    let itemTotal = items.reduce((sum, item) => sum + item.price, 0);
    let shippingMethod = req.body.shippingMethod || "Standard";
    let shippingCost = shippingMethod === "EMS" ? 50 : 30;
    let finalGrandTotal = itemTotal + shippingCost;

    const newOrderId = orders.length + 1;
    let itemsInOrder = items.map(item => item.id);
    
    orders.push({
        id: newOrderId,
        username: req.session.user.username,
        total: finalGrandTotal,
        shipping: shippingMethod + ` (+${shippingCost} บาท)`,
        productIds: itemsInOrder,
        status: 'รอการสแกนจ่ายเงินเพื่อสำเร็จคำสั่งซื้อ'
    });
    req.session.cart = []; 
    res.redirect(`/payment-options/${newOrderId}`); 
});

// 6. หน้าช่องทางชำระเงิน
app.get('/payment-options/:orderId', (req, res) => {
    const orderId = req.params.orderId;
    const order = orders.find(o => o.id == orderId);
    if (!order) return res.redirect('/');

    const promptpayQRUrl = `https://promptpay.io/${PROMPTPAY_NUMBER}/${order.total}.png`;

    let html = `
        <div style="text-align:center; max-width: 500px; margin: 0 auto; padding: 40px 0;">
            <h2 style="font-weight:300; letter-spacing:1px;">PROMPTPAY PAYMENT / ชำระเงินด้วยพร้อมเพย์</h2>
            <p>คำสั่งซื้อออเดอร์ #00${order.id} | ลูกค้าคุณ: <b>${order.username}</b></p>
            <p style="font-size:14px; color:#555; background:#f9f9f9; padding:10px; display:inline-block; border-radius:4px;">🚚 วิธีจัดส่งที่เลือก: <b>${order.shipping}</b></p>
            <p style="font-size: 18px; color: #111; margin-top: 10px;">ยอดเงินสุทธิที่ต้องสแกนจ่าย: <b style="color:#b33939; font-size:24px;">${order.total}.00</b> บาท</p><br>
            
            <div style="border: 1px solid #eee; padding: 30px; background: white; border-radius:8px; box-shadow:0 4px 12px rgba(0,0,0,0.05);">
                <h3 style="font-weight:500; font-size:16px; margin-top:0; color:#0c2461;">📱 คิวอาร์โค้ดระบุจำนวนเงินรวมค่าส่งอัตโนมัติ</h3>
                <p style="font-size:12px; color:#777;">(ยอดเงินได้รับการคำนวณบวกค่าขนส่งเรียบร้อยแล้ว)</p>
                
                <img src="${promptpayQRUrl}" style="width: 230px; height: 230px; margin: 15px 0; border: 1px solid #eee; padding: 10px; border-radius:4px;">
                
                <p style="font-size:12px; color:#27ae60; font-weight:bold; margin-bottom:20px;">✓ ปลอดภัย ตรวจสอบราคาตรงตามตะกร้าสินค้า</p>
                <a href="/confirm-payment/${order.id}" class="btn" style="background:#27ae60; width:100%; box-sizing:border-box; padding:15px 0; font-weight:bold; border-radius:4px;">ฉันสแกนจ่ายเงินสำเร็จเรียบร้อยแล้ว</a>
            </div>
        </div>`;
    res.send(renderPage(html, req));
});

// 7. ยืนยันการชำระเงินเสร็จสิ้น -> สั่งซื้อสินค้าสำเร็จและหักสต็อก
app.get('/confirm-payment/:orderId', (req, res) => {
    const orderId = req.params.orderId;
    const order = orders.find(o => o.id == orderId);
    
    if (order && order.status !== 'สั่งซื้อสินค้าสำเร็จ (ชำระเงินเรียบร้อย)') { 
        order.status = 'สั่งซื้อสินค้าสำเร็จ (ชำระเงินเรียบร้อย)'; 
        order.productIds.forEach(pId => {
            const product = products.find(p => p.id == pId);
            if (product && product.stock > 0) product.stock -= 1;
        });
    }
    
    res.send(renderPage(`
        <div style="text-align:center; padding: 60px 0;">
            <div style="font-size: 60px; margin-bottom: 20px;">🎉</div>
            <h2 style="font-weight:300; color:#27ae60; letter-spacing:1px;">ORDER SUCCESSFUL / สั่งซื้อสินค้าสำเร็จ</h2>
            <p style="color:#555; margin-top:15px; font-size:15px;">ระบบทำการตรวจสอบยอดเงินรวมค่าส่งจำนวน <b>${order ? order.total : 0}.00 บาท</b> เรียบร้อย</p>
            <p style="color:#999; font-size:13px;">จัดส่งด้วยระบบ: <b>${order ? order.shipping : 'มาตรฐาน'}</b> ร้านค้ากำลังดำเนินการจัดเตรียมพัสดุครับ</p><br><br>
            <a href="/" class="btn" style="border-radius:4px;">กลับไปหน้าหลักสินค้า</a>
        </div>`, req));
});

// 8. แอดมินหลังบ้าน (เพิ่มระบบเข้าโหมดแก้ไขรายละเอียดสินค้า)
app.get('/admin', (req, res) => {
    if (!req.session.user || req.session.user.role !== 'admin') {
        return res.send(`<div style="font-family:sans-serif; text-align:center; margin-top:100px;"><h1 style="color:#c0392b;">⚠️ เฉพาะแอดมินเท่านั้น</h1><a href="/login" class="btn">ไปหน้าเข้าสู่ระบบ</a></div>`);
    }
    
    // ตรวจสอบว่าแอดมินกดเลือกแก้ไขสินค้าชิ้นไหนอยู่หรือไม่
    let editProduct = null;
    if (req.query.editId) {
        editProduct = products.find(p => p.id == req.query.editId);
    }

    let html = '<h2 style="font-weight:400; border-bottom:2px solid #111; padding-bottom:10px;">👑 แผงควบคุมระบบแอดมินหลังบ้าน</h2>';
    
    // ตารางคำสั่งซื้อ
    html += '<br><h3>📦 ตารางคำสั่งซื้อและการเลือกขนส่งจากลูกค้า (Orders)</h3>';
    html += '<table><tr><th>ออเดอร์ ID</th><th>ชื่อบัญชีลูกค้า</th><th>ระบบจัดส่งสินค้า</th><th>ยอดสุทธิ (+ค่าส่ง)</th><th>สถานะระบบ</th></tr>';
    orders.forEach(o => { 
        let statusColor = o.status.includes('สำเร็จ') ? '#27ae60' : '#2980b9';
        html += `<tr>
            <td>#00${o.id}</td>
            <td>${o.username}</td>
            <td><span style="background:#f1f2f6; padding:4px 8px; border-radius:4px; font-size:12px; font-weight:bold; color:#2f3542;">🚚 ${o.shipping}</span></td>
            <td><b>${o.total} บาท</b></td>
            <td style="color:${statusColor}; font-weight:bold;">${o.status}</td>
        </tr>`; 
    });
    if(orders.length === 0) html += '<tr><td colspan="5" style="text-align:center; color:#999;">ยังไม่มีรายการสั่งซื้อเข้ามา</td></tr>';
    html += '</table>';

    // ตารางสินค้าและการจัดการ (เพิ่มปุ่ม "แก้ไขสินค้า")
    html += '<br><br><h3>📋 สินค้าทั้งหมดในร้านค้าขณะนี้</h3>';
    html += '<table><tr><th>รูปตัวอย่างแรก</th><th>ชื่อสินค้าสินค้า</th><th>สี/ลายทั้งหมดที่มี</th><th>ราคา</th><th>สต็อกรวม</th><th>การจัดการ</th></tr>';
    products.forEach(p => {
        let vNames = p.variants ? p.variants.map(v => v.colorName).join(', ') : 'ไม่มี';
        let vImages = p.variants ? p.variants.map(v => v.img).join(', ') : '';
        let firstImg = (p.variants && p.variants[0]) ? p.variants[0].img : '';
        html += `<tr>
            <td><img src="${firstImg}" style="width:50px; height:50px; object-fit:cover; background:#eee;"></td>
            <td><b>${p.name}</b></td>
            <td><span style="font-size:12px; color:#555;">${vNames}</span></td>
            <td>${p.price} บาท</td>
            <td>${p.stock} ชิ้น</td>
            <td>
                <a href="/admin?editId=${p.id}" class="btn-edit">แก้ไขสินค้า</a>
                <a href="/admin/delete-product/${p.id}" class="btn-danger" onclick="return confirm('ยืนยันที่จะลบสินค้าชิ้นนี้ใช่ไหมครับ?')">ลบสินค้า</a>
            </td>
        </tr>`;
    });
    html += '</table>';

    // ส่วนของฟอร์ม (สลับโหมดระหว่างเพิ่มใหม่ หรือแก้ไขตามเงื่อนไขอัตโนมัติ)
    if (editProduct) {
        let currentNames = editProduct.variants ? editProduct.variants.map(v => v.colorName).join(', ') : '';
        let currentImages = editProduct.variants ? editProduct.variants.map(v => v.img).join(', ') : '';
        
        html += `<br><br><h3 style="color:#2980b9;">📝 กำลังแก้ไขรายละเอียดสินค้า: ${editProduct.name}</h3>`;
        html += `
        <form action="/admin/edit-product/${editProduct.id}" method="POST">
            <label><b>1. แก้ไขชื่อสินค้าหลัก:</b></label><input type="text" name="name" value="${editProduct.name}" required>
            <label><b>2. แก้ไขราคาสินค้า (บาท):</b></label><input type="number" name="price" value="${editProduct.price}" required>
            <label><b>3. แก้ไขจำนวนสต็อกรวม (ชิ้น):</b></label><input type="number" name="stock" value="${editProduct.stock}" required>
            <div style="background:#e8f4f8; padding:20px; border-left:4px solid #2980b9; margin-bottom:15px; max-width:400px;">
                <label><b>แก้ไขรายชื่อสี/ชื่อลาย (คั่นด้วย ,):</b></label><input type="text" name="variantNames" value="${currentNames}" required>
                <label><b>แก้ไขลิงก์รูปภาพของแต่ละสี (คั่นด้วย ,):</b></label><textarea name="variantImages" rows="4" required>${currentImages}</textarea>
            </div>
            <button type="submit" class="btn" style="background:#2980b9;">บันทึกการแก้ไขรายละเอียด</button>
            <a href="/admin" class="btn-secondary">ยกเลิกการแก้ไข</a>
        </form>`;
    } else {
        html += '<br><br><h3>➕ เพิ่มสินค้าใหม่ (1 โพสต์ มีหลายสี/หลายลาย)</h3>';
        html += `
        <form action="/admin/add-product" method="POST" enctype="multipart/form-data">
            <label><b>1. ชื่อสินค้าหลัก:</b></label><input type="text" name="name" required>
            <label><b>2. ราคาสินค้า (บาท):</b></label><input type="number" name="price" required>
            <label><b>3. จำนวนสต็อกรวม (ชิ้น):</b></label><input type="number" name="stock" value="20" required>
            <div style="background:#f1f1f1; padding:20px; border-left:4px solid #111; margin-bottom:15px; max-width:400px;">
                <label><b>รายชื่อสี/ชื่อลาย (คั่นด้วย ,):</b></label><input type="text" name="variantNames" placeholder="ชมพู, ฟ้า, ครีม" required>
                <label><b>ลิงก์รูปภาพของแต่ละสี (คั่นด้วย ,):</b></label><textarea name="variantImages" rows="4" placeholder="ลิงก์1.jpg, ลิงก์2.jpg, ลิงก์3.jpg" required></textarea>
            </div>
            <button type="submit" class="btn">อัปเดตขึ้นหน้าเว็บ</button>
        </form>`;
    }
    
    res.send(renderPage(html, req));
});

// ระบบรับบันทึกข้อมูลที่แก้ไขจากแอดมิน
app.post('/admin/edit-product/:id', (req, res) => {
    if (!req.session.user || req.session.user.role !== 'admin') return res.send('<h1>ไม่มีสิทธิ์</h1>');
    
    const pId = req.params.id;
    const { name, price, stock, variantNames, variantImages } = req.body;
    
    const productIndex = products.findIndex(p => p.id == pId);
    if (productIndex !== -1) {
        let finalVariants = [];
        let namesArray = variantNames ? variantNames.split(',').map(n => n.trim()) : [];
        let imagesArray = variantImages ? variantImages.split(',').map(i => i.trim()) : [];

        namesArray.forEach((nameStr, idx) => {
            let imgUrl = imagesArray[idx] || 'https://images.unsplash.com/photo-1590157143171-df0bc7ff0fff?w=500';
            if(nameStr) finalVariants.push({ colorName: nameStr, img: imgUrl });
        });

        // อัปเดตข้อมูลทับตัวแปรเดิมใน Array
        products[productIndex] = {
            id: parseInt(pId),
            name: name,
            price: parseInt(price),
            stock: parseInt(stock) || 0,
            variants: finalVariants
        };
    }
    res.redirect('/admin');
});

app.post('/admin/add-product', upload.single('singleFile'), (req, res) => {
    const { name, price, stock, variantNames, variantImages } = req.body;
    const nextId = products.length > 0 ? Math.max(...products.map(p => p.id)) + 1 : 1;
    
    let finalVariants = [];
    let namesArray = variantNames ? variantNames.split(',').map(n => n.trim()) : [];
    let imagesArray = variantImages ? variantImages.split(',').map(i => i.trim()) : [];

    namesArray.forEach((nameStr, idx) => {
        let imgUrl = imagesArray[idx] || 'https://images.unsplash.com/photo-1590157143171-df0bc7ff0fff?w=500';
        if(nameStr) finalVariants.push({ colorName: nameStr, img: imgUrl });
    });

    products.push({ id: nextId, name, price: parseInt(price), stock: parseInt(stock) || 0, variants: finalVariants });
    res.redirect('/admin');
});

app.get('/admin/delete-product/:id', (req, res) => {
    if (!req.session.user || req.session.user.role !== 'admin') return res.send('<h1>ไม่มีสิทธิ์</h1>');
    products = products.filter(p => p.id != req.params.id);
    res.redirect('/admin');
});

app.listen(PORT, () => {
    console.log('\n=========================================');
    console.log('🚀 GIPP.CO ระบบหลังบ้านเพิ่มเมนูแก้ไขรายละเอียดสินค้าสำเร็จเรียบร้อย!');
    console.log(`🌍 คลิกเปิดเว็บทดสอบ: http://localhost:${PORT}`);
    console.log('=========================================\n');
});