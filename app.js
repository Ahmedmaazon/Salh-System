// ==========================================
// Initialization & Globals
// ==========================================

// --- Automatic Reset & Dummy Data Loader ---
if (!localStorage.getItem('dummyDataInjected_v5')) {
    localStorage.removeItem('appData');
    localStorage.setItem('dummyDataInjected_v5', 'true');
    location.reload();
}
// -------------------------------------------

let cachedArabicFont = null;


function getEmptyState() {
    return {
        inventory: {
            'حديد خام': { type: 'raw', unit: 'كيلو', qty: 0, avgCost: 0 },
            'مياه نار': { type: 'raw', unit: 'لتر', qty: 0, avgCost: 0 },
            'نيترون': { type: 'raw', unit: 'لتر', qty: 0, avgCost: 0 },
            'جنزارة': { type: 'raw', unit: 'كيلو', qty: 0, avgCost: 0 },
            'بطاس': { type: 'raw', unit: 'كيلو', qty: 0, avgCost: 0 },
            'منتج تام جاهز': { type: 'finished', unit: 'كيلو', qty: 0, avgCost: 0 }
        },      
        customers: {},      
        suppliers: {},      
        workers: {},        
        treasuries: { 'كاش': 0, 'شيكات': 0, 'محفظة إلكترونية': 0 },        
        salesProfit: 0,
        totalExpenses: 0,
        logs: {
            sales: [],
            purchases: [],
            manufacturing: [],
            treasury: [], 
            accounts: []  
        },
        settings: {
            apiUrl: ""
        },
        syncQueue: []
    };
}

let state = JSON.parse(localStorage.getItem('appData')) || getEmptyState();

function validateState() {
    if(!state.logs) {
        state = getEmptyState();
    }
    if(state.totalExpenses === undefined || isNaN(state.totalExpenses) || state.totalExpenses === null) {
        state.totalExpenses = state.logs.treasury.filter(t => t.desc.includes('مصروف')).reduce((sum, t) => sum + t.amount, 0);
    }
    // Migrate old treasury format
    if(!state.treasuries) {
        state.treasuries = { 'كاش': state.treasury || 0, 'شيكات': 0, 'محفظة إلكترونية': 0 };
        delete state.treasury;
    }
    // Sync queue might be undefined if pulled from an old state dump
    if(!state.syncQueue) state.syncQueue = [];
}

validateState();

// --- Inject Dummy Data for Testing ---
if (Object.keys(state.inventory).length === 0) {
    const today = new Date().toLocaleString('en-GB');
    
    // Inventory
    state.inventory = {
        'حديد خام': { type: 'raw', unit: 'كيلو', qty: 50000, avgCost: 20 },
        'مياه نار': { type: 'raw', unit: 'لتر', qty: 1000, avgCost: 2.5 },
        'نيترون': { type: 'raw', unit: 'لتر', qty: 500, avgCost: 60 },
        'جنزارة': { type: 'raw', unit: 'كيلو', qty: 200, avgCost: 180 },
        'بطاس': { type: 'raw', unit: 'كيلو', qty: 100, avgCost: 65 },
        'منتج تام جاهز': { type: 'finished', unit: 'كيلو', qty: 20000, avgCost: 45 }
    };
    
    // Entities
    state.customers = { 'عميل نقدي': 0, 'شركة الحمد للتجارة': 5000, 'معرض النور': 0 };
    state.suppliers = { 'مورد الحديد والصاج': 10000, 'مورد الكيماويات': 0 };
    state.workers = { 'محمود': 1200, 'أحمد': 1200, 'سيد': 0 };
    
    // Treasury & Totals
    state.treasuries = { 'كاش': 85000, 'شيكات': 0, 'محفظة إلكترونية': 0 };
    state.salesProfit = 3000;
    state.totalExpenses = 500;
    
    // Logs - Purchases
    state.logs.purchases.push({
        type: 'Purchases', id: 'ID_pur1', date: today, partyName: 'مورد الحديد والصاج',
        items: 'حديد خام(20) مياه نار(500) نيترون(200) ',
        total: 45000, paid: 35000, remaining: 10000
    });
    
    // Logs - Manufacturing
    state.logs.manufacturing.push({
        type: 'Manufacturing', id: 'ID_mfg1', date: today, productName: 'منتج تام جاهز', productQty: 10,
        materials: 'حديد خام(10.1) مياه نار(900) نيترون(60) جنزارة(60) بطاس(20) ',
        totalWages: 1200, electricity: 4000
    });
    
    // Logs - Sales
    state.logs.sales.push({
        type: 'Sales', id: 'ID_sal1', date: today, partyName: 'شركة الحمد للتجارة',
        items: 'منتج تام جاهز(5) ',
        total: 25000, paid: 20000, remaining: 5000
    });
    
    // Logs - Treasury
    state.logs.treasury.push(
        { type: 'Treasury', id: 'ID_t1', date: today, desc: 'رصيد افتتاحي رأس المال', direction: 'داخل', amount: 140500 },
        { type: 'Treasury', id: 'ID_t2', date: today, desc: 'سداد لمورد: مورد الحديد والصاج', direction: 'خارج', amount: 35000 },
        { type: 'Treasury', id: 'ID_t3', date: today, desc: 'تحصيل من عميل: شركة الحمد للتجارة', direction: 'داخل', amount: 20000 },
        { type: 'Treasury', id: 'ID_t4', date: today, desc: 'مصروف: شحن وبنزين سيارة', direction: 'خارج', amount: 500 }
    );
    
    // Logs - Accounts (Ledgers)
    state.logs.accounts.push(
        { type: 'Accounts', id: 'ID_a1', date: today, entityType: 'supplier', entityName: 'مورد الحديد والصاج', desc: 'فاتورة شراء رقم ID_pur1', debit: 0, credit: 45000 },
        { type: 'Accounts', id: 'ID_a2', date: today, entityType: 'supplier', entityName: 'مورد الحديد والصاج', desc: 'دفعة نقدية للفاتورة', debit: 35000, credit: 0 },
        { type: 'Accounts', id: 'ID_a3', date: today, entityType: 'customer', entityName: 'شركة الحمد للتجارة', desc: 'فاتورة بيع رقم ID_sal1', debit: 25000, credit: 0 },
        { type: 'Accounts', id: 'ID_a4', date: today, entityType: 'customer', entityName: 'شركة الحمد للتجارة', desc: 'تحصيل نقدي للفاتورة', debit: 0, credit: 20000 },
        { type: 'Accounts', id: 'ID_a5', date: today, entityType: 'worker', entityName: 'محمود', desc: 'أجر تصنيع أمر ID_mfg1', debit: 0, credit: 600 },
        { type: 'Accounts', id: 'ID_a6', date: today, entityType: 'worker', entityName: 'أحمد', desc: 'أجر تصنيع أمر ID_mfg1', debit: 0, credit: 600 }
    );
}
// -------------------------------------

localStorage.setItem('appData', JSON.stringify(state));

function saveData() {
    localStorage.setItem('appData', JSON.stringify(state));
    renderAll();
    processSyncQueue();
}

function generateId() {
    return 'ID_' + Math.random().toString(36).substr(2, 9);
}

function getCurrentDate() {
    return new Date().toLocaleString('en-GB'); // dd/mm/yyyy, hh:mm:ss
}

// ==========================================
// Google Sheets Sync Engine (CORS-Free)
// Uses hidden form+iframe for POST, JSONP script tag for GET
// Works from file://, http://, and https://
// ==========================================
let isSyncing = false;

// POST data via fetch no-cors (bypasses CORS completely and prevents iframe redirect errors)
function postToSheet(data) {
    return new Promise((resolve) => {
        if (!state.settings.apiUrl) return resolve(false);
        
        const formData = new URLSearchParams();
        formData.append('data', JSON.stringify(data));
        
        fetch(state.settings.apiUrl, {
            method: 'POST',
            mode: 'no-cors',
            body: formData
        }).then(() => {
            resolve(true);
        }).catch(err => {
            console.error("POST failed:", err);
            resolve(true); // resolve anyway to not block UI
        });
    });
}

async function processSyncQueue() {
    if (isSyncing || !state.settings.apiUrl) {
        updateSyncStatus();
        return;
    }
    
    isSyncing = true;
    updateSyncStatus();
    
    // We clear the dummy queue
    state.syncQueue = [];
    try {
        localStorage.setItem('appData', JSON.stringify(state));
    } catch (error) {
        console.error("Local sync failed:", error);
    }
    
    // Push the entire state raw, not wrapped
    try {
        await postToSheet(state);
    } catch(e) {
        console.error("Failed to push StateDump", e);
    }

    isSyncing = false;
    updateSyncStatus();
}

// Fetch from cloud via JSONP (bypasses CORS completely)
function fetchCloudState() {
    if (!state.settings.apiUrl) return Promise.resolve();
    
    // GUARD CLAUSE
    if (state.syncQueue && state.syncQueue.length > 0) {
        alert("تنبيه: لا يمكن جلب البيانات من السحابة الآن لوجود حركات مسجلة على جهازك لم يتم رفعها بعد.\nإذا قمت بالجلب الآن ستفقد حركاتك الأخيرة!\n\nيرجى التأكد من اتصال الإنترنت والانتظار حتى يظهر 'السحابة محدثة 100%'.");
        return Promise.resolve();
    }
    
    const el = document.getElementById('sync-status');
    el.innerHTML = '<i class="fas fa-sync fa-spin text-primary"></i> جاري جلب البيانات من السحابة...';
    
    return new Promise((resolve) => {
        const cbName = '__cloudCB_' + Date.now();
        
        // Set up the callback function that JSONP will call
        window[cbName] = function(cloudState) {
            delete window[cbName];
            try {
                if (cloudState && cloudState.inventory) {
                    state = cloudState;
                    validateState();
                    localStorage.setItem('appData', JSON.stringify(state));
                    renderAll();
                    el.innerHTML = '<i class="fas fa-check-circle text-accent"></i> تم تحديث البيانات بنجاح';
                } else if (cloudState && cloudState.type === 'StateDump' && cloudState.state) {
                    state = JSON.parse(cloudState.state);
                    validateState();
                    localStorage.setItem('appData', JSON.stringify(state));
                    renderAll();
                    el.innerHTML = '<i class="fas fa-check-circle text-accent"></i> تم تحديث البيانات بنجاح';
                } else {
                    el.innerHTML = '<i class="fas fa-info-circle text-accent"></i> السحابة فارغة حالياً';
                }
            } catch(err) {
                console.error("Error processing cloud data:", err);
                el.innerHTML = '<i class="fas fa-exclamation-triangle text-danger"></i> خطأ في معالجة البيانات';
            }
            setTimeout(updateSyncStatus, 2000);
            resolve();
        };
        
        // Create script tag to fetch data (JSONP - no CORS)
        const script = document.createElement('script');
        script.crossOrigin = "anonymous";
        script.src = state.settings.apiUrl + '?callback=' + cbName;
        script.onerror = function() {
            delete window[cbName];
            el.innerHTML = '<i class="fas fa-exclamation-triangle text-danger"></i> فشل الاتصال بالسحابة';
            setTimeout(updateSyncStatus, 2000);
            script.remove();
            resolve();
        };
        script.onload = function() { script.remove(); };
        document.head.appendChild(script);
    });
}

function updateSyncStatus() {
    const el = document.getElementById('sync-status');
    if(!el) return;
    if (!state.settings.apiUrl) {
        el.innerHTML = '<i class="fas fa-exclamation-triangle text-danger"></i> غير مربوط بجوجل شيت';
    } else if (isSyncing) {
        el.innerHTML = '<i class="fas fa-sync fa-spin text-primary"></i> جاري مزامنة البيانات...';
    } else if (state.syncQueue.length > 0) {
        el.innerHTML = `<i class="fas fa-clock text-accent"></i> ${state.syncQueue.length} حركات معلقة`;
    } else {
        el.innerHTML = '<i class="fas fa-check-circle text-accent"></i> السحابة محدثة 100%';
    }
}

// ==========================================
// Navigation & UI Tabs
// ==========================================
function navTo(sectionId, navElement = null, title = null) {
    document.querySelectorAll('.page-section').forEach(sec => sec.classList.add('hidden'));
    document.getElementById(sectionId).classList.remove('hidden');

    if (navElement) {
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        navElement.classList.add('active');
    }
    if (title) document.getElementById('page-title').innerText = title;
}

function switchAccountTab(tabName) {
    const section = document.getElementById('sec-accounts');
    section.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    section.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    event.target.classList.add('active');
    document.getElementById(`tab-${tabName}`).classList.remove('hidden');
}

function switchInvTab(tabName) {
    const section = document.getElementById('sec-inventory');
    section.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    section.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
    event.target.classList.add('active');
    document.getElementById(`inv-tab-${tabName}`).classList.remove('hidden');
}

// switchRepTab is defined later in the Reports section

// ==========================================
// Dynamic Rows
// ==========================================
function addPurchaseRow() {
    const container = document.getElementById('pur-items-container');
    const div = document.createElement('div');
    div.className = 'pur-item-row grid-3 mb-10';
    div.style.gap = '5px';
    div.innerHTML = `<select class="pur-mat-select" required></select><input type="number" class="pur-mat-qty" required min="0.001" step="any" placeholder="الكمية"><input type="number" class="pur-mat-cost" required min="0" step="any" placeholder="سعر الوحدة">`;
    container.appendChild(div);
    updateDropdowns();
}

function addSaleRow() {
    const container = document.getElementById('sal-items-container');
    const div = document.createElement('div');
    div.className = 'sal-item-row grid-3 mb-10';
    div.style.gap = '5px';
    div.innerHTML = `<select class="sal-mat-select" required></select><input type="number" class="sal-mat-qty" required min="0.001" step="any" placeholder="الكمية"><input type="number" class="sal-mat-price" required min="0" step="any" placeholder="سعر الوحدة">`;
    container.appendChild(div);
    updateDropdowns();
}

function addMaterialRow() {
    const container = document.getElementById('mfg-materials-container');
    const div = document.createElement('div');
    div.className = 'grid-2 mfg-material-row mb-10';
    div.innerHTML = `<div class="form-group"><select class="mfg-mat-select" required></select></div><div class="form-group"><input type="number" class="mfg-mat-qty" required min="0.001" step="any" placeholder="الكمية المسحوبة"></div>`;
    container.appendChild(div);
    updateDropdowns();
}

function addWorkerRow() {
    const container = document.getElementById('mfg-workers-container');
    const div = document.createElement('div');
    div.className = 'mfg-worker-row grid-3 mb-10';
    div.style.gap = '5px';
    div.innerHTML = `<select class="mfg-worker-select" required></select><input type="number" class="mfg-worker-qty" required min="0.001" step="any" placeholder="الكمية (كجم)"><input type="number" class="mfg-worker-price" required min="0" step="any" placeholder="سعر الكيلو">`;
    container.appendChild(div);
    updateDropdowns();
}

function calcPurchaseTotal() {
    let total = 0; 
    document.querySelectorAll('.pur-item-row').forEach(row => {
        const qty = parseFloat(row.querySelector('.pur-mat-qty').value) || 0;
        const cost = parseFloat(row.querySelector('.pur-mat-cost').value) || 0;
        total += (qty * cost);
    });
    document.getElementById('pur-total-display').innerText = total.toFixed(2);
}

function calcSaleTotal() {
    let total = 0; 
    document.querySelectorAll('.sal-item-row').forEach(row => {
        const qty = parseFloat(row.querySelector('.sal-mat-qty').value) || 0;
        const price = parseFloat(row.querySelector('.sal-mat-price').value) || 0;
        total += (qty * price);
    });
    document.getElementById('sal-total-display').innerText = total.toFixed(2);
}

document.getElementById('pur-items-container').addEventListener('input', calcPurchaseTotal);
document.getElementById('sal-items-container').addEventListener('input', calcSaleTotal);

// ==========================================
// Auto-Manufacturing Calculator
// ==========================================
function calculateAutoMfg() {
    const qtyKG = parseFloat(document.getElementById('auto-mfg-qty').value) || 0;
    const type = document.getElementById('auto-mfg-type') ? document.getElementById('auto-mfg-type').value : 'finished';
    const resultsDiv = document.getElementById('auto-mfg-results');
    
    if (qtyKG <= 0) {
        resultsDiv.innerHTML = '';
        resultsDiv.classList.add('hidden');
        return;
    }
    resultsDiv.classList.remove('hidden');
    
    const ironNeeded = qtyKG; 
    const nitricAcid = (qtyKG / 1000) * 90;
    const nitron = (qtyKG / 1000) * 6;
    const jinzara = (qtyKG / 1000) * 6;
    const potash = (qtyKG / 1000) * 2;
    
    // Find average costs from inventory dynamically
    const getAvgCost = (keyword) => {
        const key = Object.keys(state.inventory).find(k => k.includes(keyword));
        return key ? state.inventory[key].avgCost : 0;
    };

    const ironCost = ironNeeded * getAvgCost('حديد');
    const nitricCost = nitricAcid * getAvgCost('مياه');
    const nitronCost = nitron * getAvgCost('ترون');
    const jinzaraCost = jinzara * getAvgCost('جنزار');
    const potashCost = potash * getAvgCost('بطاس');

    const numWorkers = type === 'wip' ? 1 : 2;
    const electricityPerTon = type === 'wip' ? 300 : 400;
    const workerWageEach = (qtyKG / 1000) * 600;
    const electricity = (qtyKG / 1000) * electricityPerTon;
    
    let html = `
        <h4 class="text-accent mb-10" style="margin-top:0;">الخامات المستهلكة للكمية (${qtyKG} كيلو):</h4>
        <ul style="list-style: none; padding: 0; margin-bottom: 15px;">
            <li><i class="fas fa-check text-accent"></i> <strong>حديد خام:</strong> ${ironNeeded.toFixed(2)} كيلو ${ironCost > 0 ? `(بتكلفة ${ironCost.toFixed(2)} ج)` : '<span class="text-muted">(غير متوفر سعر)</span>'}</li>
            <li><i class="fas fa-check text-accent"></i> <strong>مياه نار:</strong> ${nitricAcid.toFixed(2)} لتر ${nitricCost > 0 ? `(بتكلفة ${nitricCost.toFixed(2)} ج)` : '<span class="text-muted">(غير متوفر سعر)</span>'}</li>
            <li><i class="fas fa-check text-accent"></i> <strong>نيترون:</strong> ${nitron.toFixed(2)} لتر ${nitronCost > 0 ? `(بتكلفة ${nitronCost.toFixed(2)} ج)` : '<span class="text-muted">(غير متوفر سعر)</span>'}</li>
            <li><i class="fas fa-check text-accent"></i> <strong>جنزاره:</strong> ${jinzara.toFixed(2)} كيلو ${jinzaraCost > 0 ? `(بتكلفة ${jinzaraCost.toFixed(2)} ج)` : '<span class="text-muted">(غير متوفر سعر)</span>'}</li>
            <li><i class="fas fa-check text-accent"></i> <strong>بطاس:</strong> ${potash.toFixed(2)} كيلو ${potashCost > 0 ? `(بتكلفة ${potashCost.toFixed(2)} ج)` : '<span class="text-muted">(غير متوفر سعر)</span>'}</li>
        </ul>
        <h4 class="text-danger mb-10">أجور وتشغيل:</h4>
        <ul style="list-style: none; padding: 0;">
            <li><i class="fas fa-user-cog text-danger"></i> <strong>أجور صنايعية:</strong> ${workerWageEach.toFixed(2)} ج لكل صنايعي (إجمالي ${(workerWageEach * numWorkers).toFixed(2)} ج لعدد ${numWorkers} صنايعية - بواقع 600ج للطن لكل صنايعي)</li>
            <li><i class="fas fa-bolt text-danger"></i> <strong>كهرباء (تشغيل):</strong> ${electricity.toFixed(2)} ج</li>
        </ul>
    `;
    
    const totalMaterialsCost = ironCost + nitricCost + nitronCost + jinzaraCost + potashCost;
    const totalEstimated = totalMaterialsCost + (workerWageEach * numWorkers) + electricity;
    
    html += `<div class="mt-10 text-center" style="font-size: 18px; font-weight:bold; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 10px;">إجمالي تكلفة التشغيلة: <span class="text-accent">${totalEstimated.toFixed(2)}</span> ج.م</div>`;
    
    resultsDiv.innerHTML = html;
}

function applyAutoMfgToForm() {
    const qtyKG = parseFloat(document.getElementById('auto-mfg-qty').value) || 0;
    const type = document.getElementById('auto-mfg-type') ? document.getElementById('auto-mfg-type').value : 'finished';
    
    if (qtyKG <= 0) return alert('أدخل الكمية أولاً في الحاسبة');
    
    document.getElementById('mfg-product-qty').value = qtyKG;
    
    const ironNeeded = qtyKG; 
    const nitricAcid = (qtyKG / 1000) * 90;
    const nitron = (qtyKG / 1000) * 6;
    const jinzara = (qtyKG / 1000) * 6;
    const potash = (qtyKG / 1000) * 2;
    
    const matRequirements = [
        { key: 'حديد', qty: ironNeeded },
        { key: 'مياه', qty: nitricAcid }, 
        { key: 'ترون', qty: nitron },
        { key: 'جنزار', qty: jinzara },
        { key: 'بطاس', qty: potash }
    ];
    
    const matContainer = document.getElementById('mfg-materials-container');
    matContainer.innerHTML = '';
    
    matRequirements.forEach(req => {
        addMaterialRow();
        const lastRow = matContainer.lastElementChild;
        lastRow.querySelector('.mfg-mat-qty').value = req.qty.toFixed(2);
        
        const matchedItem = Object.keys(state.inventory).find(k => k.includes(req.key));
        if (matchedItem) {
            lastRow.querySelector('.mfg-mat-select').value = matchedItem;
        }
    });
    
    const numWorkers = type === 'wip' ? 1 : 2;
    const electricityPerTon = type === 'wip' ? 300 : 400;
    
    const workerWageEach = (qtyKG / 1000) * 600;
    const workerPricePerKg = 0.6; // 600 EGP per ton = 0.6 EGP per kg
    const workerContainer = document.getElementById('mfg-workers-container');
    workerContainer.innerHTML = '';
    
    for (let i = 0; i < numWorkers; i++) {
        addWorkerRow();
        workerContainer.lastElementChild.querySelector('.mfg-worker-qty').value = qtyKG;
        workerContainer.lastElementChild.querySelector('.mfg-worker-price').value = workerPricePerKg;
    }
    
    document.getElementById('mfg-electricity').value = ((qtyKG / 1000) * electricityPerTon).toFixed(2);
    
    alert('تم نقل الكميات المحسوبة إلى أمر التشغيل، يرجى استكمال اختيار الأسماء للعمال والخامات إذا لزم الأمر.');
}

// ==========================================
// Settings
// ==========================================
function handleAddInventoryItem(e) {
    e.preventDefault();
    const name = document.getElementById('set-item-name').value.trim();
    if (state.inventory[name]) { alert('مسجل مسبقاً!'); return; }
    state.inventory[name] = { type: document.getElementById('set-item-type').value, unit: document.getElementById('set-item-unit').value, qty: 0, avgCost: 0 };
    saveData();
    e.target.reset();
    alert('تم الإضافة بنجاح');
}

function handleAddEntity(e) {
    e.preventDefault();
    const type = document.getElementById('set-entity-type').value;
    const name = document.getElementById('set-entity-name').value.trim();
    let target = type==='customer' ? state.customers : (type==='supplier' ? state.suppliers : state.workers);
    if (target[name] !== undefined) { alert('مسجل مسبقاً!'); return; }
    target[name] = 0;
    saveData();
    e.target.reset();
    alert('تم التسجيل بنجاح');
}

function handleSaveApi(e) {
    e.preventDefault();
    state.settings.apiUrl = document.getElementById('set-api-url').value.trim();
    saveData();
    alert('تم حفظ رابط المزامنة بنجاح');
}

function toggleEntityForm() {
    const type = document.getElementById('set-entity-type').value;
    const input = document.getElementById('set-entity-name');
    input.placeholder = type === 'customer' ? 'اسم العميل' : (type === 'supplier' ? 'اسم المورد' : 'اسم الصنايعي');
}

// ==========================================
// Transactions & Logging
// ==========================================

function logTreasury(date, desc, direction, amount, txId, treasuryName) {
    if(amount <= 0) return;
    const log = { type: 'Treasury', id: txId, date, desc, direction, amount, treasury: treasuryName || 'كاش' };
    state.logs.treasury.push(log);
    state.syncQueue.push(log);
}

function logAccount(date, entityType, entityName, desc, debit, credit, txId, treasuryName = '') {
    if(debit === 0 && credit === 0) return;
    const log = { type: 'Accounts', id: txId, date, entityType, entityName, desc, debit, credit, treasury: treasuryName };
    state.logs.accounts.push(log);
    state.syncQueue.push(log);
}

function handlePurchase(e) {
    e.preventDefault();
    const supplier = document.getElementById('pur-supplier').value;
    const paid = parseFloat(document.getElementById('pur-paid').value) || 0;
    const rows = document.querySelectorAll('.pur-item-row');
    
    let totalInvoiceCost = 0;
    let itemsBought = [];
    let itemsStr = "";

    for (let row of rows) {
        const item = row.querySelector('.pur-mat-select').value;
        const qty = parseFloat(row.querySelector('.pur-mat-qty').value);
        const unitCost = parseFloat(row.querySelector('.pur-mat-cost').value);
        if (!item || isNaN(qty) || isNaN(unitCost)) continue;
        const rowTotal = qty * unitCost;
        totalInvoiceCost += rowTotal;
        itemsBought.push({ name: item, qty: qty, cost: rowTotal });
        itemsStr += `[${item} - ك:${qty} - س:${unitCost}] `;
    }

    if(itemsBought.length === 0) { alert("أضف صنفاً."); return; }

    itemsBought.forEach(i => {
        const oldQty = state.inventory[i.name].qty;
        state.inventory[i.name].qty = oldQty + i.qty;
        // Update cost to LAST purchase price (unit cost)
        state.inventory[i.name].avgCost = i.cost / i.qty;
    });

    const remainingDebt = totalInvoiceCost - paid;
    state.suppliers[supplier] += remainingDebt;
    const treasury = document.getElementById('pur-treasury').value;
    state.treasuries[treasury] -= paid;

    // Logging
    const txId = generateId();
    const date = getCurrentDate();
    
    const purLog = { type: 'Purchases', id: txId, date, partyName: supplier, items: itemsStr, total: totalInvoiceCost, paid: paid, remaining: remainingDebt };
    state.logs.purchases.push(purLog);
    state.syncQueue.push(purLog);
    
    logAccount(date, 'supplier', supplier, `فاتورة شراء رقم ${txId}`, 0, totalInvoiceCost, txId);
    if (paid > 0) {
        logAccount(date, 'supplier', supplier, `سداد فاتورة`, paid, 0, txId, treasury);
        logTreasury(date, `سداد لمورد: ${supplier}`, 'خارج', paid, txId, treasury);
    }

    saveData();
    e.target.reset();
    document.getElementById('pur-total-display').innerText = '0';
    document.getElementById('pur-items-container').innerHTML = `<div class="pur-item-row grid-3 mb-10" style="gap:5px;"><select class="pur-mat-select" required></select><input type="number" class="pur-mat-qty" required min="0.001" step="any" placeholder="الكمية"><input type="number" class="pur-mat-cost" required min="0" step="any" placeholder="سعر الوحدة"></div>`;
    updateDropdowns();
    alert('تم الاعتماد');
    navTo('sec-dashboard', document.querySelectorAll('.nav-item')[0], 'الرئيسية');
}

function handleManufacturing(e) {
    e.preventDefault();
    const productName = document.getElementById('mfg-product-select').value;
    const productQty = parseFloat(document.getElementById('mfg-product-qty').value);

    let totalMaterialCost = 0, totalWages = 0;
    let materialsStr = "", workersStr = "";
    
    const mats = [];
    for (let row of document.querySelectorAll('.mfg-material-row')) {
        const mat = row.querySelector('.mfg-mat-select').value;
        const qty = parseFloat(row.querySelector('.mfg-mat-qty').value);
        if (!mat || isNaN(qty)) continue;
        if (state.inventory[mat].qty < qty) { alert(`الكمية المتاحة من ${mat} لا تكفي!`); return; }
        totalMaterialCost += (qty * state.inventory[mat].avgCost);
        mats.push({n:mat, q:qty});
        materialsStr += `${mat}(${qty}) `;
    }

    const workers = [];
    for (let row of document.querySelectorAll('.mfg-worker-row')) {
        const worker = row.querySelector('.mfg-worker-select').value;
        const qty = parseFloat(row.querySelector('.mfg-worker-qty').value);
        const price = parseFloat(row.querySelector('.mfg-worker-price').value);
        if (!worker || isNaN(qty) || isNaN(price)) continue;
        const wage = qty * price;
        totalWages += wage;
        workers.push({n:worker, w:wage, q:qty, p:price});
        workersStr += `[${worker} - ك:${qty} - س:${price}] `;
    }

    // Execute
    mats.forEach(m => state.inventory[m.n].qty -= m.q);
    
    const txId = generateId();
    const date = getCurrentDate();
    
    workers.forEach(w => {
        state.workers[w.n] += w.w;
        logAccount(date, 'worker', w.n, `أجر تصنيع: [تشغيل - ك:${w.q} - س:${w.p}]`, 0, w.w, txId);
    });

    const electricity = parseFloat(document.getElementById('mfg-electricity').value) || 0;
    const totalProductCost = totalMaterialCost + totalWages + electricity;
    const oldQty = state.inventory[productName].qty;
    const oldAvgCost = state.inventory[productName].avgCost;
    state.inventory[productName].qty = oldQty + productQty;
    state.inventory[productName].avgCost = ((oldQty * oldAvgCost) + totalProductCost) / (oldQty + productQty);

    // Log Mfg (Add electricity info)
    const mfgLog = { type: 'Manufacturing', id: txId, date, productName, productQty, materials: materialsStr, totalWages, electricity };
    state.logs.manufacturing.push(mfgLog);
    state.syncQueue.push(mfgLog);

    saveData();
    e.target.reset();
    document.getElementById('auto-mfg-qty').value = '';
    document.getElementById('auto-mfg-results').innerHTML = '';
    document.getElementById('auto-mfg-results').classList.add('hidden');
    document.getElementById('mfg-materials-container').innerHTML = `<div class="grid-2 mfg-material-row mb-10"><div class="form-group"><select class="mfg-mat-select" required></select></div><div class="form-group"><input type="number" class="mfg-mat-qty" required min="0.001" step="any" placeholder="الكمية المسحوبة"></div></div>`;
    document.getElementById('mfg-workers-container').innerHTML = `<div class="mfg-worker-row grid-3 mb-10" style="gap:5px;"><select class="mfg-worker-select" required></select><input type="number" class="mfg-worker-qty" required min="0.001" step="any" placeholder="الكمية (كجم)"><input type="number" class="mfg-worker-price" required min="0" step="any" placeholder="سعر الكيلو"></div>`;
    updateDropdowns();
    alert('تم حفظ أمر التشغيل');
}

function handleSale(e) {
    e.preventDefault();
    const customer = document.getElementById('sal-customer').value;
    const paid = parseFloat(document.getElementById('sal-paid').value) || 0;
    
    let totalInvoicePrice = 0, totalInvoiceCost = 0;
    let itemsSold = [];
    let itemsStr = "";

    for (let row of document.querySelectorAll('.sal-item-row')) {
        const item = row.querySelector('.sal-mat-select').value;
        const qty = parseFloat(row.querySelector('.sal-mat-qty').value);
        const unitPrice = parseFloat(row.querySelector('.sal-mat-price').value);
        if (!item || isNaN(qty) || isNaN(unitPrice)) continue;
        if (state.inventory[item].qty < qty) { alert(`الكمية المتاحة من ${item} لا تكفي!`); return; }
        
        const rowTotal = qty * unitPrice;
        totalInvoicePrice += rowTotal;
        totalInvoiceCost += (qty * state.inventory[item].avgCost);
        itemsSold.push({ name: item, qty: qty });
        itemsStr += `[${item} - ك:${qty} - س:${unitPrice}] `;
    }
    if(itemsSold.length === 0) { alert("أضف صنفاً."); return; }

    itemsSold.forEach(i => state.inventory[i.name].qty -= i.qty);

    const remainingDebt = totalInvoicePrice - paid;
    state.customers[customer] += remainingDebt;
    const treasury = document.getElementById('sal-treasury').value;
    state.treasuries[treasury] += paid;
    state.salesProfit += (totalInvoicePrice - totalInvoiceCost);

    const txId = generateId();
    const date = getCurrentDate();
    
    const salLog = { type: 'Sales', id: txId, date, partyName: customer, items: itemsStr, total: totalInvoicePrice, paid: paid, remaining: remainingDebt };
    state.logs.sales.push(salLog);
    state.syncQueue.push(salLog);

    // For customers: selling to them is a Debit (مدين - عليه)
    logAccount(date, 'customer', customer, `فاتورة بيع رقم ${txId}`, totalInvoicePrice, 0, txId);
    if (paid > 0) {
        logAccount(date, 'customer', customer, `تحصيل فاتورة`, 0, paid, txId, treasury); // Credit (له)
        logTreasury(date, `تحصيل من عميل: ${customer}`, 'داخل', paid, txId, treasury);
    }

    saveData();
    e.target.reset();
    document.getElementById('sal-total-display').innerText = '0';
    document.getElementById('sal-items-container').innerHTML = `<div class="sal-item-row grid-3 mb-10" style="gap:5px;"><select class="sal-mat-select" required></select><input type="number" class="sal-mat-qty" required min="0.001" step="any" placeholder="الكمية"><input type="number" class="sal-mat-price" required min="0" step="any" placeholder="سعر الوحدة"></div>`;
    updateDropdowns();
    alert('تم البيع');
    navTo('sec-dashboard', document.querySelectorAll('.nav-item')[0], 'الرئيسية');
}

function handleCustomerPayment(e) {
    e.preventDefault();
    const name = document.getElementById('pay-cust-name').value;
    const amount = parseFloat(document.getElementById('pay-cust-amount').value);
    const treasury = document.getElementById('pay-cust-treasury').value;
    state.customers[name] -= amount;
    state.treasuries[treasury] += amount;
    
    const txId = generateId();
    const date = getCurrentDate();
    logAccount(date, 'customer', name, 'تحصيل دفعة نقدية', 0, amount, txId, treasury);
    logTreasury(date, `تحصيل دفعة من العميل: ${name}`, 'داخل', amount, txId, treasury);
    
    saveData(); e.target.reset(); alert('تم التحصيل');
}

function handleSupplierPayment(e) {
    e.preventDefault();
    const name = document.getElementById('pay-supp-name').value;
    const amount = parseFloat(document.getElementById('pay-supp-amount').value);
    const treasury = document.getElementById('pay-supp-treasury').value;
    state.suppliers[name] -= amount;
    state.treasuries[treasury] -= amount;
    
    const txId = generateId();
    const date = getCurrentDate();
    logAccount(date, 'supplier', name, 'سداد دفعة نقدية', amount, 0, txId, treasury); // Debit to supplier
    logTreasury(date, `سداد دفعة للمورد: ${name}`, 'خارج', amount, txId, treasury);
    
    saveData(); e.target.reset(); alert('تم السداد');
}

function handleWorkerPayment(e) {
    e.preventDefault();
    const name = document.getElementById('pay-worker-name').value;
    const amount = parseFloat(document.getElementById('pay-worker-amount').value);
    const treasury = document.getElementById('pay-worker-treasury').value;
    state.workers[name] -= amount;
    state.treasuries[treasury] -= amount;
    
    const txId = generateId();
    const date = getCurrentDate();
    logAccount(date, 'worker', name, 'صرف راتب/أجر نقدي', amount, 0, txId, treasury); // Debit to worker
    logTreasury(date, `صرف أجر للصنايعي: ${name}`, 'خارج', amount, txId, treasury);
    
    saveData(); e.target.reset(); alert('تم الصرف');
}

function handleExpense(e) {
    e.preventDefault();
    const desc = document.getElementById('exp-desc').value.trim();
    const amount = parseFloat(document.getElementById('exp-amount').value);
    const treasury = document.getElementById('exp-treasury').value;
    state.treasuries[treasury] -= amount;
    state.totalExpenses += amount;
    
    const txId = generateId();
    const date = getCurrentDate();
    logTreasury(date, `مصروف: ${desc}`, 'خارج', amount, txId, treasury);
    
    saveData(); e.target.reset(); alert('تم الحفظ');
}

function handleTransfer(e) {
    e.preventDefault();
    const fromT = document.getElementById('transfer-from').value;
    const toT = document.getElementById('transfer-to').value;
    const amount = parseFloat(document.getElementById('transfer-amount').value) || 0;
    
    if (!fromT || !toT) return alert('الرجاء اختيار الخزن بشكل صحيح');
    if (fromT === toT) return alert('لا يمكن التحويل لنفس الخزنة');
    if (amount <= 0) return alert('المبلغ غير صحيح');
    if (state.treasuries[fromT] < amount) return alert('رصيد الخزنة المحول منها لا يكفي');
    
    state.treasuries[fromT] -= amount;
    state.treasuries[toT] += amount;
    
    const txId = generateId();
    const date = getCurrentDate();
    
    logTreasury(date, `تحويل إلى ${toT}`, 'خارج', amount, txId, fromT);
    logTreasury(date, `تحويل من ${fromT}`, 'داخل', amount, txId, toT);
    
    saveData();
    e.target.reset();
    alert('تم التحويل بنجاح');
    renderAccounts();
}

// ==========================================
// Reporting Functions (Ledgers)
// ==========================================
function updateRepEntitySelect() {
    const type = document.getElementById('rep-entity-type').value;
    const sel = document.getElementById('rep-entity-name');
    sel.innerHTML = '';
    const src = type === 'customer' ? state.customers : (type === 'supplier' ? state.suppliers : state.workers);
    for (let name in src) sel.innerHTML += `<option value="${name}">${name}</option>`;
}

let currentRepTab = 'statement';

function switchRepTab(tabId) {
    currentRepTab = tabId;
    document.querySelectorAll('#sec-reports .tab').forEach(t => t.classList.remove('active'));
    document.querySelector(`#sec-reports .tab[onclick="switchRepTab('${tabId}')"]`).classList.add('active');
    
    document.getElementById('rep-tab-statement').classList.add('hidden');
    document.getElementById('rep-tab-treasury').classList.add('hidden');
    document.getElementById('rep-tab-sales').classList.add('hidden');
    document.getElementById('rep-tab-purchases').classList.add('hidden');
    document.getElementById('rep-tab-expenses').classList.add('hidden');
    document.getElementById('rep-tab-pl').classList.add('hidden');
    
    document.getElementById(`rep-tab-${tabId}`).classList.remove('hidden');

    refreshCurrentReport();
}

function refreshCurrentReport() {
    if (currentRepTab === 'statement') generateStatement();
    else if (currentRepTab === 'treasury') generateTreasuryReport();
    else if (currentRepTab === 'sales') generateSalesReport();
    else if (currentRepTab === 'purchases') generatePurchasesReport();
    else if (currentRepTab === 'expenses') generateExpensesReport();
    else if (currentRepTab === 'pl') generatePLReport();
    
    const tBal = document.getElementById('rep-treasury-balance');
    if (tBal) tBal.innerText = Object.values(state.treasuries).reduce((a,b)=>a+b, 0).toFixed(2);
}

function parseAppDate(dateStr) {
    if(!dateStr) return null;
    const cleanDate = dateStr.split(',')[0].trim();
    
    if (cleanDate.includes('/')) {
        const parts = cleanDate.split('/');
        let p0 = parseInt(parts[0], 10);
        let p1 = parseInt(parts[1], 10);
        let p2 = parseInt(parts[2], 10);
        
        let year, month, day;
        
        if (p2 > 1000) year = p2;
        else if (p0 > 1000) year = p0;
        
        if (year === p2) {
            if (p1 > 12) { month = p0; day = p1; } // MM/DD
            else if (p0 > 12) { day = p0; month = p1; } // DD/MM
            else { day = p0; month = p1; } // Default to DD/MM (en-GB)
        } else {
            month = p1; day = p2; // YYYY/MM/DD
        }
        
        return new Date(year, month - 1, day);
    }
    
    return new Date(cleanDate);
}

function applyReportFilters(logs, textSearchFields, prefix) {
    const fromDateStr = document.getElementById(`${prefix}-date-from`).value;
    const toDateStr = document.getElementById(`${prefix}-date-to`).value;
    const searchText = document.getElementById(`${prefix}-search`).value.trim().toLowerCase();
    
    let filtered = logs;
    
    if (fromDateStr) {
        const fDate = new Date(fromDateStr);
        fDate.setHours(0,0,0,0);
        filtered = filtered.filter(l => parseAppDate(l.date) >= fDate);
    }
    
    if (toDateStr) {
        const tDate = new Date(toDateStr);
        tDate.setHours(23,59,59,999);
        filtered = filtered.filter(l => parseAppDate(l.date) <= tDate);
    }
    
    if (searchText) {
        filtered = filtered.filter(l => {
            return textSearchFields.some(field => String(l[field] || '').toLowerCase().includes(searchText));
        });
    }
    
    return filtered;
}

function updatePrintHeader(title, entityName, periodText) {
    const phTitle = document.getElementById('ph-title');
    if (!phTitle) return;
    
    phTitle.innerText = title;
    document.getElementById('ph-entity').innerText = entityName ? `الاسم: ${entityName}` : '';
    document.getElementById('ph-period').innerText = 'الفترة: ' + (periodText || 'كل الأوقات');
    
    const now = new Date();
    const printDate = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    document.getElementById('ph-print-date').innerText = 'تاريخ الطباعة: ' + printDate;
}

function generateStatement() {
    const type = document.getElementById('rep-entity-type').value;
    const name = document.getElementById('rep-stmt-name') ? document.getElementById('rep-stmt-name').value : document.getElementById('rep-entity-name').value;
    const tbody = document.querySelector('#statement-table tbody');
    tbody.innerHTML = '';
    
    let totDebit = 0, totCredit = 0;
    
    if (!name) {
        document.getElementById('tot-stmt-debit').innerText = '0.00';
        document.getElementById('tot-stmt-credit').innerText = '0.00';
        document.getElementById('tot-stmt-balance').innerText = '0.00';
        return;
    }
    
    const logs = state.logs.accounts.filter(l => l.entityType === type && l.entityName === name);
    const filteredLogs = applyReportFilters(logs, ['desc'], 'stmt');
    
    let runningBalance = 0;
    let displayHtml = '';
    
    logs.forEach(log => {
        runningBalance += (log.debit - log.credit);
        
        if (filteredLogs.includes(log)) {
            totDebit += log.debit;
            totCredit += log.credit;
            
            let itemName = '-', itemQty = '-', itemPrice = '-';
            let mainDesc = log.desc;
            let itemsStr = '';
            
            mainDesc = mainDesc.replace('تحصيل نقدي للفاتورة', 'تحصيل فاتورة');
            mainDesc = mainDesc.replace('دفعة نقدية للفاتورة', 'سداد فاتورة');
            
            if (log.id && (log.desc.includes('بيع') || log.desc.includes('شراء') || log.desc.includes('أجر تصنيع'))) {
                if (log.desc.includes('ك:')) {
                    const splitIdx = log.desc.indexOf('[');
                    if(splitIdx !== -1) {
                        mainDesc = log.desc.substring(0, splitIdx).trim();
                        itemsStr = log.desc.substring(splitIdx);
                    }
                } else if (log.desc.includes('فاتورة')) {
                    if (log.desc.includes('بيع')) {
                        const sale = state.logs.sales.find(s => s.id === log.id);
                        if (sale) itemsStr = sale.items;
                    } else if (log.desc.includes('شراء')) {
                        const pur = state.logs.purchases.find(p => p.id === log.id);
                        if (pur) itemsStr = pur.items;
                    }
                }
            }
            
            if (log.id && mainDesc === 'بيع:') {
                mainDesc = `فاتورة بيع رقم ${log.id}`;
            } else if (log.id && mainDesc === 'شراء:') {
                mainDesc = `فاتورة شراء رقم ${log.id}`;
            } else if (log.id && mainDesc === 'أجر تصنيع:') {
                mainDesc = `أجر تصنيع أمر ${log.id}`;
            }

            if (itemsStr) {
                let nArr=[], qArr=[], pArr=[];
                if (itemsStr.includes('[')) { 
                    const matches = itemsStr.match(/\[(.*?)\]/g);
                    if (matches) {
                        matches.forEach(m => {
                            const inner = m.replace(/[\[\]]/g, '');
                            const parts = inner.split('-');
                            nArr.push(parts[0] ? parts[0].trim() : '-');
                            qArr.push(parts[1] ? parts[1].replace('ك:', '').trim() : '-');
                            pArr.push(parts[2] ? parts[2].replace('س:', '').trim() : '-');
                        });
                    }
                } else { 
                    const matches = itemsStr.match(/(.+?)\(([\d.]+)\)/g);
                    if (matches) {
                        matches.forEach(m => {
                            const match = m.match(/(.+?)\(([\d.]+)\)/);
                            if (match) {
                                nArr.push(match[1].trim());
                                qArr.push(match[2].trim());
                                pArr.push('-');
                            }
                        });
                    } else if (itemsStr.trim()) {
                        nArr.push(itemsStr.trim());
                        qArr.push('-');
                        pArr.push('-');
                    }
                }
                if (nArr.length > 0) {
                    itemName = nArr.join('<br>');
                    itemQty = qArr.join('<br>');
                    itemPrice = pArr.join('<br>');
                }
            }
            
            let combinedDesc = mainDesc;
            if (log.treasury) {
                combinedDesc += ` <span style="font-size:11px; color:var(--accent-color);">(خزنة: ${log.treasury})</span>`;
            }
            if (itemName !== '-') {
                combinedDesc += `<br><span style="font-size:12px; color:var(--text-muted);">${itemName}</span>`;
            }
            
            displayHtml = `<tr>
                <td>${log.date.split(',')[0]}</td>
                <td>${combinedDesc}</td>
                <td style="font-size: 12px; color: var(--accent-color); text-align:center;">${itemQty}</td>
                <td style="font-size: 12px; color: var(--text-muted); text-align:center;">${itemPrice}</td>
                <td class="text-danger">${log.debit > 0 ? log.debit.toFixed(2) : '-'}</td>
                <td class="text-accent">${log.credit > 0 ? log.credit.toFixed(2) : '-'}</td>
                <td>${runningBalance.toFixed(2)}</td>
            </tr>` + displayHtml;
        }
    });
    
    tbody.innerHTML = displayHtml;
    document.getElementById('tot-stmt-debit').innerText = totDebit.toFixed(2);
    document.getElementById('tot-stmt-credit').innerText = totCredit.toFixed(2);
    document.getElementById('tot-stmt-balance').innerText = (totDebit - totCredit).toFixed(2);
    
    const dFrom = document.getElementById('stmt-date-from').value;
    const dTo = document.getElementById('stmt-date-to').value;
    updatePrintHeader('كشف حساب مفصل', name, (dFrom && dTo) ? `${dFrom} إلى ${dTo}` : '');
}

function generateTreasuryReport() {
    const tbody = document.querySelector('#treasury-table tbody');
    tbody.innerHTML = '';
    
    let runningBalance = 0;
    let totIn = 0, totOut = 0;
    let displayHtml = '';
    
    const selectedTreasury = document.getElementById('trs-treasury-filter') ? document.getElementById('trs-treasury-filter').value : 'all';
    
    let logsBase = state.logs.treasury;
    if (selectedTreasury !== 'all') {
        logsBase = logsBase.filter(l => (l.treasury || 'كاش') === selectedTreasury);
    }
    
    const filteredLogs = applyReportFilters(logsBase, ['desc'], 'trs');
    
    logsBase.forEach(log => {
        if (log.direction === 'داخل') runningBalance += log.amount;
        else runningBalance -= log.amount;
        
        if (filteredLogs.includes(log)) {
            if (log.direction === 'داخل') totIn += log.amount;
            else totOut += log.amount;
            
            displayHtml = `<tr>
                <td>${log.date.split(',')[0]}</td>
                <td>${log.desc}</td>
                <td class="text-accent">${log.direction === 'داخل' ? log.amount.toFixed(2) : '-'}</td>
                <td class="text-danger">${log.direction === 'خارج' ? log.amount.toFixed(2) : '-'}</td>
                <td>${runningBalance.toFixed(2)}</td>
            </tr>` + displayHtml;
        }
    });
    
    tbody.innerHTML = displayHtml;
    document.getElementById('tot-trs-in').innerText = totIn.toFixed(2);
    document.getElementById('tot-trs-out').innerText = totOut.toFixed(2);
    
    const dFrom = document.getElementById('trs-date-from').value;
    const dTo = document.getElementById('trs-date-to').value;
    updatePrintHeader('سجل حركة الخزنة', '', (dFrom && dTo) ? `${dFrom} إلى ${dTo}` : '');
}

function generateSalesReport() {
    const tbody = document.querySelector('#sales-table tbody');
    const filteredLogs = applyReportFilters(state.logs.sales, ['partyName', 'items'], 'sal');
    
    let totTotal = 0, totPaid = 0, totRem = 0;
    let displayHtml = '';
    
    filteredLogs.slice().reverse().forEach(log => {
        totTotal += log.total;
        totPaid += log.paid;
        totRem += log.remaining;
        
        displayHtml += `<tr>
            <td>${log.date.split(',')[0]}</td>
            <td>${log.partyName}</td>
            <td style="font-size: 11px; color: var(--text-muted);">${log.items}</td>
            <td>${log.total.toFixed(2)}</td>
            <td class="text-accent">${log.paid.toFixed(2)}</td>
            <td class="text-danger">${log.remaining.toFixed(2)}</td>
        </tr>`;
    });
    
    tbody.innerHTML = displayHtml;
    document.getElementById('tot-sal-total').innerText = totTotal.toFixed(2);
    document.getElementById('tot-sal-paid').innerText = totPaid.toFixed(2);
    document.getElementById('tot-sal-rem').innerText = totRem.toFixed(2);
    
    const dFrom = document.getElementById('sal-date-from').value;
    const dTo = document.getElementById('sal-date-to').value;
    updatePrintHeader('سجل المبيعات', '', (dFrom && dTo) ? `${dFrom} إلى ${dTo}` : '');
}

function generatePurchasesReport() {
    const tbody = document.querySelector('#purchases-table tbody');
    const filteredLogs = applyReportFilters(state.logs.purchases, ['partyName', 'items'], 'pur');
    
    let totTotal = 0, totPaid = 0, totRem = 0;
    let displayHtml = '';
    
    filteredLogs.slice().reverse().forEach(log => {
        totTotal += log.total;
        totPaid += log.paid;
        totRem += log.remaining;
        
        displayHtml += `<tr>
            <td>${log.date.split(',')[0]}</td>
            <td>${log.partyName}</td>
            <td style="font-size: 11px; color: var(--text-muted);">${log.items}</td>
            <td>${log.total.toFixed(2)}</td>
            <td class="text-danger">${log.paid.toFixed(2)}</td>
            <td class="text-accent">${log.remaining.toFixed(2)}</td>
        </tr>`;
    });
    
    tbody.innerHTML = displayHtml;
    document.getElementById('tot-pur-total').innerText = totTotal.toFixed(2);
    document.getElementById('tot-pur-paid').innerText = totPaid.toFixed(2);
    document.getElementById('tot-pur-rem').innerText = totRem.toFixed(2);
    
    const dFrom = document.getElementById('pur-date-from').value;
    const dTo = document.getElementById('pur-date-to').value;
    updatePrintHeader('سجل المشتريات', '', (dFrom && dTo) ? `${dFrom} إلى ${dTo}` : '');
}

function generateExpensesReport() {
    const tbody = document.querySelector('#expenses-table tbody');
    // Filter only expenses from treasury logs
    const expLogs = state.logs.treasury.filter(t => t.desc.includes('مصروف'));
    const filteredLogs = applyReportFilters(expLogs, ['desc'], 'exp');
    
    let totExp = 0;
    let displayHtml = '';
    
    filteredLogs.slice().reverse().forEach(log => {
        totExp += log.amount;
        displayHtml += `<tr>
            <td>${log.date.split(',')[0]}</td>
            <td>${log.desc}</td>
            <td class="text-danger">${log.amount.toFixed(2)}</td>
        </tr>`;
    });
    
    tbody.innerHTML = displayHtml;
    document.getElementById('tot-exp-amount').innerText = totExp.toFixed(2);
    
    const dFrom = document.getElementById('exp-date-from').value;
    const dTo = document.getElementById('exp-date-to').value;
    updatePrintHeader('سجل المصروفات العامة', '', (dFrom && dTo) ? `${dFrom} إلى ${dTo}` : '');
}

function generatePLReport() {
    const tbody = document.querySelector('#pl-table tbody');
    tbody.innerHTML = '';

    // Grouping by Month/Year
    const monthlyData = {};
    
    function getMonthKey(dateStr) {
        const d = parseAppDate(dateStr);
        if(!d || isNaN(d)) return 'Unknown';
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    }

    // Initialize month structure
    function initMonth(key) {
        if(!monthlyData[key]) {
            monthlyData[key] = { rev: 0, pur: 0, exp: 0, wages: 0, uncol: 0 };
        }
    }

    // 1. Sales (Revenue & Uncollected)
    state.logs.sales.forEach(l => {
        const key = getMonthKey(l.date);
        initMonth(key);
        monthlyData[key].rev += l.total;
        monthlyData[key].uncol += l.remaining; // Uncollected part of the sales
    });

    // 2. Purchases
    state.logs.purchases.forEach(l => {
        const key = getMonthKey(l.date);
        initMonth(key);
        monthlyData[key].pur += l.total;
    });

    // 3. Expenses & Wages
    state.logs.treasury.forEach(l => {
        const key = getMonthKey(l.date);
        initMonth(key);
        if (l.desc.includes('مصروف')) {
            monthlyData[key].exp += l.amount;
        } else if (l.desc.includes('صرف أجر')) {
            monthlyData[key].wages += l.amount;
        }
    });

    // We might have workers paid in accounts directly but they always log to treasury with "صرف أجر".
    // Wait, Manufacturing logs have totalWages but that goes into inventory value, it's not paid yet unless paid from treasury.
    // Yes, Treasury out with "صرف أجر" captures actual wage payments.

    let totRev = 0, totPur = 0, totExp = 0, totWages = 0, totGross = 0, totUncol = 0, totNet = 0;
    
    // Sort months descending
    const sortedMonths = Object.keys(monthlyData).filter(k => k !== 'Unknown').sort().reverse();
    
    let displayHtml = '';
    sortedMonths.forEach(m => {
        const d = monthlyData[m];
        const gross = d.rev - (d.pur + d.exp + d.wages);
        const net = gross - d.uncol;
        
        totRev += d.rev; totPur += d.pur; totExp += d.exp; totWages += d.wages;
        totGross += gross; totUncol += d.uncol; totNet += net;
        
        displayHtml += `<tr>
            <td style="font-weight:bold;">${m}</td>
            <td class="text-accent">${d.rev.toFixed(2)}</td>
            <td class="text-danger">${d.pur.toFixed(2)}</td>
            <td class="text-danger">${d.exp.toFixed(2)}</td>
            <td class="text-danger">${d.wages.toFixed(2)}</td>
            <td style="color:#FFD700; font-weight:bold;">${gross.toFixed(2)}</td>
            <td class="text-danger">${d.uncol.toFixed(2)}</td>
            <td class="text-accent" style="font-weight:bold;">${net.toFixed(2)}</td>
        </tr>`;
    });

    tbody.innerHTML = displayHtml;
    
    document.getElementById('tot-pl-rev').innerText = totRev.toFixed(2);
    document.getElementById('tot-pl-pur').innerText = totPur.toFixed(2);
    document.getElementById('tot-pl-exp').innerText = totExp.toFixed(2);
    document.getElementById('tot-pl-wages').innerText = totWages.toFixed(2);
    document.getElementById('tot-pl-gross').innerText = totGross.toFixed(2);
    document.getElementById('tot-pl-uncol').innerText = totUncol.toFixed(2);
    document.getElementById('tot-pl-net').innerText = totNet.toFixed(2);
    
    updatePrintHeader('تقرير الأرباح والخسائر شهرياً', '', 'تجميع شهري وتراكمي');
}

// ==========================================
// Rendering Functions
// ==========================================
function renderAll() {
    renderDashboard();
    renderInventory();
    renderAccounts();
    updateDropdowns();
    if(document.getElementById('set-api-url').value === '') {
        document.getElementById('set-api-url').value = state.settings.apiUrl;
    }
}

function renderDashboard() {
    const totTreasury = Object.values(state.treasuries).reduce((a,b)=>a+b, 0);
    document.getElementById('dash-treasury').innerText = totTreasury.toFixed(2) + ' ج.م';
    document.getElementById('dash-profit').innerText = state.salesProfit.toFixed(2) + ' ج.م';
    document.getElementById('dash-expenses').innerText = (state.totalExpenses || 0).toFixed(2) + ' ج.م';
    document.getElementById('dash-customers-debt').innerText = Object.values(state.customers).reduce((s, v) => s + v, 0).toFixed(2) + ' ج.م';
    document.getElementById('dash-suppliers-debt').innerText = Object.values(state.suppliers).reduce((s, v) => s + v, 0).toFixed(2) + ' ج.م';
    document.getElementById('dash-workers-debt').innerText = Object.values(state.workers).reduce((s, v) => s + v, 0).toFixed(2) + ' ج.م';
}

    function renderInventory() {
        const renderList = (type, listId, searchId) => {
            const lst = document.getElementById(listId);
            const srch = document.getElementById(searchId).value.toLowerCase();
            lst.innerHTML = '';
            for (let item in state.inventory) {
                const data = state.inventory[item];
                if (data.type === type && item.toLowerCase().includes(srch)) {
                    let displayQty = data.qty.toFixed(2) + ' ' + data.unit;
                    if (data.unit === 'كيلو' && data.qty >= 1000) {
                        displayQty = (data.qty / 1000).toFixed(2) + ' طن';
                    }
                    lst.innerHTML += `<div class="list-item"><div><div class="list-item-title">${item}</div><div class="list-item-subtitle">التكلفة: ${data.avgCost.toFixed(2)}</div></div><div class="list-item-value text-accent">${displayQty}</div></div>`;
                }
            }
        };
    renderList('raw', 'inv-raw-list', 'inv-raw-search');
    renderList('wip', 'inv-wip-list', 'inv-wip-search');
    renderList('finished', 'inv-finished-list', 'inv-fin-search');
}

function renderAccounts() {
    const renderAccList = (obj, listId, searchId) => {
        const lst = document.getElementById(listId);
        const srch = document.getElementById(searchId).value.toLowerCase();
        lst.innerHTML = '';
        for (let name in obj) {
            if (name.toLowerCase().includes(srch)) {
                const bal = obj[name];
                const col = bal > 0 ? 'positive' : (bal < 0 ? 'negative' : '');
                const col2 = bal > 0 ? 'negative' : (bal < 0 ? 'positive' : '');
                const finalCol = listId === 'customers-list' ? col : col2; 
                lst.innerHTML += `<div class="list-item"><div class="list-item-title">${name}</div><div class="list-item-value ${finalCol}">${bal.toFixed(2)} ج.م</div></div>`;
            }
        }
    };
    renderAccList(state.customers, 'customers-list', 'cust-search');
    renderAccList(state.suppliers, 'suppliers-list', 'supp-search');
    renderAccList(state.workers, 'workers-list', 'worker-search');

    const expList = document.getElementById('expenses-list');
    expList.innerHTML = '';
    state.logs.treasury.filter(t => t.desc.startsWith('مصروف:')).reverse().forEach(exp => {
        expList.innerHTML += `<div class="list-item"><div class="list-item-title">${exp.desc}</div><div class="list-item-subtitle">${exp.date.split(',')[0]} - من خزنة ${exp.treasury}</div><div class="list-item-value negative">${exp.amount.toFixed(2)} ج.م</div></div>`;
    });

    const trBalances = document.getElementById('treasuries-balances');
    if (trBalances) {
        trBalances.innerHTML = '';
        for(let t in state.treasuries) {
            trBalances.innerHTML += `<div style="background: rgba(0,0,0,0.3); padding: 15px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.1);"><div style="color: var(--text-muted); font-size: 14px;">${t}</div><div style="font-size: 20px; font-weight: bold; color: var(--accent-color);">${state.treasuries[t].toFixed(2)}</div></div>`;
        }
    }
}

function updateDropdowns() {
    const fill = (sel, dataObj, plc) => {
        document.querySelectorAll(sel).forEach(el => {
            const val = el.value; el.innerHTML = `<option value="" disabled selected>${plc}</option>`;
            for (let k in dataObj) el.innerHTML += `<option value="${k}">${k}</option>`;
            if(dataObj[val] !== undefined) el.value = val;
        });
    };
    fill('#pur-supplier', state.suppliers, 'اختر المورد');
    fill('#sal-customer', state.customers, 'اختر العميل');
    fill('.mfg-worker-select', state.workers, 'اختر الصنايعي');
    fill('#pay-cust-name', state.customers, 'اختر العميل');
    fill('#pay-supp-name', state.suppliers, 'اختر المورد');
    fill('#pay-worker-name', state.workers, 'اختر الصنايعي');
    fill('#pur-treasury, #sal-treasury, #pay-cust-treasury, #pay-supp-treasury, #pay-worker-treasury, #exp-treasury, #transfer-from, #transfer-to', state.treasuries, 'اختر الخزنة');

    const trsFilter = document.getElementById('trs-treasury-filter');
    if (trsFilter) {
        const v = trsFilter.value; trsFilter.innerHTML = '<option value="all">كل الخزن</option>';
        for (let k in state.treasuries) trsFilter.innerHTML += `<option value="${k}">${k}</option>`;
        if (state.treasuries[v] !== undefined || v === 'all') trsFilter.value = v;
    }

    document.querySelectorAll('.pur-mat-select').forEach(el => {
        const v = el.value; el.innerHTML = '<option value="" disabled selected>اختر الصنف</option>';
        for (let i in state.inventory) el.innerHTML += `<option value="${i}">${i} (${state.inventory[i].type})</option>`;
        if(state.inventory[v]) el.value = v;
    });

    document.querySelectorAll('.sal-mat-select, .mfg-mat-select').forEach(el => {
        const v = el.value; el.innerHTML = '<option value="" disabled selected>اختر الصنف</option>';
        for (let i in state.inventory) if(state.inventory[i].qty > 0) el.innerHTML += `<option value="${i}">${i} (${state.inventory[i].qty.toFixed(2)} متاح)</option>`;
        if(state.inventory[v]) el.value = v;
    });

    const mfgProd = document.getElementById('mfg-product-select');
    if(mfgProd) {
        const v = mfgProd.value; mfgProd.innerHTML = '<option value="" disabled selected>اختر منتج الإنتاج</option>';
        for (let i in state.inventory) if(state.inventory[i].type === 'wip' || state.inventory[i].type === 'finished') mfgProd.innerHTML += `<option value="${i}">${i} (${state.inventory[i].type})</option>`;
        if(state.inventory[v]) mfgProd.value = v;
    }
}

// Backup & Restore
function exportData() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
    a.download = `FactoryData_${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}.json`;
    a.click();
}
function importData(e) {
    const r = new FileReader();
    r.onload = function(evt) {
        try { const d = JSON.parse(evt.target.result); if(d.logs) { state = d; saveData(); alert('تم الاستيراد'); } } catch(err){ alert('ملف غير صالح'); }
    };
    if(e.target.files[0]) r.readAsText(e.target.files[0]);
}
function clearData() {
    if(confirm('تصفير نهائي لجميع البيانات والسجلات! متأكد؟')) {
        state = getEmptyState(); saveData(); alert('تم التصفير'); document.getElementById('backup-modal').classList.add('hidden');
    }
}

// Init
window.onload = () => {
    // Set default dates for all filters (past month)
    const today = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(today.getMonth() - 1);

    const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    const lastMonthStr = lastMonth.getFullYear() + '-' + String(lastMonth.getMonth() + 1).padStart(2, '0') + '-' + String(lastMonth.getDate()).padStart(2, '0');

    ['stmt', 'trs', 'sal', 'pur', 'exp'].forEach(prefix => {
        const dFrom = document.getElementById(`${prefix}-date-from`);
        const dTo = document.getElementById(`${prefix}-date-to`);
        if(dFrom) dFrom.value = lastMonthStr;
        if(dTo) dTo.value = todayStr;
    });

    renderAll();
    updateRepEntitySelect();
    refreshCurrentReport();
    
    // Auto-fetch from cloud on startup
    if (state.settings.apiUrl) {
        fetchCloudState().then(() => {
            processSyncQueue();
        });
    } else {
        processSyncQueue();
    }
};
