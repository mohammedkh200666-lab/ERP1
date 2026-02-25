// تهيئة المتغيرات وقواعد البيانات المحلية
let userData = JSON.parse(localStorage.getItem('erp_user')) || null;
let products = JSON.parse(localStorage.getItem('erp_products')) || [];
let deletedProducts = JSON.parse(localStorage.getItem('erp_deleted')) || [];
let invoices = JSON.parse(localStorage.getItem('erp_invoices')) || [];
let purchases = JSON.parse(localStorage.getItem('erp_purchases')) || [];
let salesReturns = JSON.parse(localStorage.getItem('erp_sales_returns')) || [];
let purchaseReturns = JSON.parse(localStorage.getItem('erp_purchase_returns')) || [];
let employees = JSON.parse(localStorage.getItem('erp_employees')) || [];
let attendanceDB = JSON.parse(localStorage.getItem('erp_attendance')) || {};
let treasuryDB = JSON.parse(localStorage.getItem('erp_treasury')) || { balance: 0, transactions: [] };
let editingInvoiceIndex = -1;
let editingPurchaseIndex = -1;
let editingEmployeeId = null;
let currentSection = 'dashboard';
let charts = {};
// دالة عرض واجهة تسجيل الدخول
function renderLoginUI() {
const container = document.getElementById('loginContainer');
const loginPage = document.getElementById('loginPage');
const mainApp = document.getElementById('mainApp');
loginPage.style.display = 'flex';
mainApp.classList.remove('visible');
setTimeout(() => { mainApp.style.display = 'none'; }, 500);
const isRegistered = userData && userData.username && userData.password;
if (isRegistered) {
// نموذج تسجيل الدخول
container.innerHTML = `
<h2>تسجيل الدخول</h2>
<div class="profile-preview"><img src="${userData.image || ''}" onerror="this.parentElement.innerHTML='<i class=\\'fas fa-user\\'></i>'" /></div>
<input type="text" id="loginUser" class="login-input" value="${userData.username}" readonly />
<input type="password" id="loginPass" class="login-input" placeholder="كلمة المرور" />
<button id="btnLogin" class="login-btn">دخول</button>
<p id="loginMsg" class="login-msg"></p>
`;
document.getElementById('btnLogin').onclick = () => {
const pass = document.getElementById('loginPass').value;
const msg = document.getElementById('loginMsg');
if (!pass) { msg.textContent = "أدخل كلمة المرور"; msg.style.display = 'block'; return; }
// *** سطر التحقق من الباسورد ***
if (pass === userData.password) enterApp();
else { msg.textContent = "كلمة المرور غير صحيحة!"; msg.style.display = 'block'; }
};
} else {
// نموذج التسجيل الجديد
container.innerHTML = `
<h2>إنشاء حساب جديد</h2>
<div class="profile-preview" id="regPreview"><i class="fas fa-user"></i></div>
<input type="text" id="regUser" class="login-input" placeholder="اسم المستخدم" />
<input type="password" id="regPass" class="login-input" placeholder="كلمة المرور" />
<input type="password" id="regConfirmPass" class="login-input" placeholder="تأكيد كلمة المرور" />
<input type="file" id="regImage" class="login-input" accept="image/*" />
<button id="btnRegister" class="login-btn">تسجيل</button>
<p id="regMsg" class="login-msg"></p>
`;
document.getElementById('regImage').addEventListener('change', function(e) {
const file = e.target.files[0];
if (file) {
const reader = new FileReader();
reader.onload = (evt) => { document.getElementById('regPreview').innerHTML = `<img src="${evt.target.result}" />`; };
reader.readAsDataURL(file);
}
});
document.getElementById('btnRegister').onclick = () => {
const user = document.getElementById('regUser').value.trim();
const pass = document.getElementById('regPass').value;
const confirmPass = document.getElementById('regConfirmPass').value;
const msg = document.getElementById('regMsg');
if (!user) { msg.textContent = "أدخل اسم المستخدم"; msg.style.display = 'block'; return; }
if (!pass) { msg.textContent = "أدخل كلمة المرور"; msg.style.display = 'block'; return; }
if (pass !== confirmPass) { msg.textContent = "كلمة المرور غير متطابقة"; msg.style.display = 'block'; return; }
const imgInput = document.getElementById('regImage');
if (imgInput.files && imgInput.files[0]) {
const reader = new FileReader();
reader.onload = (evt) => {
userData = { username: user, password: pass, image: evt.target.result };
localStorage.setItem('erp_user', JSON.stringify(userData));
enterApp();
};
reader.readAsDataURL(imgInput.files[0]);
} else {
userData = { username: user, password: pass, image: '' };
localStorage.setItem('erp_user', JSON.stringify(userData));
enterApp();
}
};
}
}
// دالة دخول التطبيق
function enterApp() {
document.getElementById('loginPage').style.display = 'none';
const mainApp = document.getElementById('mainApp');
mainApp.style.display = 'flex';
void mainApp.offsetWidth;
mainApp.classList.add('visible');
initApp();
}
// تهيئة التطبيق
function initApp() {
document.getElementById('menuUsername').textContent = formatName(userData.username);
document.getElementById('settingsUsername').textContent = formatName(userData.username);
if (userData.image) {
document.getElementById('menuProfileImg').src = userData.image;
document.getElementById('settingsProfileImg').src = userData.image;
}
renderAll();
loadReturnProducts();
renderEmployees();
renderInventory();
renderTreasury();
const now = new Date();
document.getElementById('attYear').value = now.getFullYear();
document.getElementById('attMonth').value = now.getMonth();
setTimeout(() => { updateDashboardCharts(); }, 300);
}
// تنسيق الاسم
function formatName(name) {
if (!name) return '';
return name.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}
// التنقل بين أقسام القائمة
document.querySelectorAll('.menu a[data-section]').forEach(link => {
link.addEventListener('click', function(e) {
e.preventDefault();
document.querySelectorAll('.menu a').forEach(a => a.classList.remove('active'));
this.classList.add('active');
const sectionId = this.getAttribute('data-section');
document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
const target = document.getElementById(sectionId);
if (target) {
target.classList.add('active');
currentSection = sectionId;
if (sectionId === 'treasury') renderTreasury();
else if (sectionId === 'dashboard') updateDashboardCharts();
else if (sectionId === 'inventory') renderInventory();
else if (sectionId === 'employees') renderEmployees();
else if (sectionId === 'attendance') loadAttendanceGrid();
}
});
});
// تسجيل الخروج
document.getElementById('logoutBtn').addEventListener('click', e => {
e.preventDefault();
renderLoginUI();
});
// التبديل بين التبويبات الداخلية
function switchTab(section, tabName) {
document.querySelectorAll(`#${section} .sub-tab`).forEach(b => b.classList.remove('active'));
document.querySelectorAll(`#${section} .sub-content`).forEach(c => c.classList.remove('active'));
event.target.classList.add('active');
document.getElementById(`${section}-${tabName}`).classList.add('active');
}
// إعداد البحث الذكي
function setupSmartSearch(inputId, suggestionsId, dataList, onSelect) {
const input = document.getElementById(inputId);
const suggestionsBox = document.getElementById(suggestionsId);
if (!input || !suggestionsBox) return;
input.addEventListener('input', function() {
const term = this.value.trim().toLowerCase();
if (term.length < 1) { suggestionsBox.classList.remove('active'); return; }
const filtered = dataList.filter(item => item.title.toLowerCase().includes(term) || (item.productCode && item.productCode.toLowerCase().includes(term)));
if (filtered.length === 0) { suggestionsBox.innerHTML = '<div class="no-suggestions">لا توجد نتائج</div>'; }
else {
suggestionsBox.innerHTML = filtered.slice(0, 8).map(item => `
<div class="suggestion-item" data-id="${item.id}" data-price="${item.salePrice || item.purchasePrice}">
<span><span class="product-name">${item.title}</span><span class="product-info">[${item.productCode || '—'}] - ${item.unit || 'قطعة'}</span></span>
<span class="product-price">${(item.salePrice || item.purchasePrice).toFixed(2)}</span>
</div>
`).join('');
}
suggestionsBox.classList.add('active');
});
suggestionsBox.addEventListener('click', function(e) {
const item = e.target.closest('.suggestion-item');
if (item) {
const id = parseInt(item.dataset.id);
const selected = dataList.find(p => p.id === id);
if (selected) { onSelect(selected); input.value = selected.title; suggestionsBox.classList.remove('active'); }
}
});
document.addEventListener('click', function(e) {
if (!input.contains(e.target) && !suggestionsBox.contains(e.target)) { suggestionsBox.classList.remove('active'); }
});
}
// =========================================
// منطق الخزينة (Income/Expense)
// =========================================
function openIncomeModal() {
document.getElementById('incomeModal').classList.add('active');
['incomeAmount', 'incomeDesc', 'incomePayer', 'incomeReceiver'].forEach(id => document.getElementById(id).value = '');
document.getElementById('incomeAmount').focus();
}
function closeIncomeModal() { document.getElementById('incomeModal').classList.remove('active'); }
function openExpenseModal() {
document.getElementById('expenseModal').classList.add('active');
['expenseAmount', 'expenseDesc', 'expensePayer', 'expenseReceiver'].forEach(id => document.getElementById(id).value = '');
document.getElementById('expenseAmount').focus();
}
function closeExpenseModal() { document.getElementById('expenseModal').classList.remove('active'); }
function submitIncome(e) {
e.preventDefault();
const amount = parseFloat(document.getElementById('incomeAmount').value);
const desc = document.getElementById('incomeDesc').value.trim();
const payer = document.getElementById('incomePayer').value.trim();
const receiver = document.getElementById('incomeReceiver').value.trim();
if (isNaN(amount) || amount <= 0) { alert('مبلغ غير صحيح'); return; }
addTreasuryTransaction('in', amount, desc || 'إيداع', payer || '-', receiver || '-', true);
closeIncomeModal();
showSuccessMessage('وارد', amount, treasuryDB.balance);
renderTreasury();
updateDashboardCharts();
}
function submitExpense(e) {
e.preventDefault();
const amount = parseFloat(document.getElementById('expenseAmount').value);
const desc = document.getElementById('expenseDesc').value.trim();
const payer = document.getElementById('expensePayer').value.trim();
const receiver = document.getElementById('expenseReceiver').value.trim();
if (isNaN(amount) || amount <= 0) { alert('مبلغ غير صحيح'); return; }
if (treasuryDB.balance < amount) { alert(`رصيد غير كافي (${treasuryDB.balance.toFixed(2)})`); return; }
addTreasuryTransaction('out', amount, desc || 'سحب', payer || '-', receiver || '-', true);
closeExpenseModal();
showSuccessMessage('صادر', amount, treasuryDB.balance);
renderTreasury();
updateDashboardCharts();
}
function showSuccessMessage(type, amount, balance) {
const msg = document.getElementById('successMessage');
document.getElementById('successTitle').textContent = type === 'وارد' ? 'تم الإيداع' : 'تم الصرف';
document.getElementById('successText').textContent = type === 'وارد' ? 'تمت الإضافة للخزينة' : 'تم الخصم من الخزينة';
document.getElementById('successAmount').textContent = amount.toFixed(2) + ' ج.م';
document.getElementById('successBalance').textContent = 'الرصيد: ' + balance.toFixed(2) + ' ج.م';
msg.classList.add('active');
setTimeout(() => msg.classList.remove('active'), 2500);
}
document.getElementById('incomeModal').addEventListener('click', e => { if (e.target.id === 'incomeModal') closeIncomeModal(); });
document.getElementById('expenseModal').addEventListener('click', e => { if (e.target.id === 'expenseModal') closeExpenseModal(); });
function addTreasuryTransaction(type, amount, desc, payer, receiver, auto = false) {
const now = new Date().toLocaleDateString('ar-EG');
const isIncome = type === 'in';
if (isIncome) treasuryDB.balance += amount; else treasuryDB.balance -= amount;
treasuryDB.transactions.unshift({
date: now, type: isIncome ? 'وارد' : 'صادر', desc: desc || 'حركة يدوية',
payer: payer || '-', receiver: receiver || '-', amount: amount, balance: treasuryDB.balance
});
saveData();
return true;
}
function renderTreasury() {
document.getElementById('treasuryBalanceBig').innerText = treasuryDB.balance.toFixed(2);
document.getElementById('dashTreasury').innerText = treasuryDB.balance.toFixed(2);
let income = 0, expense = 0;
const tbody = document.getElementById('treasuryLog');
tbody.innerHTML = '';
treasuryDB.transactions.forEach(log => {
if (log.type === 'وارد') income += log.amount; else expense += log.amount;
const row = `<tr>
<td>${log.date}</td>
<td style="color:${log.type==='وارد'?'var(--success)':'var(--danger)'};font-weight:bold;"><i class="fas fa-${log.type==='وارد'?'arrow-down':'arrow-up'}"></i> ${log.type}</td>
<td>${log.desc}</td><td>${log.payer}</td><td>${log.receiver}</td>
<td style="color:${log.type==='وارد'?'var(--success)':'var(--danger)'};font-weight:bold;">${log.type==='وارد'?'+':'-'}${log.amount.toFixed(2)}</td>
<td>${log.balance.toFixed(2)}</td></tr>`;
tbody.innerHTML += row;
});
document.getElementById('treasuryIncome').innerText = income.toFixed(2);
document.getElementById('treasuryExpense').innerText = expense.toFixed(2);
}
// =========================================
// منطق الحضور والغياب والرواتب
// =========================================
function getDaysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
document.getElementById('loadAttendanceBtn').addEventListener('click', loadAttendanceGrid);
function loadAttendanceGrid() {
const year = parseInt(document.getElementById('attYear').value);
const month = parseInt(document.getElementById('attMonth').value);
const days = getDaysInMonth(year, month);
let headHTML = '<tr><th>#</th><th>الموظف</th>';
for (let i = 1; i <= days; i++) { headHTML += `<th>${i}</th>`; }
headHTML += '<th>خصم</th><th>الراتب</th></tr>';
document.getElementById('attHead').innerHTML = headHTML;
const tbody = document.getElementById('attBody');
tbody.innerHTML = '';
employees.forEach((emp, idx) => {
const key = `${emp.id}_${year}_${month}`;
const record = attendanceDB[key] || { days: [], deduction: 0, paid: false, finalSalary: 0 };
let rowHTML = `<tr><td>${idx + 1}</td><td style="text-align:right; font-weight:600;">${emp.name}</td>`;
for (let i = 1; i <= days; i++) {
const status = record.days[i];
let cls = 'day-cell';
if (status === 'present') cls += ' present'; else if (status === 'absent') cls += ' absent';
rowHTML += `<td class="${cls}" onclick="toggleAttendance(${emp.id},${year},${month},${i})">${i}</td>`;
}
rowHTML += `
<td><input type="number" class="month-deduction-input" id="ded_${emp.id}" value="${record.deduction}" ${record.paid ? 'disabled' : ''}></td>
<td class="month-action-cell">
<button class="pay-btn" onclick="deliverSalary(${emp.id},${year},${month})" ${record.paid ? 'disabled' : ''}>
${record.paid ? 'تم التسليم' : '<i class="fas fa-hand-holding-usd"></i> تسليم'}
</button>
</td></tr>`;
tbody.innerHTML += rowHTML;
});
}
function toggleAttendance(empId, year, month, day) {
const key = `${empId}_${year}_${month}`;
if (!attendanceDB[key]) attendanceDB[key] = { days: [], deduction: 0, paid: false, finalSalary: 0 };
const current = attendanceDB[key].days[day];
if (current === 'present') attendanceDB[key].days[day] = 'absent';
else if (current === 'absent') attendanceDB[key].days[day] = null;
else attendanceDB[key].days[day] = 'present';
localStorage.setItem('erp_attendance', JSON.stringify(attendanceDB));
loadAttendanceGrid();
}
function deliverSalary(empId, year, month) {
const emp = employees.find(e => e.id === empId);
if (!emp) return;
const key = `${empId}_${year}_${month}`;
const deduction = parseFloat(document.getElementById(`ded_${empId}`).value) || 0;
const addons = (emp.incentives || 0) + (emp.allowances || 0) + (emp.bonuses || 0);
const net = emp.salary + addons - deduction;
if (treasuryDB.balance < net) { alert('رصيد غير كافي'); return; }
addTreasuryTransaction('out', net, `راتب: ${emp.name}`, 'الإدارة', emp.name, true);
if (!attendanceDB[key]) attendanceDB[key] = { days: [], deduction: 0, paid: false };
attendanceDB[key].deduction = deduction;
attendanceDB[key].paid = true;
attendanceDB[key].finalSalary = net;
localStorage.setItem('erp_attendance', JSON.stringify(attendanceDB));
renderTreasury();
renderDashboardStats();
updateDashboardCharts();
loadAttendanceGrid();
alert(`تم صرف راتب ${emp.name}: ${net.toFixed(2)} ج.م`);
}
// =========================================
// منطق المرتجعات والمنتجات
// =========================================
function loadReturnProducts() {
const saleSelect = document.getElementById('returnSaleProductSelect');
saleSelect.innerHTML = '<option value="">اختر المنتج</option>';
const soldMap = new Map();
invoices.forEach(inv => {
const key = `${inv.productId}-${inv.salePrice}`;
if (soldMap.has(key)) soldMap.get(key).quantity += inv.quantity;
else soldMap.set(key, { id: inv.productId, title: inv.productName, salePrice: inv.salePrice, quantity: inv.quantity, productCode: inv.productCode, unit: inv.unit });
});
const soldItems = Array.from(soldMap.values());
soldItems.forEach(item => {
const opt = document.createElement('option');
opt.value = item.id;
opt.setAttribute('data-sale-price', item.salePrice);
opt.setAttribute('data-available', item.quantity);
opt.setAttribute('data-code', item.productCode || '');
opt.setAttribute('data-unit', item.unit || '');
opt.textContent = `${item.title} [${item.productCode || '—'}] - بيع: ${item.salePrice.toFixed(2)} - الكمية: ${item.quantity}`;
saleSelect.appendChild(opt);
});
const purchaseSelect = document.getElementById('returnPurchaseProductSelect');
purchaseSelect.innerHTML = '<option value="">اختر المنتج</option>';
const availableProducts = products.filter(p => p.count > 0);
availableProducts.forEach(p => {
const opt = document.createElement('option');
opt.value = p.id;
opt.setAttribute('data-price', p.purchasePrice);
opt.setAttribute('data-count', p.count);
opt.setAttribute('data-code', p.productCode || '');
opt.textContent = `${p.title} [${p.productCode || '—'}] - شراء: ${p.purchasePrice.toFixed(2)} - الكمية: ${p.count}`;
purchaseSelect.appendChild(opt);
});
setupSmartSearch('searchSalesReturn', 'salesReturnSuggestions', soldItems, (item) => {
saleSelect.value = item.id;
document.getElementById('returnSalePrice').value = item.salePrice;
document.getElementById('returnSaleQuantity').value = 1;
document.getElementById('returnSaleQuantity').max = item.quantity;
});
setupSmartSearch('searchPurchaseReturn', 'purchaseReturnSuggestions', availableProducts, (item) => {
purchaseSelect.value = item.id;
document.getElementById('returnPurchasePrice').value = item.purchasePrice;
document.getElementById('returnPurchaseQuantity').value = 1;
document.getElementById('returnPurchaseQuantity').max = item.count;
});
setupSmartSearch('invoiceProductNameInput', 'salesProductSuggestions', availableProducts, (item) => {
document.getElementById('invoiceSalePrice').value = item.salePrice;
document.getElementById('invoiceProductCodeDisplay').value = item.productCode || '';
document.getElementById('invoiceQuantity').value = 1;
document.getElementById('invoiceQuantity').max = item.count;
});
}
document.getElementById('returnSaleProductSelect').addEventListener('change', function() {
const opt = this.options[this.selectedIndex];
const price = parseFloat(opt.getAttribute('data-sale-price'));
const qty = parseFloat(opt.getAttribute('data-available')) || 0;
if (price) {
document.getElementById('returnSalePrice').value = price;
document.getElementById('returnSaleQuantity').value = 1;
document.getElementById('returnSaleQuantity').max = qty;
}
});
document.getElementById('returnPurchaseProductSelect').addEventListener('change', function() {
const id = parseInt(this.value);
const p = products.find(x => x.id === id);
if (p) {
document.getElementById('returnPurchasePrice').value = p.purchasePrice;
document.getElementById('returnPurchaseQuantity').value = 1;
document.getElementById('returnPurchaseQuantity').max = p.count;
}
});
// حفظ مردودات المبيعات
function saveSalesReturn() {
const productId = parseInt(document.getElementById('returnSaleProductSelect').value);
const returnPrice = parseFloat(document.getElementById('returnSalePrice').value);
const quantity = parseFloat(document.getElementById('returnSaleQuantity').value) || 0;
if (!productId || isNaN(returnPrice) || quantity <= 0) { alert('بيانات ناقصة'); return; }
const product = products.find(p => p.id === productId);
if (!product) { alert('منتج غير موجود'); return; }
product.count += quantity;
const refund = returnPrice * quantity;
addTreasuryTransaction('out', refund, `مردود مبيعات: ${product.title}`, 'الخزينة', 'العميل', true);
salesReturns.push({ id: Date.now(), productId: product.id, productName: product.title, productCode: product.productCode, unit: product.unit, returnPrice, quantity, date: new Date().toLocaleDateString('ar-EG') });
saveData();
renderAll();
renderTreasury();
updateDashboardCharts();
alert(`تم الإرجاع وخصم ${refund.toFixed(2)} من الخزينة`);
}
// حفظ مردودات المشتريات
function savePurchaseReturn() {
const productId = parseInt(document.getElementById('returnPurchaseProductSelect').value);
const returnPrice = parseFloat(document.getElementById('returnPurchasePrice').value);
const quantity = parseFloat(document.getElementById('returnPurchaseQuantity').value) || 0;
if (!productId || isNaN(returnPrice) || quantity <= 0) { alert('بيانات ناقصة'); return; }
const product = products.find(p => p.id === productId);
if (!product || quantity > product.count) { alert('كمية غير متاحة'); return; }
product.count -= quantity;
const refund = returnPrice * quantity;
addTreasuryTransaction('in', refund, `مردود مشتريات: ${product.title}`, 'المورد', 'الخزينة', true);
purchaseReturns.push({ id: Date.now(), productId: product.id, productName: product.title, productCode: product.productCode, unit: product.unit, returnPrice, quantity, date: new Date().toLocaleDateString('ar-EG') });
saveData();
renderAll();
renderTreasury();
updateDashboardCharts();
alert(`تم الإرجاع وإضافة ${refund.toFixed(2)} للخزينة`);
}
// =========================================
// منطق الفواتير (مبيعات ومشتريات)
// =========================================
function saveInvoice() {
const customerName = document.getElementById('invoiceCustomerName').value.trim();
const customerPhone = document.getElementById('invoiceCustomerPhone').value.trim();
const productName = document.getElementById('invoiceProductNameInput').value.trim();
const productCode = document.getElementById('invoiceProductCodeDisplay').value.trim();
const salePrice = parseFloat(document.getElementById('invoiceSalePrice').value);
const quantity = parseFloat(document.getElementById('invoiceQuantity').value) || 0;
const invoiceName = document.getElementById('invoiceName').value.trim() || 'فاتورة';
if (!customerName || !customerPhone || !productName || isNaN(salePrice) || salePrice <= 0) { alert('بيانات ناقصة'); return; }
const product = products.find(p => p.title === productName && (!productCode || p.productCode === productCode));
if (!product || product.count < quantity) { alert('المنتج غير متوفر'); return; }
const total = salePrice * quantity;
product.count -= quantity;
addTreasuryTransaction('in', total, `مبيعات: ${invoiceName}`, customerName, 'الخزينة', true);
invoices.push({ id: Date.now(), invoiceName, customerName, customerPhone, productId: product.id, productName: product.title, productCode: product.productCode, unit: product.unit, salePrice, quantity, total: parseFloat(total.toFixed(2)), date: new Date().toLocaleDateString('ar-EG') });
saveData();
renderAll();
renderTreasury();
updateDashboardCharts();
['invoiceCustomerName', 'invoiceCustomerPhone', 'invoiceProductNameInput', 'invoiceProductCodeDisplay', 'invoiceSalePrice', 'invoiceQuantity', 'invoiceName'].forEach(id => document.getElementById(id).value = '');
alert(`تم الحفظ وإضافة ${total.toFixed(2)} للخزينة`);
}
function createPurchase() {
const title = document.getElementById('purchaseTitle').value.trim();
const productCode = document.getElementById('purchaseProductCode').value.trim();
const purchasePrice = parseFloat(document.getElementById('purchasePriceInput').value);
const salePrice = parseFloat(document.getElementById('purchaseSalePriceInput').value);
const count = parseFloat(document.getElementById('purchaseCount').value) || 0;
const unit = document.getElementById('purchaseUnitInput').value.trim();
const category = document.getElementById('purchaseCategoryInput').value.trim();
if (!title || isNaN(purchasePrice) || isNaN(salePrice) || !category || count <= 0) { alert('بيانات ناقصة'); return; }
let existing = productCode ? products.find(p => p.productCode === productCode) : products.find(p => p.title === title && p.category === category);
const total = purchasePrice * count;
if (treasuryDB.balance < total) { alert(`رصيد غير كافي (${treasuryDB.balance.toFixed(2)})`); return; }
addTreasuryTransaction('out', total, `شراء: ${title}`, 'الخزينة', 'المورد', true);
let newId;
if (existing) {
existing.count += count;
existing.purchasePrice = purchasePrice;
existing.salePrice = salePrice;
if (unit) existing.unit = unit;
newId = existing.id;
} else {
newId = Date.now();
products.push({ id: newId, title, productCode, salePrice, purchasePrice, unit: unit || 'قطعة', count, category, createdAt: new Date().toLocaleDateString('ar-EG') });
}
purchases.push({ id: Date.now(), productId: newId, title, productCode, category, unit: unit || 'قطعة', purchasePrice, salePrice, count, total: parseFloat(total.toFixed(2)), date: new Date().toLocaleDateString('ar-EG') });
saveData();
renderAll();
renderTreasury();
updateDashboardCharts();
['purchaseTitle', 'purchaseProductCode', 'purchasePriceInput', 'purchaseSalePriceInput', 'purchaseCount', 'purchaseUnitInput', 'purchaseCategoryInput'].forEach(id => document.getElementById(id).value = '');
alert(`تم الشراء وخصم ${total.toFixed(2)} من الخزينة`);
}
// =========================================
// منطق الموظفين
// =========================================
function saveEmployee() {
const name = document.getElementById('empName').value.trim();
const nationalId = document.getElementById('empNationalId').value.trim();
const phone = document.getElementById('empPhone').value.trim();
const job = document.getElementById('empJob').value.trim();
const salary = parseFloat(document.getElementById('empSalary').value) || 0;
const incentives = parseFloat(document.getElementById('empIncentives').value) || 0;
const allowances = parseFloat(document.getElementById('empAllowances').value) || 0;
const bonuses = parseFloat(document.getElementById('empBonuses').value) || 0;
if (!name || !nationalId || !phone || !job) { alert('بيانات ناقصة'); return; }
const netSalary = salary + incentives + allowances + bonuses;
if (editingEmployeeId) {
const empIndex = employees.findIndex(e => e.id === editingEmployeeId);
if (empIndex !== -1) {
employees[empIndex] = { ...employees[empIndex], name, nationalId, phone, job, salary, incentives, allowances, bonuses, netSalary };
alert(`تم تحديث بيانات الموظف: ${name}`);
}
editingEmployeeId = null;
resetEmployeeForm();
} else {
employees.push({ id: Date.now(), name, nationalId, phone, job, salary, incentives, allowances, bonuses, netSalary, createdAt: new Date().toLocaleDateString('ar-EG') });
alert(`تم إضافة الموظف: ${name}`);
}
saveData();
renderEmployees();
renderDashboardStats();
updateDashboardCharts();
}
function editEmployee(id) {
const emp = employees.find(e => e.id === id);
if (!emp) return;
document.getElementById('empName').value = emp.name;
document.getElementById('empNationalId').value = emp.nationalId;
document.getElementById('empPhone').value = emp.phone;
document.getElementById('empJob').value = emp.job;
document.getElementById('empSalary').value = emp.salary;
document.getElementById('empIncentives').value = emp.incentives || 0;
document.getElementById('empAllowances').value = emp.allowances || 0;
document.getElementById('empBonuses').value = emp.bonuses || 0;
editingEmployeeId = id;
document.getElementById('employeeFormTitle').innerHTML = '<i class="fas fa-user-edit"></i> تعديل بيانات الموظف';
document.getElementById('saveEmployeeBtnText').textContent = 'تحديث البيانات';
document.getElementById('saveEmployeeBtn').classList.add('btn-warning');
document.getElementById('cancelEditBtn').style.display = 'block';
document.querySelector('#employees .form-container').scrollIntoView({ behavior: 'smooth' });
}
function deleteEmployee(id) {
const emp = employees.find(e => e.id === id);
if (!emp) return;
if (confirm(`هل أنت متأكد من حذف الموظف "${emp.name}"؟ (سجلات الرواتب المدفوعة ستبقى محفوظة في الإحصائيات)`)) {
employees = employees.filter(e => e.id !== id);
// تم إزالة كود حذف سجلات الحضور للحفاظ على بيانات الرواتب المدفوعة في الشاشة الرئيسية
// Object.keys(attendanceDB).forEach(key => { if (key.startsWith(`${id}_`)) { delete attendanceDB[key]; } });
saveData();
renderEmployees();
renderDashboardStats();
updateDashboardCharts();
alert(`تم حذف الموظف: ${emp.name}`);
}
}
function resetEmployeeForm() {
editingEmployeeId = null;
document.getElementById('empName').value = '';
document.getElementById('empNationalId').value = '';
document.getElementById('empPhone').value = '';
document.getElementById('empJob').value = '';
document.getElementById('empSalary').value = '';
document.getElementById('empIncentives').value = '';
document.getElementById('empAllowances').value = '';
document.getElementById('empBonuses').value = '';
document.getElementById('employeeFormTitle').innerHTML = '<i class="fas fa-user-plus"></i> إضافة موظف';
document.getElementById('saveEmployeeBtnText').textContent = 'حفظ الموظف';
document.getElementById('saveEmployeeBtn').classList.remove('btn-warning');
document.getElementById('cancelEditBtn').style.display = 'none';
}
function renderEmployees() {
const tbody = document.getElementById('employeesList');
tbody.innerHTML = '';
employees.forEach((emp, idx) => {
tbody.innerHTML += `<tr>
<td>${idx + 1}</td><td>${emp.name}</td><td>${emp.nationalId}</td><td>${emp.phone}</td><td>${emp.job}</td>
<td><span class="price">${emp.netSalary.toFixed(2)}</span></td>
<td class="actions-cell">
<button class="action-btn btn-edit" onclick="editEmployee(${emp.id})" title="تعديل"><i class="fas fa-edit"></i></button>
<button class="action-btn btn-delete" onclick="deleteEmployee(${emp.id})" title="حذف"><i class="fas fa-trash"></i></button>
</td></tr>`;
});
}
document.getElementById('cancelEditBtn').addEventListener('click', resetEmployeeForm);
// =========================================
// دوال العرض (Rendering)
// =========================================
function renderInventory() {
const tbody = document.getElementById('inventoryList');
tbody.innerHTML = '';
products.forEach(p => {
tbody.innerHTML += `<tr><td>${p.productCode || p.id}</td><td>${p.title}</td><td>${p.unit || 'قطعة'}</td>
<td>${p.purchasePrice.toFixed(2)}</td><td>${p.salePrice.toFixed(2)}</td><td>${p.count}</td>
<td>${(p.purchasePrice * p.count).toFixed(2)}</td></tr>`;
});
}
function renderSales() {
const tbody = document.getElementById('salesList');
tbody.innerHTML = '';
invoices.forEach((inv, idx) => {
tbody.innerHTML += `<tr><td>${idx + 1}</td><td>${inv.invoiceName}</td><td>${inv.customerName}</td><td>${inv.customerPhone}</td>
<td>${inv.productName}</td><td>${inv.productCode || '—'}</td><td>${inv.unit || '—'}</td>
<td>${inv.quantity}</td><td><span class="price">${inv.total.toFixed(2)}</span></td><td>${inv.date}</td></tr>`;
});
}
function deleteInvoice(idx) {
if (confirm('حذف الفاتورة؟ (ملاحظة: المال المدفوع سيبقى في الخزينة)')) {
const inv = invoices[idx];
const p = products.find(x => x.id === inv.productId);
if (p) p.count += inv.quantity;
// تم حذف سطر خصم المال من الخزينة للحفاظ على الحقوق المالية
// addTreasuryTransaction('out', inv.total, `حذف فاتورة: ${inv.invoiceName}`, 'الخزينة', inv.customerName, true);
invoices.splice(idx, 1);
saveData();
renderAll();
renderTreasury();
updateDashboardCharts();
}
}
function renderPurchases() {
const tbody = document.getElementById('purchasesList');
tbody.innerHTML = '';
purchases.forEach((pur, idx) => {
tbody.innerHTML += `<tr><td>${idx + 1}</td><td>${pur.title}</td><td>${pur.productCode || '—'}</td>
<td>${pur.unit || '—'}</td><td>${pur.category}</td><td>${pur.purchasePrice.toFixed(2)}</td>
<td>${pur.salePrice.toFixed(2)}</td><td>${pur.count}</td><td><span class="price">${pur.total.toFixed(2)}</span></td><td>${pur.date}</td></tr>`;
});
document.getElementById('purTotalPreview').innerText = ((parseFloat(document.getElementById('purchaseCount').value) || 0) * (parseFloat(document.getElementById('purchasePriceInput').value) || 0)).toFixed(2);
}
function deletePurchase(idx) {
if (confirm('حذف فاتورة المشتريات؟ (ملاحظة: المال المدفوع سيبقى مسجلاً في الخزينة)')) {
const pur = purchases[idx];
const p = products.find(x => x.id === pur.productId);
if (p) { p.count -= pur.count; if (p.count <= 0) products = products.filter(x => x.id !== pur.productId); }
// تم حذف سطر إضافة المال للخزينة للحفاظ على سجل المصروفات
// addTreasuryTransaction('in', pur.total, `حذف مشتريات: ${pur.title}`, 'المورد', 'الخزينة', true);
purchases.splice(idx, 1);
saveData();
renderAll();
renderTreasury();
loadReturnProducts();
updateDashboardCharts();
}
}
function renderSalesReturns() {
const tbody = document.getElementById('salesReturnsList');
tbody.innerHTML = '';
salesReturns.forEach((ret, idx) => {
tbody.innerHTML += `<tr><td>${idx + 1}</td><td>${ret.productName}</td><td>${ret.productCode || '—'}</td>
<td>${ret.unit || '—'}</td><td>${ret.returnPrice.toFixed(2)}</td><td>${ret.quantity}</td><td>${ret.date}</td></tr>`;
});
}
function renderPurchaseReturns() {
const tbody = document.getElementById('purchaseReturnsList');
tbody.innerHTML = '';
purchaseReturns.forEach((ret, idx) => {
tbody.innerHTML += `<tr><td>${idx + 1}</td><td>${ret.productName}</td><td>${ret.productCode || '—'}</td>
<td>${ret.unit || '—'}</td><td>${ret.returnPrice.toFixed(2)}</td><td>${ret.quantity}</td><td>${ret.date}</td></tr>`;
});
}
function renderDashboardStats() {
const totalSales = invoices.reduce((s, i) => s + i.total, 0);
const totalSalesReturns = salesReturns.reduce((s, r) => s + r.returnPrice * r.quantity, 0);
const netSales = totalSales - totalSalesReturns;
const totalPurchases = purchases.reduce((s, p) => s + p.total, 0);
const totalPurchaseReturns = purchaseReturns.reduce((s, r) => s + r.returnPrice * r.quantity, 0);
const netPurchases = totalPurchases - totalPurchaseReturns;
let totalPaidSalaries = 0;
Object.values(attendanceDB).forEach(r => { if (r.paid) totalPaidSalaries += r.finalSalary; });
const totalProfit = netSales - netPurchases;
const netProfit = totalProfit - totalPaidSalaries;
document.getElementById('totalSales').textContent = netSales.toFixed(2);
document.getElementById('totalPurchases').textContent = netPurchases.toFixed(2);
document.getElementById('totalSalaries').textContent = totalPaidSalaries.toFixed(2);
document.getElementById('totalProfit').textContent = totalProfit.toFixed(2);
document.getElementById('netProfit').textContent = netProfit.toFixed(2);
document.getElementById('dashTreasury').textContent = treasuryDB.balance.toFixed(2);
}
function renderAll() {
renderDashboardStats();
renderSales();
renderSalesReturns();
renderPurchases();
renderPurchaseReturns();
renderInventory();
renderEmployees();
loadReturnProducts();
}
function saveData() {
localStorage.setItem('erp_products', JSON.stringify(products));
localStorage.setItem('erp_deleted', JSON.stringify(deletedProducts));
localStorage.setItem('erp_invoices', JSON.stringify(invoices));
localStorage.setItem('erp_purchases', JSON.stringify(purchases));
localStorage.setItem('erp_sales_returns', JSON.stringify(salesReturns));
localStorage.setItem('erp_purchase_returns', JSON.stringify(purchaseReturns));
localStorage.setItem('erp_employees', JSON.stringify(employees));
localStorage.setItem('erp_attendance', JSON.stringify(attendanceDB));
localStorage.setItem('erp_treasury', JSON.stringify(treasuryDB));
}
// =========================================
// الرسوم البيانية (Charts)
// =========================================
function updateDashboardCharts() {
const totalSales = invoices.reduce((s, i) => s + i.total, 0);
const totalPurchases = purchases.reduce((s, p) => s + p.total, 0);
let totalPaidSalaries = 0;
Object.values(attendanceDB).forEach(r => { if (r.paid) totalPaidSalaries += r.finalSalary; });
const totalProfit = totalSales - totalPurchases;
const netProfit = totalProfit - totalPaidSalaries;
const ctx1 = document.getElementById('mainStatsDoughnutChart').getContext('2d');
if (charts.doughnut1) charts.doughnut1.destroy();
const allValues = [treasuryDB.balance, totalSales, totalPurchases, totalPaidSalaries, totalProfit, netProfit].filter(v => v > 0);
const allLabels = ['الخزينة', 'المبيعات', 'المشتريات', 'المرتبات', 'الربح الكلي', 'الربح الصافي'].filter((_, i) => [treasuryDB.balance, totalSales, totalPurchases, totalPaidSalaries, totalProfit, netProfit][i] > 0);
charts.doughnut1 = new Chart(ctx1, {
type: 'doughnut',
data: { labels: allLabels, datasets: [{ data: allValues, backgroundColor: ['#f59e0b', '#22c55e', '#ef4444', '#0ea5e9', '#10b981', '#f59e0b'], borderWidth: 0, hoverOffset: 10 }] },
options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 10, font: { size: 11 } } } }, cutout: '55%' }
});
const ctx2 = document.getElementById('mainStatsBarChart').getContext('2d');
if (charts.bar1) charts.bar1.destroy();
charts.bar1 = new Chart(ctx2, {
type: 'bar',
data: { labels: ['الخزينة', 'المبيعات', 'المشتريات', 'المرتبات', 'الربح الكلي', 'الربح الصافي'], datasets: [{ label: 'الإحصائيات', data: [treasuryDB.balance, totalSales, totalPurchases, totalPaidSalaries, totalProfit, netProfit], backgroundColor: ['#f59e0b', '#22c55e', '#ef4444', '#0ea5e9', '#10b981', '#f59e0b'], borderRadius: 8, borderWidth: 0 }] },
options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } }, x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { size: 10 } } } } }
});
const ctx3 = document.getElementById('financeChart').getContext('2d');
if (charts.finance) charts.finance.destroy();
charts.finance = new Chart(ctx3, {
type: 'bar',
data: { labels: ['المبيعات', 'المشتريات', 'صافي الربح'], datasets: [{ label: 'الأداء المالي', data: [totalSales, totalPurchases, netProfit], backgroundColor: ['#22c55e', '#ef4444', '#0ea5e9'], borderRadius: 8 }] },
options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } }, x: { grid: { display: false }, ticks: { color: '#94a3b8' } } } }
});
const ctx4 = document.getElementById('treasuryChart').getContext('2d');
if (charts.treasury) charts.treasury.destroy();
const treasuryIn = treasuryDB.transactions.filter(t => t.type === 'وارد').reduce((s, t) => s + t.amount, 0);
const treasuryOut = treasuryDB.transactions.filter(t => t.type === 'صادر').reduce((s, t) => s + t.amount, 0);
charts.treasury = new Chart(ctx4, {
type: 'doughnut',
data: { labels: ['وارد', 'صادر', 'الرصيد'], datasets: [{ data: [treasuryIn, treasuryOut, treasuryDB.balance], backgroundColor: ['#10b981', '#ef4444', '#f59e0b'], borderWidth: 0, hoverOffset: 10 }] },
options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8' } } }, cutout: '55%' }
});
}
// =========================================
// أدوات إضافية (طباعة، بحث، استعلام، تصدير)
// =========================================
function printCurrentSection() { window.print(); }
function sumByName() {
const searchTerm = prompt('أدخل اسم المنتج للبحث:');
if (!searchTerm) return;
const term = searchTerm.trim().toLowerCase();
let results = [];
let msg = '';
if (currentSection === 'sales') {
results = invoices.filter(inv => inv.productName.toLowerCase().includes(term));
if (results.length === 0) { alert('لا توجد نتائج'); return; }
const totalQty = results.reduce((s, i) => s + i.quantity, 0);
const totalAmount = results.reduce((s, i) => s + i.total, 0);
msg = `نتائج البحث في المبيعات عن: "${searchTerm}"
عدد الفواتير: ${results.length}
إجمالي الكمية: ${totalQty}
إجمالي المبلغ: ${totalAmount.toFixed(2)}`;
} else if (currentSection === 'purchases') {
results = purchases.filter(p => p.title.toLowerCase().includes(term));
if (results.length === 0) { alert('لا توجد نتائج'); return; }
const totalQty = results.reduce((s, p) => s + p.count, 0);
const totalAmount = results.reduce((s, p) => s + p.total, 0);
msg = `نتائج البحث في المشتريات عن: "${searchTerm}"
عدد الفواتير: ${results.length}
إجمالي الكمية: ${totalQty}
إجمالي المبلغ: ${totalAmount.toFixed(2)}`;
} else if (currentSection === 'inventory') {
results = products.filter(p => p.title.toLowerCase().includes(term));
if (results.length === 0) { alert('لا توجد نتائج'); return; }
const totalQty = results.reduce((s, p) => s + p.count, 0);
msg = `نتائج البحث في المخزون عن: "${searchTerm}"
عدد المنتجات: ${results.length}
إجمالي الكمية: ${totalQty}`;
} else { alert('هذه الميزة متاحة في: المبيعات، المشتريات، المخزون'); return; }
alert(msg);
}
function sumByCategory() {
const searchTerm = prompt('أدخل اسم الفئة للبحث:');
if (!searchTerm) return;
const term = searchTerm.trim().toLowerCase();
let results = [];
let msg = '';
if (currentSection === 'purchases') {
results = purchases.filter(p => p.category && p.category.toLowerCase().includes(term));
if (results.length === 0) { alert('لا توجد نتائج'); return; }
const totalQty = results.reduce((s, p) => s + p.count, 0);
const totalAmount = results.reduce((s, p) => s + p.total, 0);
msg = `نتائج البحث في المشتريات عن الفئة: "${searchTerm}"
عدد الفواتير: ${results.length}
إجمالي الكمية: ${totalQty}
إجمالي المبلغ: ${totalAmount.toFixed(2)}`;
} else if (currentSection === 'inventory') {
results = products.filter(p => p.category && p.category.toLowerCase().includes(term));
if (results.length === 0) { alert('لا توجد نتائج'); return; }
const totalQty = results.reduce((s, p) => s + p.count, 0);
const totalValue = results.reduce((s, p) => s + p.purchasePrice * p.count, 0);
msg = `نتائج البحث في المخزون عن الفئة: "${searchTerm}"
عدد المنتجات: ${results.length}
إجمالي الكمية: ${totalQty}
القيمة: ${totalValue.toFixed(2)}`;
} else { alert('هذه الميزة متاحة في: المشتريات، المخزون'); return; }
alert(msg);
}
function openInquiryModal() {
document.getElementById('inquiryModal').classList.add('active');
document.querySelectorAll('.inquiry-form').forEach(f => f.classList.remove('active'));
document.getElementById('inquiryResult').classList.remove('active');
document.getElementById('inquiryFormTreasury').classList.add('active');
}
function closeInquiryModal() { document.getElementById('inquiryModal').classList.remove('active'); }
function showInquiryForm(type) {
document.querySelectorAll('.inquiry-form').forEach(f => f.classList.remove('active'));
document.getElementById('inquiryResult').classList.remove('active');
document.getElementById(`inquiryForm${type.charAt(0).toUpperCase() + type.slice(1)}`).classList.add('active');
}
function executeEmployeeInquiry() {
const name = document.getElementById('inquiryEmpName').value.trim().toLowerCase();
const month = parseInt(document.getElementById('inquiryEmpMonth').value);
const year = parseInt(document.getElementById('inquiryEmpYear').value) || new Date().getFullYear();
if (!name) { alert('أدخل اسم الموظف'); return; }
const emp = employees.find(e => e.name.toLowerCase().includes(name));
if (!emp) { document.getElementById('inquiryResult').innerHTML = '<p>لم يتم العثور على الموظف</p>'; document.getElementById('inquiryResult').classList.add('active'); return; }
const key = `${emp.id}_${year}_${month - 1}`;
const record = attendanceDB[key] || { days: [], deduction: 0, paid: false, finalSalary: 0 };
const daysInMonth = getDaysInMonth(year, month - 1);
let presentCount = 0, absentCount = 0;
for (let i = 1; i <= daysInMonth; i++) { if (record.days[i] === 'present') presentCount++; if (record.days[i] === 'absent') absentCount++; }
const result = `<p><strong>اسم الموظف:</strong> ${emp.name}</p><p><strong>الرقم القومي:</strong> ${emp.nationalId}</p><p><strong>الوظيفة:</strong> ${emp.job}</p><p><strong>المرتب الأساسي:</strong> ${emp.salary.toFixed(2)} ج.م</p><p><strong>أيام الحضور:</strong> <span style="color:var(--success)">${presentCount}</span></p><p><strong>أيام الغياب:</strong> <span style="color:var(--danger)">${absentCount}</span></p><p><strong>الخصم:</strong> ${record.deduction.toFixed(2)} ج.م</p><p><strong>حالة الراتب:</strong> ${record.paid ? 'تم الصرف' : 'لم يُصرف'}</p><p><strong>الصافي المستحق:</strong> ${record.paid ? record.finalSalary.toFixed(2) : 'غير محسوب'} ج.م</p>`;
document.getElementById('inquiryResult').innerHTML = result;
document.getElementById('inquiryResult').classList.add('active');
}
function executeClientInquiry() {
const name = document.getElementById('inquiryClientName').value.trim().toLowerCase();
if (!name) { alert('أدخل اسم العميل'); return; }
const clientInvoices = invoices.filter(inv => inv.customerName.toLowerCase().includes(name));
if (clientInvoices.length === 0) { document.getElementById('inquiryResult').innerHTML = '<p>لم يتم العثور على هذا العميل</p>'; document.getElementById('inquiryResult').classList.add('active'); return; }
const totalAmount = clientInvoices.reduce((s, i) => s + i.total, 0);
const totalQty = clientInvoices.reduce((s, i) => s + i.quantity, 0);
const phone = clientInvoices[0].customerPhone;
const result = `<p><strong>اسم العميل:</strong> ${clientInvoices[0].customerName}</p><p><strong>رقم الهاتف:</strong> ${phone}</p><p><strong>عدد الفواتير:</strong> ${clientInvoices.length}</p><p><strong>إجمالي الكميات:</strong> ${totalQty}</p><p><strong>إجمالي المبالغ:</strong> ${totalAmount.toFixed(2)} ج.م</p>`;
document.getElementById('inquiryResult').innerHTML = result;
document.getElementById('inquiryResult').classList.add('active');
}
function executeProductInquiry() {
const name = document.getElementById('inquiryProductName').value.trim().toLowerCase();
if (!name) { alert('أدخل اسم المنتج أو الكود'); return; }
const matchingProducts = products.filter(p => p.title.toLowerCase().includes(name) || (p.productCode && p.productCode.toLowerCase().includes(name)));
if (matchingProducts.length === 0) { document.getElementById('inquiryResult').innerHTML = '<p>لم يتم العثور على هذا المنتج</p>'; document.getElementById('inquiryResult').classList.add('active'); return; }
let result = '';
matchingProducts.forEach(p => {
const soldQty = invoices.filter(i => i.productId === p.id).reduce((s, i) => s + i.quantity, 0);
result += `<p><strong>المنتج:</strong> ${p.title}</p><p><strong>الكود:</strong> ${p.productCode || '—'}</p><p><strong>الفئة:</strong> ${p.category || '—'}</p><p><strong>الكمية المتاحة:</strong> ${p.count}</p><p><strong>سعر الشراء:</strong> ${p.purchasePrice.toFixed(2)} ج.م</p><p><strong>سعر البيع:</strong> ${p.salePrice.toFixed(2)} ج.م</p><p><strong>الكمية المباعة:</strong> ${soldQty}</p><hr style="border-color:var(--border);margin:10px 0;">`;
});
document.getElementById('inquiryResult').innerHTML = result;
document.getElementById('inquiryResult').classList.add('active');
}
function executeTreasuryInquiry() {
const income = treasuryDB.transactions.filter(t => t.type === 'وارد').reduce((s, t) => s + t.amount, 0);
const expense = treasuryDB.transactions.filter(t => t.type === 'صادر').reduce((s, t) => s + t.amount, 0);
let result = `
<div style="display:grid; grid-template-columns:repeat(3,1fr); gap:15px; margin-bottom:20px;">
<div style="background:rgba(245,158,11,0.1); padding:15px; border-radius:10px; text-align:center; border:1px solid var(--treasury);">
<p style="color:var(--text-muted); font-size:12px; margin-bottom:5px;">الرصيد الحالي</p>
<span style="font-size:24px; font-weight:bold; color:var(--treasury);">${treasuryDB.balance.toFixed(2)} ج.م</span>
</div>
<div style="background:rgba(16,185,129,0.1); padding:15px; border-radius:10px; text-align:center; border:1px solid var(--income);">
<p style="color:var(--text-muted); font-size:12px; margin-bottom:5px;">إجمالي الوارد</p>
<span style="font-size:24px; font-weight:bold; color:var(--income);">${income.toFixed(2)} ج.م</span>
</div>
<div style="background:rgba(239,68,68,0.1); padding:15px; border-radius:10px; text-align:center; border:1px solid var(--expense);">
<p style="color:var(--text-muted); font-size:12px; margin-bottom:5px;">إجمالي الصادر</p>
<span style="font-size:24px; font-weight:bold; color:var(--expense);">${expense.toFixed(2)} ج.م</span>
</div>
</div>
<h4 style="color:var(--accent); margin-bottom:15px;"><i class="fas fa-history"></i> سجل جميع الحركات:</h4>
`;
if (treasuryDB.transactions.length > 0) {
result += `<table class="inquiry-table"><thead><tr><th>التاريخ</th><th>النوع</th><th>البيان</th><th>المسلم</th><th>المستلم</th><th>المبلغ</th><th>الرصيد</th></tr></thead><tbody>`;
treasuryDB.transactions.forEach(t => {
const color = t.type === 'وارد' ? 'var(--income)' : 'var(--expense)';
const sign = t.type === 'وارد' ? '+' : '-';
result += `<tr><td>${t.date}</td><td style="color:${color}; font-weight:bold;">${t.type}</td><td>${t.desc}</td><td>${t.payer}</td><td>${t.receiver}</td><td style="color:${color}; font-weight:bold;">${sign}${t.amount.toFixed(2)}</td><td>${t.balance.toFixed(2)}</td></tr>`;
});
result += `</tbody></table>`;
} else { result += `<p style="text-align:center; color:var(--text-muted); padding:20px;">لا توجد حركات في الخزينة</p>`; }
document.getElementById('inquiryResult').innerHTML = result;
document.getElementById('inquiryResult').classList.add('active');
}
function executeInvoiceInquiry() {
const name = document.getElementById('inquiryInvoiceName').value.trim().toLowerCase();
if (!name) { alert('أدخل اسم الفاتورة أو العميل'); return; }
const matchingInvoices = invoices.filter(inv => inv.invoiceName.toLowerCase().includes(name) || inv.customerName.toLowerCase().includes(name));
if (matchingInvoices.length === 0) { document.getElementById('inquiryResult').innerHTML = '<p>لم يتم العثور على فواتير</p>'; document.getElementById('inquiryResult').classList.add('active'); return; }
let result = '';
let totalAll = 0;
matchingInvoices.forEach((inv, idx) => {
totalAll += inv.total;
result += `<p><strong>فاتورة #${idx + 1}:</strong> ${inv.invoiceName}</p><p>العميل: ${inv.customerName} | الهاتف: ${inv.customerPhone}</p><p>المنتج: ${inv.productName} | الكمية: ${inv.quantity}</p><p>الإجمالي: ${inv.total.toFixed(2)} ج.م | التاريخ: ${inv.date}</p><hr style="border-color:var(--border);margin:10px 0;">`;
});
result += `<p><strong>إجمالي كل الفواتير:</strong> ${totalAll.toFixed(2)} ج.م</p>`;
document.getElementById('inquiryResult').innerHTML = result;
document.getElementById('inquiryResult').classList.add('active');
}
function exportData() {
const data = { products, invoices, purchases, salesReturns, purchaseReturns, employees, attendance: attendanceDB, treasury: treasuryDB, version: "3.0" };
const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = 'erp_backup.json';
a.click();
}
function importData(e) {
const file = e.target.files[0];
if (!file) return;
const reader = new FileReader();
reader.onload = (evt) => {
try {
const data = JSON.parse(evt.target.result);
if (data.products) products = data.products;
if (data.invoices) invoices = data.invoices;
if (data.purchases) purchases = data.purchases;
if (data.salesReturns) salesReturns = data.salesReturns;
if (data.purchaseReturns) purchaseReturns = data.purchaseReturns;
if (data.employees) employees = data.employees;
if (data.attendance) attendanceDB = data.attendance;
if (data.treasury) treasuryDB = data.treasury;
saveData();
alert('تم الاستيراد بنجاح');
renderLoginUI();
} catch (err) { alert('خطأ في الملف'); }
};
reader.readAsText(file);
}
// =========================================
// ربط الأحداث (Event Listeners)
// =========================================
document.getElementById('createPurchaseBtn').addEventListener('click', createPurchase);
document.getElementById('savePurchaseReturnBtn').addEventListener('click', savePurchaseReturn);
document.getElementById('saveInvoiceBtn').addEventListener('click', saveInvoice);
document.getElementById('saveSalesReturnBtn').addEventListener('click', saveSalesReturn);
document.getElementById('saveEmployeeBtn').addEventListener('click', saveEmployee);
document.getElementById('clearDataBtn').addEventListener('click', () => { if (confirm('مسح كل البيانات؟')) { localStorage.clear(); location.reload(); } });
document.getElementById('printCurrentBtn').addEventListener('click', printCurrentSection);
document.getElementById('sumByNameBtn').addEventListener('click', sumByName);
document.getElementById('sumByCategoryBtn').addEventListener('click', sumByCategory);
document.getElementById('inquiryBtn').addEventListener('click', openInquiryModal);
document.getElementById('exportDataBtn').addEventListener('click', exportData);
document.getElementById('importDataBtn').addEventListener('click', () => document.getElementById('importFile').click());
document.getElementById('importFile').addEventListener('change', importData);
document.getElementById('purchaseCount').addEventListener('input', () => { document.getElementById('purTotalPreview').innerText = ((parseFloat(document.getElementById('purchaseCount').value) || 0) * (parseFloat(document.getElementById('purchasePriceInput').value) || 0)).toFixed(2); });
document.getElementById('purchasePriceInput').addEventListener('input', () => { document.getElementById('purTotalPreview').innerText = ((parseFloat(document.getElementById('purchaseCount').value) || 0) * (parseFloat(document.getElementById('purchasePriceInput').value) || 0)).toFixed(2); });
document.getElementById('inquiryModal').addEventListener('click', e => { if (e.target.id === 'inquiryModal') closeInquiryModal(); });
// تشغيل واجهة التسجيل عند التحميل
renderLoginUI();
