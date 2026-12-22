// ==================== SUPABASE CONFIG ====================
const SUPABASE_URL = "https://icvthtbhnxaoykzbadqh.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_RiKDSx7sDD9J9JkZ3U8JLw_8RDz3XOA";


// ✅ Correct Supabase client creation
var supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

console.log('✅ Supabase client created');
// ==================== STORAGE FALLBACK (for sandboxed environments) ====================
(function() {
  // Test if localStorage is accessible
  let localStorageWorks = false;
  let sessionStorageWorks = false;
  
  try {
    localStorage.setItem('__test__', '1');
    localStorage.removeItem('__test__');
    localStorageWorks = true;
  } catch (e) {
    console.warn('⚠️ localStorage blocked (sandbox). Using in-memory fallback.');
  }
  
  try {
    sessionStorage.setItem('__test__', '1');
    sessionStorage.removeItem('__test__');
    sessionStorageWorks = true;
  } catch (e) {
    console.warn('⚠️ sessionStorage blocked (sandbox). Using in-memory fallback.');
  }
  
  // In-memory fallback storage
  if (!localStorageWorks) {
    const memoryStore = {};
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: (key) => memoryStore[key] !== undefined ? memoryStore[key] : null,
        setItem: (key, value) => { memoryStore[key] = String(value); },
        removeItem: (key) => { delete memoryStore[key]; },
        clear: () => { Object.keys(memoryStore).forEach(k => delete memoryStore[k]); },
        key: (i) => Object.keys(memoryStore)[i] || null,
        get length() { return Object.keys(memoryStore).length; }
      },
      writable: false,
      configurable: true
    });
  }
  
  if (!sessionStorageWorks) {
    const sessionMemory = {};
    Object.defineProperty(window, 'sessionStorage', {
      value: {
        getItem: (key) => sessionMemory[key] !== undefined ? sessionMemory[key] : null,
        setItem: (key, value) => { sessionMemory[key] = String(value); },
        removeItem: (key) => { delete sessionMemory[key]; },
        clear: () => { Object.keys(sessionMemory).forEach(k => delete sessionMemory[k]); },
        key: (i) => Object.keys(sessionMemory)[i] || null,
        get length() { return Object.keys(sessionMemory).length; }
      },
      writable: false,
      configurable: true
    });
  }
})();
// ==================== FINGERPRINT LOGIN CONFIG ====================
// ==================== FINGERPRINT LOGIN CONFIG ====================


// ==================== ESP32 WIFI PRINTER CONFIG ====================
// Get this IP from the ESP32 printer bridge's serial monitor
const ESP32_PRINTER_URL = localStorage.getItem('esp32_printer_ip') || "http://192.168.0.110";
function isBlockedMixedContentEsp32Url(url) {
  return window.location.protocol === 'https:' && typeof url === 'string' && url.trim().toLowerCase().startsWith('http://');
}
// ==================== PRINTER STATE ====================
let isPrinterConnected = false;
// ==================== GLOBAL VARIABLES ====================
let products = [];
let hasLoadedProductsOnce = false;
let productsLoadError = false;
let adminStoreBrowseMode = false;
let productBrowseStore = '';
let cart = [];
let currentStore = "";
let currentEmployee = null;
let viewMode = "list";
let productDetailsVisible = false;
let lastProductData = null;
let employeeNameMap = {};
let initialStore = null;
let pendingTransaction = null;
let searchTimeout = null;
let initialDataPromise = null;
let discountAmount = 0;
let buy2Free1Discount = 0;
let buy3Free1Discount = 0;
let customDiscount = 0;
let customPercentDiscount = 0;
let staffDiscountActive = false;
let staffDiscount = 0;
let claimedReceiptInfo = null;
let pendingPrize = null;
let pendingClaimReceipt = null;
let loadingTimeout = null;
let inventoryMode = false;
let updateStockTimeout = null;
let stockHistory = [];
let preloadedDataMap = {};
let selectedCustomer = null;
let loginInProgress = false;
let lowStockFilterActive = false;
let claimBarcodeBuffer = '';
let claimBarcodeTimer = null;
let checkoutLock = false;
let syncInterval = null;
let lastSyncTimestamp = null;
let syncInProgress = false;
let notificationsSupported = false;
let notificationsEnabled = false;
let alertedOutOfStockProducts = new Set();
let alertedLowStockProducts = new Set();
let preloadedReportCache = null;
// ✅ ADD THIS LINE HERE - Declare stores BEFORE fetchStores
let stores = [];
let storeIdToName = {};
let storeNameToId = {};
let storeFilterActive = true;
let showAllProductsInInventory = false;

// ✅ NEW: Category → Store mapping
let categoryStoreMap = {};        // { "CATEGORY_NAME": "<store_id>", ... }
let categoryStoreMapLastFetched = 0;
const CATEGORY_STORE_MAP_TTL = 5 * 60 * 1000; // 5 min
// ==================== DOM ELEMENTS ====================
const productGridEl = document.getElementById('productGrid');
const cartContainer = document.getElementById('cartItemsContainer');
const subtotalSpan = document.getElementById('subtotal');
const totalSpan = document.getElementById('totalAmount');
const discountRow = document.getElementById('discountRow');
const discountAmountSpan = document.getElementById('discountAmount');
const promoBuy2Free1Row = document.getElementById('promoBuy2Free1Row');
const promoBuy2Free1Amount = document.getElementById('promoBuy2Free1Amount');
const promoBuy3Free1Row = document.getElementById('promoBuy3Free1Row');
const promoBuy3Free1Amount = document.getElementById('promoBuy3Free1Amount');
const customDiscountRow = document.getElementById('customDiscountRow');
const customDiscountAmount = document.getElementById('customDiscountAmount');
const customPercentDiscountRow = document.getElementById('customPercentDiscountRow');
const customPercentDiscountLabel = document.getElementById('customPercentDiscountLabel');
const customPercentDiscountAmount = document.getElementById('customPercentDiscountAmount');
const staffDiscountRow = document.getElementById('staffDiscountRow');
const staffDiscountAmount = document.getElementById('staffDiscountAmount');
const searchInput = document.getElementById('searchInput');
const categorySelect = document.getElementById('categorySelect');
const storeSelect = document.getElementById('storeSelect');
const soldBySelectCart = document.getElementById('soldBySelectCart');
const cartNormalContent = document.getElementById('cartNormalContent');
const stockHistoryContainerDiv = document.getElementById('stockHistoryContainer');
const cartTitleElement = document.getElementById('cartTitle');
const customerInfoDisplay = document.getElementById('customerInfoDisplay');
const LOW_STOCK_THRESHOLD = 5;

let cachedEmployees = [];
let employeesLastFetched = 0;
const EMPLOYEE_CACHE_TTL = 1 * 60 * 1000;
let currentReceiptFilters = {
    store: 'all',
    employee: 'all',
    from: null,
    to: null,
    search: '',
    range: 'all'
};
// ==================== CATEGORY ACCESS CONTROL ====================

/**
 * Check if the current employee can access a specific category
 * @param {string} category - The category to check
 * @returns {boolean} - True if access is allowed
 */
function canAccessCategory(category) {
  return !!currentEmployee;
}

/**
 * Get list of categories the current employee can access
 * @param {string[]} allCategories - All available categories
 * @returns {string[]} - Filtered list of accessible categories
 */
function getAccessibleCategories(allCategories) {
  return currentEmployee ? allCategories : [];
}

/**
 * Filter products based on employee's category access
 * @param {Array} productsList - List of products
 * @returns {Array} - Filtered list of accessible products
 */
function filterProductsByCategoryAccess(productsList) {
  return currentEmployee ? productsList : [];
}

/**
 * Check if employee has any category restrictions
 */
function hasCategoryRestrictions() {
  return false;
}

/**
 * Show a friendly message when access is denied
 */
async function showCategoryAccessDenied(category) {
  await showAlertModal('🚫 Access Denied', `You don't have permission to access "${category}".`);
}

// ==================== CATEGORY ACCESS UI ====================

/**
 * Populate category checkboxes in employee form
 * @param {string[]} selectedCategories - Currently selected categories
 */
function populateCategoryCheckboxes(selectedCategories = []) {
  const container = document.getElementById('categoryCheckboxes');
  if (!container) return;
  
  // Get all unique categories from products
  const allCategories = [...new Set(products.map(p => p.category))].sort();
  
  if (allCategories.length === 0) {
    container.innerHTML = '<div style="color:#94a3b8; font-size:0.85rem;">No categories available</div>';
    return;
  }
  
  const hasRestrictions = selectedCategories && selectedCategories.length > 0;
  
  let html = '';
  allCategories.forEach(cat => {
    // If no restrictions set, show all as checked (meaning "all allowed")
    const isChecked = !hasRestrictions || selectedCategories.includes(cat);
    
    html += `
      <label style="
        display: flex; 
        align-items: center; 
        gap: 6px; 
        padding: 6px 12px; 
        background: ${isChecked ? '#f0fdf4' : '#fef2f2'}; 
        border-radius: 20px; 
        border: 1px solid ${isChecked ? '#10b981' : '#fecaca'};
        cursor: pointer;
        font-size: 0.85rem;
        transition: all 0.2s;
      ">
        <input type="checkbox" 
               class="category-access-checkbox" 
               value="${escapeHtml(cat)}" 
               ${isChecked ? 'checked' : ''}
               style="width: 16px; height: 16px; cursor: pointer; accent-color: #10b981;">
        <span>${escapeHtml(cat)}</span>
      </label>
    `;
  });
  
  container.innerHTML = html;
  
  // Attach change listeners to update visual state
  container.querySelectorAll('.category-access-checkbox').forEach(cb => {
    cb.addEventListener('change', function() {
      const label = this.closest('label');
      if (this.checked) {
        label.style.background = '#f0fdf4';
        label.style.borderColor = '#10b981';
      } else {
        label.style.background = '#fef2f2';
        label.style.borderColor = '#fecaca';
      }
    });
  });
}

/**
 * Get selected categories from checkboxes
 * @returns {string[]|null} - Array of selected categories, or null if all are selected
 */
function getSelectedCategoriesFromForm() {
  const checkboxes = document.querySelectorAll('.category-access-checkbox');
  const allCategories = [...new Set(products.map(p => p.category))].sort();
  
  const checked = [];
  checkboxes.forEach(cb => {
    if (cb.checked) checked.push(cb.value);
  });
  
  // If all are checked, return null (meaning "no restrictions")
  if (checked.length === allCategories.length) {
    return null;
  }
  
  // If none are checked, return empty array (meaning "no access")
  // But this could be confusing - let's return null to mean "all"
  // Actually, let's return the empty array to mean "no access"
  // and handle it appropriately
  return checked;
}
function openSideMenu() {
    if (stockTakeMode) {
        toggleStockTakeMode();
    }
    if (inventoryMode) toggleInventoryMode();
    const sideMenuOverlay = document.getElementById('sideMenuOverlay');
    const sideMenuDiv = document.getElementById('sideMenu');
    if (sideMenuOverlay) sideMenuOverlay.style.display = 'flex';
    if (sideMenuDiv) {
        setTimeout(() => { sideMenuDiv.classList.add('open'); }, 10);
    }
}

function closeSideMenu() {
    const sideMenuDiv = document.getElementById('sideMenu');
    const sideMenuOverlay = document.getElementById('sideMenuOverlay');
    if (sideMenuDiv) sideMenuDiv.classList.remove('open');
    if (sideMenuOverlay) {
        setTimeout(() => { sideMenuOverlay.style.display = 'none'; }, 300);
    }
}

// ==================== WRAP MENU ACTION ====================

// Telegram accounts
let telegramAccounts = localStorage.getItem('telegramAccounts');
const DEFAULT_TELEGRAM_ACCOUNTS = 
  '8585264579:AAGW6fb4uMp2qGJa0yC6q2itWd2xgwI3NDY,7888819771\n' +
  '8722182854:AAFCXGhMDeLaoD3axUzS2zcBXeep1c-yhI0,1103858184\n' +
  '8646359793:AAGHhcmsJ170CRTeMHy-5R1Urcfae2HqDNM,1103858184\n' +
  '8601764444:AAGeq2nTVUYjUUOqRSHvJzFpfLEIOPwsT7o,8668159537';

if (!telegramAccounts) {
  telegramAccounts = DEFAULT_TELEGRAM_ACCOUNTS;
  localStorage.setItem('telegramAccounts', telegramAccounts);
}

// WhatsApp alert accounts, Supabase Edge Function (GREEN-API), & direct linked recipient numbers
const DEFAULT_WHATSAPP_EDGE_FN_URL = `${SUPABASE_URL}/functions/v1/whatsapp-alert`;
let whatsappEdgeFnUrl = localStorage.getItem('whatsappEdgeFnUrl') || DEFAULT_WHATSAPP_EDGE_FN_URL;
let whatsappGroupChatId = localStorage.getItem('whatsappGroupChatId') || '';
let whatsappAccounts = localStorage.getItem('whatsappAccounts') || '';
let whatsappDirectPhones = localStorage.getItem('whatsappDirectPhones') || '';
let whatsappStatusPollTimer = null;

// ==================== CORE FUNCTIONS ====================

const PERMISSION_DEFS = [
  { key: 'dashboard', label: '📈 Sales Dashboard', desc: 'View sales charts & dashboard' },
  { key: 'refund', label: '💰 Process Refunds', desc: 'Refund eligible receipts' },
  { key: 'settlement', label: '🧾 Settlement', desc: 'Run daily store settlement' },
  { key: 'inventory', label: '📦 Inventory & Products', desc: 'Edit stock & store products' },
  { key: 'stock_take', label: '📋 Stock Take', desc: 'Submit stock take counts' },
  { key: 'receipts', label: '📜 View Receipts', desc: 'Open receipt history & reprint' },
  { key: 'drawer', label: '💵 Open Cash Drawer', desc: 'Trigger cash drawer kick' },
  { key: 'manage_staff', label: '👥 Manage Staff', desc: 'Add/edit staff & permissions in own store' },
  { key: 'barcodes', label: '🏷️ Print Barcodes', desc: 'View & print product barcodes' },
  { key: 'promo_voucher', label: '🎟️ Promo Voucher', desc: 'Apply/print promo vouchers' },
  { key: 'stock_alerts', label: '🔔 Stock Alerts', desc: 'Toggle low-stock alerts' },
];

const STORE_ADMIN_DEFAULT_PERMISSIONS = {
  dashboard: true,
  refund: true,
  settlement: true,
  inventory: true,
  stock_take: true,
  receipts: true,
  drawer: true,
  manage_staff: true,
  barcodes: true,
  promo_voucher: true,
  stock_alerts: true,
};

const STAFF_DEFAULT_PERMISSIONS = {
  dashboard: false,
  refund: false,
  settlement: false,
  inventory: false,
  stock_take: false,
  receipts: true,
  drawer: true,
  manage_staff: false,
  barcodes: true,
  promo_voucher: true,
  stock_alerts: false,
};

function resolveEmployeeRole(emp) {
  if (!emp) return 'staff';
  const rawRole = String(emp.role || '').trim().toLowerCase();
  if (rawRole === 'super_admin' || rawRole === 'store_admin' || rawRole === 'staff') {
    if (rawRole === 'store_admin' && !emp.store) return 'super_admin';
    return rawRole;
  }
  const hasAdminFlag = Boolean(
    emp.isAdmin ||
    emp.is_admin ||
    String(emp.pin || '') === '1234' ||
    (emp.name && String(emp.name).toLowerCase().includes('admin'))
  );
  if (hasAdminFlag) {
    return emp.store ? 'store_admin' : 'super_admin';
  }
  return 'staff';
}

function getDefaultPermissionsForRole(role) {
  if (role === 'super_admin' || role === 'store_admin') {
    return { ...STORE_ADMIN_DEFAULT_PERMISSIONS };
  }
  return { ...STAFF_DEFAULT_PERMISSIONS };
}

function normalizeEmployeePermissions(rawPerms, role) {
  const defaults = getDefaultPermissionsForRole(role);
  if (role === 'super_admin') {
    return { ...STORE_ADMIN_DEFAULT_PERMISSIONS };
  }
  let parsed = rawPerms;
  if (typeof parsed === 'string') {
    try { parsed = JSON.parse(parsed); } catch (e) { parsed = null; }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return defaults;
  }
  const out = {};
  PERMISSION_DEFS.forEach(def => {
    out[def.key] = typeof parsed[def.key] === 'boolean' ? parsed[def.key] : defaults[def.key];
  });
  return out;
}

function hasPermission(permKey, emp = currentEmployee) {
  if (!emp) return false;
  const role = resolveEmployeeRole(emp);
  if (role === 'super_admin') return true;
  const perms = normalizeEmployeePermissions(emp.permissions, role);
  return Boolean(perms[permKey]);
}

function isMasterStoreMember(emp = currentEmployee) {
  if (!emp) return false;
  const mStore = String(masterStoreConfig?.storeId || '').trim();
  if (!mStore) return false;
  return String(emp.store || '').trim() === mStore;
}

function canViewAllStoreItems(emp = currentEmployee) {
  if (!emp) return false;
  if (emp.isAdmin || resolveEmployeeRole(emp) === 'super_admin') return true;
  return isMasterStoreMember(emp);
}

function getProductBrowseStoreId() {
  if (currentEmployee && !currentEmployee.isAdmin && canViewAllStoreItems()) {
    return productBrowseStore || currentStore || currentEmployee.store || '';
  }
  return currentStore;
}

function isMissingEmployeeRoleColumnError(err) {
  const msg = String(err?.message || err?.details || err?.hint || '').toLowerCase();
  return (msg.includes('role') || msg.includes('permissions')) && (msg.includes('column') || msg.includes('schema cache'));
}

function renderPermissionCheckboxes(role, initialPerms = null, editorIsSuperAdmin = true) {
  const container = document.getElementById('employeePermissionCheckboxes');
  const group = document.getElementById('employeePermissionsGroup');
  const hint = document.getElementById('employeePermissionsHint');
  if (!container || !group) return;

  if (role === 'super_admin') {
    group.style.display = 'none';
    container.innerHTML = '';
    return;
  }
  group.style.display = 'block';
  const perms = normalizeEmployeePermissions(initialPerms, role);
  if (hint) {
    hint.textContent = role === 'store_admin'
      ? 'Choose what this Store Admin can access within their assigned store.'
      : 'Choose what this Staff member can access. Unchecked items are hidden and blocked.';
  }

  const allowedDefs = editorIsSuperAdmin
    ? PERMISSION_DEFS
    : PERMISSION_DEFS.filter(def => def.key !== 'manage_staff' && hasPermission(def.key));

  if (allowedDefs.length === 0) {
    container.innerHTML = '<div style="grid-column:1/-1; color:#64748b; font-size:0.85rem;">No delegable permissions available.</div>';
    return;
  }

  container.innerHTML = allowedDefs.map(def => {
    const checked = perms[def.key] ? 'checked' : '';
    return `
      <label style="display:flex; align-items:flex-start; gap:8px; background:white; border:1px solid #cbd5e1; border-radius:10px; padding:8px 10px; cursor:pointer; font-size:0.82rem;">
        <input type="checkbox" class="emp-perm-checkbox" data-perm="${def.key}" ${checked} style="width:17px; height:17px; margin-top:2px; accent-color:#059669; cursor:pointer;">
        <span>
          <strong style="display:block; color:#0f172a;">${escapeHtml(def.label)}</strong>
          <span style="display:block; color:#64748b; font-size:0.72rem;">${escapeHtml(def.desc)}</span>
        </span>
      </label>
    `;
  }).join('');
}

function readPermissionCheckboxes(role, existingPerms = null) {
  const base = getDefaultPermissionsForRole(role);
  const editorIsSuperAdmin = Boolean(currentEmployee && resolveEmployeeRole(currentEmployee) === 'super_admin');
  const container = document.getElementById('employeePermissionCheckboxes');
  const out = { ...base };
  if (container) {
    const boxes = container.querySelectorAll('.emp-perm-checkbox');
    boxes.forEach(cb => {
      const key = cb.dataset.perm;
      if (key) out[key] = cb.checked;
    });
  }
  if (!editorIsSuperAdmin) {
    PERMISSION_DEFS.forEach(def => {
      if (def.key === 'manage_staff' || !hasPermission(def.key)) {
        out[def.key] = false;
      }
    });
  }
  return out;
}

async function loadAndCacheEmployees(force = false) {
  const now = Date.now();
  if (!force && cachedEmployees.length > 0 && (now - employeesLastFetched) < EMPLOYEE_CACHE_TTL) {
    return cachedEmployees;
  }
  try {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .order('name');
    
    if (error) throw error;
    
    if (data) {

      cachedEmployees = data.map(emp => {
        const role = resolveEmployeeRole(emp);
        emp.role = role;
        emp.isSuperAdmin = (role === 'super_admin');
        emp.isStoreAdmin = (role === 'store_admin');
        emp.isAdmin = (role === 'super_admin'); // Only Super Admin has cross-store admin powers
        emp.permissions = normalizeEmployeePermissions(emp.permissions, role);
        
        // ✅ Ensure allowed_categories is properly parsed
        if (emp.allowed_categories) {
          if (typeof emp.allowed_categories === 'string') {
            try {
              emp.allowed_categories = JSON.parse(emp.allowed_categories);
            } catch(e) {
              console.warn('Failed to parse allowed_categories for', emp.name, e);
              emp.allowed_categories = null;
            }
          }
          // Ensure it's an array or null
          if (!Array.isArray(emp.allowed_categories)) {
            emp.allowed_categories = null;
          }
        }
        
        return emp;
      });
      
      employeesLastFetched = now;
      localStorage.setItem('cachedEmployees', JSON.stringify({
        timestamp: now,
        employees: cachedEmployees
      }));
      return cachedEmployees;
    }
  } catch (err) {
    console.error('Failed to fetch employees:', err);
    const local = localStorage.getItem('cachedEmployees');
    if (local) {
      const { timestamp, employees } = JSON.parse(local);
      if (now - timestamp < EMPLOYEE_CACHE_TTL) {
        // ✅ Re-parse allowed_categories for cached employees too
        cachedEmployees = employees.map(emp => {
          const role = resolveEmployeeRole(emp);
          emp.role = role;
          emp.isSuperAdmin = (role === 'super_admin');
          emp.isStoreAdmin = (role === 'store_admin');
          emp.isAdmin = (role === 'super_admin');
          emp.permissions = normalizeEmployeePermissions(emp.permissions, role);
          if (emp.allowed_categories && typeof emp.allowed_categories === 'string') {
            try {
              emp.allowed_categories = JSON.parse(emp.allowed_categories);
            } catch(e) {
              emp.allowed_categories = null;
            }
          }
          if (!Array.isArray(emp.allowed_categories)) {
            emp.allowed_categories = null;
          }
          return emp;
        });
        employeesLastFetched = timestamp;
        return cachedEmployees;
      }
    }
  }
  return [];
}

// ✅ NEW: Fetch category → store mappings from Supabase
async function fetchCategoryStoreMap(force = false) {
  const now = Date.now();
  if (!force && categoryStoreMapLastFetched > 0 &&
      (now - categoryStoreMapLastFetched) < CATEGORY_STORE_MAP_TTL &&
      Object.keys(categoryStoreMap).length > 0) {
    return categoryStoreMap;
  }

  try {
    const { data, error } = await supabase
      .from('category_store_mapping')
      .select('category, store_id');

    if (error) throw error;

    const map = {};
    (data || []).forEach(row => {
      map[row.category] = row.store_id;
    });

    categoryStoreMap = map;
    categoryStoreMapLastFetched = now;
    console.log('✅ Category→Store map loaded:', categoryStoreMap);
    return map;
  } catch (err) {
    console.error('❌ Failed to load category→store map:', err);
    return categoryStoreMap || {};
  }
}

// ✅ NEW: Get assigned store for a category (falls back to currentStore)
// ✅ Priority 1: Product's own assigned store
// ✅ Priority 2: Category mapping (fallback)
// ✅ Priority 3: currentStore (last resort)
function getStoreForProduct(item) {
  if (!item) return currentStore;

  if (item.store_id || item.storeId) {
    return item.store_id || item.storeId;
  }

  // 1. Product's own assigned store
  const product = products.find(p => p.id == item.id);
  if (product && product.assigned_store) {
    return product.assigned_store;
  }

  // 2. Category mapping fallback
  const category = item.category || (product && product.category);
  if (category && categoryStoreMap[category]) {
    return categoryStoreMap[category];
  }

  // 3. Fallback
  return currentStore;
}

// Keep for backward compatibility with any other callers
function getStoreForCategory(category) {
  if (category && categoryStoreMap[category]) {
    return categoryStoreMap[category];
  }
  return currentStore;
}
function findEmployeeByPin(pin) {
  if (!cachedEmployees || cachedEmployees.length === 0) return null;
  return cachedEmployees.find(emp => String(emp.pin) === String(pin));
}

const POS_AUTH_SESSION_KEY = 'asf_pos_auth_session';
const NAV_HANDOFF_KEY = 'asf_nav_handoff';
const DEFAULT_COMPANY_LOGO_URL = 'https://icvthtbhnxaoykzbadqh.supabase.co/storage/v1/object/public/payment-docs/company-logo/1797844203213_x9luucso.jpg';

const MASTER_LOCATION_CACHE_KEY = 'asf_master_location_config';
const MASTER_LOCATION_STORAGE_BUCKET = 'payment-docs';
const MASTER_LOCATION_STORAGE_PATH = 'system-config/master-location.json';
const MASTER_STORE_CACHE_KEY = 'asf_master_store_config';
const MASTER_STORE_LOGO_TAG = '#master_store=';
const MASTER_DEFAULT_RADIUS_METERS = 100;
const MASTER_REFRESH_INTERVAL_MS = 30000;
const CART_GPS_POLL_INTERVAL_MS = 3000;
const CHECKOUT_GPS_FRESH_MS = 10000;
const CHECKOUT_GPS_ERROR_COOLDOWN_MS = 2500;

let masterLocationConfig = {
  enabled: true,
  autoFollow: false,
  latitude: null,
  longitude: null,
  radiusMeters: MASTER_DEFAULT_RADIUS_METERS,
  updatedAt: null,
  updatedBy: null,
  source: 'none'
};
let masterStoreConfig = {
  storeId: '',
  updatedAt: null,
  updatedBy: null,
  source: 'none'
};
let masterStoreLastLoadedAt = 0;
let masterStoreLoadPromise = null;
let masterStoreHasDbColumn = null;
let masterStoreControlsBound = false;
let masterLocationLastLoadedAt = 0;
let masterLocationLoadPromise = null;
let masterLocationHasDbColumns = null;
let masterLocationControlsBound = false;
let masterLocationAutoFollowInFlight = false;
let cartLocationPollInterval = null;
let cartLocationVisibilityListenerBound = false;

const checkoutLocationCache = {
  status: 'idle', // 'idle' | 'detecting' | 'ready' | 'error'
  coords: null,
  error: null,
  timestamp: 0,
  promise: null
};

function clampGeofenceMeters(raw, fallback = MASTER_DEFAULT_RADIUS_METERS) {
  const num = parseInt(raw, 10);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(10, Math.min(50000, num));
}

function isCurrentUserSuperAdmin() {
  if (!currentEmployee) return false;
  if (currentEmployee.isSuperAdmin === true || currentEmployee.isAdmin === true) return true;
  if (typeof resolveEmployeeRole === 'function') {
    return resolveEmployeeRole(currentEmployee) === 'super_admin';
  }
  return currentEmployee.role === 'super_admin';
}

function hydrateMasterLocationFromLocalCache() {
  try {
    const raw = localStorage.getItem(MASTER_LOCATION_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return;
    const lat = parseFloat(parsed.latitude);
    const lng = parseFloat(parsed.longitude);
    masterLocationConfig = {
      enabled: parsed.enabled !== false,
      autoFollow: parsed.autoFollow === true,
      latitude: Number.isFinite(lat) ? lat : null,
      longitude: Number.isFinite(lng) ? lng : null,
      radiusMeters: clampGeofenceMeters(parsed.radiusMeters, MASTER_DEFAULT_RADIUS_METERS),
      updatedAt: parsed.updatedAt || null,
      updatedBy: parsed.updatedBy || null,
      source: parsed.source || 'cache'
    };
  } catch (e) {}
}

function persistMasterLocationLocalCache() {
  try {
    localStorage.setItem(MASTER_LOCATION_CACHE_KEY, JSON.stringify(masterLocationConfig));
  } catch (e) {}
}

function applyMasterLocationFromRow(row) {
  if (!row || typeof row !== 'object') return false;
  if (!Object.prototype.hasOwnProperty.call(row, 'master_latitude')) {
    masterLocationHasDbColumns = false;
    return false;
  }
  masterLocationHasDbColumns = true;
  const lat = parseFloat(row.master_latitude);
  const lng = parseFloat(row.master_longitude);
  masterLocationConfig = {
    enabled: row.master_location_enabled !== false,
    autoFollow: row.master_location_auto_follow === true,
    latitude: Number.isFinite(lat) ? lat : null,
    longitude: Number.isFinite(lng) ? lng : null,
    radiusMeters: clampGeofenceMeters(row.master_geofence_radius, MASTER_DEFAULT_RADIUS_METERS),
    updatedAt: row.master_location_updated_at || null,
    updatedBy: row.master_location_updated_by || null,
    source: 'database'
  };
  masterLocationLastLoadedAt = Date.now();
  persistMasterLocationLocalCache();
  return true;
}

function isMissingMasterLocationColumnError(err) {
  const msg = String(err?.message || err?.details || err?.hint || '').toLowerCase();
  return (
    (msg.includes('master_latitude') ||
      msg.includes('master_longitude') ||
      msg.includes('master_geofence_radius') ||
      msg.includes('master_location_')) &&
    (msg.includes('column') || msg.includes('schema cache'))
  );
}

async function fetchMasterLocationFromStorage() {
  try {
    const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${MASTER_LOCATION_STORAGE_BUCKET}/${MASTER_LOCATION_STORAGE_PATH}?t=${Date.now()}`;
    const res = await fetch(publicUrl, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data !== 'object') return null;
    const lat = parseFloat(data.latitude);
    const lng = parseFloat(data.longitude);
    return {
      enabled: data.enabled !== false,
      autoFollow: data.autoFollow === true,
      latitude: Number.isFinite(lat) ? lat : null,
      longitude: Number.isFinite(lng) ? lng : null,
      radiusMeters: clampGeofenceMeters(data.radiusMeters, MASTER_DEFAULT_RADIUS_METERS),
      updatedAt: data.updatedAt || null,
      updatedBy: data.updatedBy || null,
      source: 'storage'
    };
  } catch (e) {
    return null;
  }
}

async function loadMasterLocationConfig(forceRefresh = false, maxWaitMs = 4000) {
  const age = Date.now() - masterLocationLastLoadedAt;
  if (!forceRefresh && masterLocationLastLoadedAt > 0 && age < MASTER_REFRESH_INTERVAL_MS) {
    return masterLocationConfig;
  }
  if (masterLocationLoadPromise) {
    return masterLocationLoadPromise;
  }
  const task = (async () => {
    try {
      const { data, error } = await supabase
        .from('company_settings')
        .select('*')
        .order('id', { ascending: true })
        .limit(1)
        .maybeSingle();
      if (!error && data) {
        window.companySettings = data;
        if (applyMasterLocationFromRow(data)) {
          renderMasterLocationPanel();
          updateCartGeoStatusUI();
          return masterLocationConfig;
        }
      }
      const storageCfg = await fetchMasterLocationFromStorage();
      if (storageCfg) {
        masterLocationConfig = storageCfg;
        masterLocationLastLoadedAt = Date.now();
        persistMasterLocationLocalCache();
        renderMasterLocationPanel();
        updateCartGeoStatusUI();
        return masterLocationConfig;
      }
      masterLocationLastLoadedAt = Date.now();
      return masterLocationConfig;
    } catch (e) {
      return masterLocationConfig;
    } finally {
      masterLocationLoadPromise = null;
    }
  })();
  masterLocationLoadPromise = task;
  if (maxWaitMs > 0) {
    return Promise.race([
      task,
      new Promise(resolve => setTimeout(() => resolve(masterLocationConfig), maxWaitMs))
    ]);
  }
  return task;
}

async function saveMasterLocationConfig(partialUpdate = {}) {
  const next = {
    enabled: partialUpdate.enabled !== undefined ? Boolean(partialUpdate.enabled) : masterLocationConfig.enabled,
    autoFollow: partialUpdate.autoFollow !== undefined ? Boolean(partialUpdate.autoFollow) : masterLocationConfig.autoFollow,
    latitude: partialUpdate.latitude !== undefined ? partialUpdate.latitude : masterLocationConfig.latitude,
    longitude: partialUpdate.longitude !== undefined ? partialUpdate.longitude : masterLocationConfig.longitude,
    radiusMeters: clampGeofenceMeters(
      partialUpdate.radiusMeters !== undefined ? partialUpdate.radiusMeters : masterLocationConfig.radiusMeters,
      MASTER_DEFAULT_RADIUS_METERS
    ),
    updatedAt: new Date().toISOString(),
    updatedBy: partialUpdate.updatedBy || (currentEmployee?.name || 'Super Admin'),
    source: masterLocationConfig.source || 'none'
  };

  let persistedVia = 'local';
  let needsSql = false;
  let lastError = null;

  // 1) Try saving directly into company_settings columns first
  if (masterLocationHasDbColumns !== false) {
    try {
      const targetId = window.companySettings?.id ?? 1;
      const dbPayload = {
        master_latitude: Number.isFinite(parseFloat(next.latitude)) ? Number(next.latitude) : null,
        master_longitude: Number.isFinite(parseFloat(next.longitude)) ? Number(next.longitude) : null,
        master_geofence_radius: next.radiusMeters,
        master_location_enabled: next.enabled,
        master_location_auto_follow: next.autoFollow,
        master_location_updated_at: next.updatedAt,
        master_location_updated_by: next.updatedBy
      };
      const { error } = await supabase
        .from('company_settings')
        .update(dbPayload)
        .eq('id', targetId);
      if (!error) {
        masterLocationHasDbColumns = true;
        persistedVia = 'database';
        next.source = 'database';
      } else if (isMissingMasterLocationColumnError(error)) {
        masterLocationHasDbColumns = false;
        needsSql = true;
      } else {
        lastError = error;
      }
    } catch (e) {
      lastError = e;
    }
  } else {
    needsSql = true;
  }

  // 2) Cross-device fallback via Supabase Storage JSON when DB columns aren't added yet
  if (persistedVia !== 'database') {
    try {
      const blob = new Blob([JSON.stringify(next)], { type: 'application/json' });
      const { error: uploadErr } = await supabase.storage
        .from(MASTER_LOCATION_STORAGE_BUCKET)
        .upload(MASTER_LOCATION_STORAGE_PATH, blob, {
          contentType: 'application/json',
          cacheControl: '0',
          upsert: true
        });
      if (!uploadErr) {
        persistedVia = 'storage';
        next.source = 'storage';
      } else {
        lastError = uploadErr;
      }
    } catch (e) {
      lastError = e;
    }
  }

  masterLocationConfig = next;
  masterLocationLastLoadedAt = Date.now();
  persistMasterLocationLocalCache();
  renderMasterLocationPanel();
  updateCartGeoStatusUI();

  return {
    ok: persistedVia === 'database' || persistedVia === 'storage',
    persistedVia,
    needsSql,
    error: lastError ? String(lastError.message || lastError) : null,
    config: next
  };
}

hydrateMasterLocationFromLocalCache();

function recordDetectedUserLocation(coords) {
  if (!coords) return;
  const lat = Number(coords.latitude);
  const lng = Number(coords.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  checkoutLocationCache.status = 'ready';
  checkoutLocationCache.coords = {
    latitude: lat,
    longitude: lng,
    accuracy: Number.isFinite(Number(coords.accuracy)) ? Number(coords.accuracy) : null
  };
  checkoutLocationCache.error = null;
  checkoutLocationCache.timestamp = Date.now();
  updateCartGeoStatusUI();
}

function getActiveGeofenceTarget() {
  // Priority 1: Super Admin Master Location (applies to ALL Staff & Store Admins)
  const mLat = parseFloat(masterLocationConfig?.latitude);
  const mLng = parseFloat(masterLocationConfig?.longitude);
  if (masterLocationConfig?.enabled !== false && Number.isFinite(mLat) && Number.isFinite(mLng)) {
    return {
      type: 'master',
      label: 'Super Admin Master Location',
      lat: mLat,
      lng: mLng,
      radiusMeters: clampGeofenceMeters(masterLocationConfig.radiusMeters, MASTER_DEFAULT_RADIUS_METERS)
    };
  }

  // Priority 2: Active Store GPS fallback if Master Location isn't set or is turned off
  const targetStoreId = currentStore || currentEmployee?.store || '';
  const storeObj = (typeof stores !== 'undefined' && Array.isArray(stores))
    ? stores.find(s => s.store_id === targetStoreId) || null
    : null;
  if (storeObj) {
    const sLat = parseFloat(storeObj.latitude);
    const sLng = parseFloat(storeObj.longitude);
    if (Number.isFinite(sLat) && Number.isFinite(sLng)) {
      return {
        type: 'store',
        label: storeObj.name || targetStoreId,
        lat: sLat,
        lng: sLng,
        radiusMeters: clampGeofenceMeters(storeObj.geofence_radius, MASTER_DEFAULT_RADIUS_METERS)
      };
    }
  }
  return null;
}

function startBackgroundLocationCheck(options = {}) {
  const { force = false, trigger = 'manual', timeoutMs = 10000, silent = false } = options;

  if ((trigger === 'cart' || trigger === 'cart_poll') && isCurrentUserSuperAdmin()) {
    return Promise.resolve({ skipped: true });
  }

  const now = Date.now();
  const cacheAge = now - checkoutLocationCache.timestamp;

  if (checkoutLocationCache.promise) {
    return checkoutLocationCache.promise;
  }
  if (!force && checkoutLocationCache.status === 'ready' && checkoutLocationCache.coords && cacheAge < CHECKOUT_GPS_FRESH_MS) {
    updateCartGeoStatusUI();
    return Promise.resolve({ coords: checkoutLocationCache.coords, cached: true });
  }
  if (!force && trigger === 'cart' && checkoutLocationCache.status === 'error' && cacheAge < CHECKOUT_GPS_ERROR_COOLDOWN_MS) {
    return Promise.resolve({ error: checkoutLocationCache.error || 'unavailable', cached: true });
  }
  if (!navigator.geolocation) {
    checkoutLocationCache.status = 'error';
    checkoutLocationCache.error = 'unavailable';
    checkoutLocationCache.timestamp = Date.now();
    updateCartGeoStatusUI();
    return Promise.resolve({ error: 'unavailable' });
  }

  // During silent 3-second polling, keep showing the last valid distance so the UI does not flicker
  const keepPreviousReady = silent && checkoutLocationCache.status === 'ready' && checkoutLocationCache.coords;
  if (!keepPreviousReady) {
    checkoutLocationCache.status = 'detecting';
    checkoutLocationCache.error = null;
    updateCartGeoStatusUI();
  }

  const promise = new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      checkoutLocationCache.promise = null;
      if (val && val.coords) {
        recordDetectedUserLocation(val.coords);
      } else {
        const errCode = val?.error || 'unavailable';
        const hasRecentFix = keepPreviousReady && (Date.now() - checkoutLocationCache.timestamp) <= 15000;
        if (!(silent && errCode !== 'denied' && hasRecentFix)) {
          checkoutLocationCache.status = 'error';
          checkoutLocationCache.error = errCode;
          checkoutLocationCache.timestamp = Date.now();
          updateCartGeoStatusUI();
        }
      }
      resolve(val);
    };
    const timer = setTimeout(() => finish({ error: 'timeout' }), timeoutMs);
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => finish({ coords: pos.coords }),
        (err) => {
          let code = 'unavailable';
          if (err && err.code === err.PERMISSION_DENIED) code = 'denied';
          else if (err && err.code === err.TIMEOUT) code = 'timeout';
          finish({ error: code });
        },
        {
          enableHighAccuracy: true,
          timeout: Math.max(2000, timeoutMs - 300),
          maximumAge: trigger === 'cart_poll' ? 0 : (force ? 5000 : 15000)
        }
      );
    } catch (e) {
      finish({ error: 'unavailable' });
    }
  });

  checkoutLocationCache.promise = promise;
  return promise;
}

function stopCartLocationPolling() {
  if (cartLocationPollInterval) {
    clearInterval(cartLocationPollInterval);
    cartLocationPollInterval = null;
  }
}

function runCartLocationPollTick() {
  if (!currentEmployee || isCurrentUserSuperAdmin() || !Array.isArray(cart) || cart.length === 0) {
    stopCartLocationPolling();
    return;
  }
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
    stopCartLocationPolling();
    return;
  }
  // Keep Master Location config reasonably fresh (internally throttled to MASTER_REFRESH_INTERVAL_MS)
  loadMasterLocationConfig(false, 2500).catch(() => {});

  // If permission was previously denied, check permissions API before retrying so we recover cleanly when re-enabled
  if (checkoutLocationCache.error === 'denied' && navigator.permissions && typeof navigator.permissions.query === 'function') {
    navigator.permissions.query({ name: 'geolocation' })
      .then((perm) => {
        if (perm && perm.state !== 'denied') {
          startBackgroundLocationCheck({ force: true, trigger: 'cart_poll', timeoutMs: 2800, silent: true });
        }
      })
      .catch(() => {
        startBackgroundLocationCheck({ force: true, trigger: 'cart_poll', timeoutMs: 2800, silent: true });
      });
    return;
  }

  startBackgroundLocationCheck({ force: true, trigger: 'cart_poll', timeoutMs: 2800, silent: true });
}

function syncCartLocationPolling() {
  if (!cartLocationVisibilityListenerBound && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    cartLocationVisibilityListenerBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        stopCartLocationPolling();
      } else {
        syncCartLocationPolling();
        if (currentEmployee && !isCurrentUserSuperAdmin() && Array.isArray(cart) && cart.length > 0) {
          runCartLocationPollTick();
        }
      }
    });
  }

  const shouldPoll = Boolean(
    currentEmployee &&
    !isCurrentUserSuperAdmin() &&
    Array.isArray(cart) &&
    cart.length > 0 &&
    (typeof document === 'undefined' || document.visibilityState !== 'hidden')
  );

  if (!shouldPoll) {
    stopCartLocationPolling();
    return;
  }

  if (!cartLocationPollInterval) {
    cartLocationPollInterval = setInterval(runCartLocationPollTick, CART_GPS_POLL_INTERVAL_MS);
  }
}

function updateCartGeoStatusUI() {
  const checkoutBtn = document.getElementById('checkoutBtn');
  if (!checkoutBtn) return;
  checkoutBtn.classList.remove('geo-in-range', 'geo-out-of-range');

  if (!currentEmployee || isCurrentUserSuperAdmin() || !Array.isArray(cart) || cart.length === 0) {
    return;
  }
  const target = getActiveGeofenceTarget();
  if (!target) {
    return;
  }

  if (checkoutLocationCache.status === 'ready' && checkoutLocationCache.coords) {
    const dist = Math.round(
      getDistanceFromLatLon(
        checkoutLocationCache.coords.latitude,
        checkoutLocationCache.coords.longitude,
        target.lat,
        target.lng
      ) * 1000
    );
    if (dist <= target.radiusMeters) {
      checkoutBtn.classList.add('geo-in-range');
    } else {
      checkoutBtn.classList.add('geo-out-of-range');
    }
    return;
  }
  if (checkoutLocationCache.status === 'error') {
    checkoutBtn.classList.add('geo-out-of-range');
  }
}

async function syncMasterLocationIfAutoFollow(existingCoords = null) {
  if (!isCurrentUserSuperAdmin()) return;
  if (!masterLocationConfig || masterLocationConfig.autoFollow !== true) return;
  if (masterLocationAutoFollowInFlight) return;
  masterLocationAutoFollowInFlight = true;
  try {
    let coords = existingCoords;
    if (!coords) {
      const res = await startBackgroundLocationCheck({ force: true, trigger: 'master_sync', timeoutMs: 9000 });
      coords = res?.coords || null;
    }
    if (coords && Number.isFinite(Number(coords.latitude)) && Number.isFinite(Number(coords.longitude))) {
      await saveMasterLocationConfig({
        latitude: Number(coords.latitude),
        longitude: Number(coords.longitude),
        updatedBy: `${currentEmployee?.name || 'Super Admin'} (Auto)`
      });
    }
  } catch (e) {
    console.warn('Auto-follow Master Location sync skipped:', e);
  } finally {
    masterLocationAutoFollowInFlight = false;
  }
}

function renderMasterLocationPanel() {
  const badge = document.getElementById('masterLocationStatusBadge');
  const coordsEl = document.getElementById('masterLocationCoordsDisplay');
  const enabledToggle = document.getElementById('masterLocationEnabledToggle');
  const autoFollowToggle = document.getElementById('masterLocationAutoFollowToggle');
  const radiusRange = document.getElementById('masterLocationRadiusRange');
  const radiusInput = document.getElementById('masterLocationRadiusInput');
  const radiusPreview = document.getElementById('masterLocationRadiusPreview');
  if (!badge || !coordsEl) return;

  const hasCoords =
    Number.isFinite(parseFloat(masterLocationConfig.latitude)) &&
    Number.isFinite(parseFloat(masterLocationConfig.longitude));
  const radiusM = clampGeofenceMeters(masterLocationConfig.radiusMeters, MASTER_DEFAULT_RADIUS_METERS);

  if (enabledToggle) enabledToggle.checked = masterLocationConfig.enabled !== false;
  if (autoFollowToggle) autoFollowToggle.checked = masterLocationConfig.autoFollow === true;
  if (radiusInput) radiusInput.value = String(radiusM);
  if (radiusRange) radiusRange.value = String(Math.min(1000, radiusM));
  if (radiusPreview) radiusPreview.textContent = `${radiusM.toLocaleString()} m`;

  if (!hasCoords) {
    badge.textContent = 'Not Set';
    badge.style.background = '#e5e7eb';
    badge.style.color = '#475569';
    coordsEl.innerHTML = 'No master GPS coordinates set yet. Tap <strong>Set My Current GPS</strong> to lock your location as the master perimeter for Staff &amp; Store Admin.';
    return;
  }

  if (masterLocationConfig.enabled === false) {
    badge.textContent = 'Disabled';
    badge.style.background = '#fef3c7';
    badge.style.color = '#92400e';
  } else {
    badge.textContent = masterLocationConfig.autoFollow ? 'Auto-Follow ON' : 'Active';
    badge.style.background = '#dcfce7';
    badge.style.color = '#166534';
  }

  const latStr = Number(masterLocationConfig.latitude).toFixed(6);
  const lngStr = Number(masterLocationConfig.longitude).toFixed(6);
  const updatedText = masterLocationConfig.updatedAt
    ? new Date(masterLocationConfig.updatedAt).toLocaleString()
    : 'Just now';
  const byText = masterLocationConfig.updatedBy ? escapeHtml(masterLocationConfig.updatedBy) : 'Super Admin';
  const sourceLabel =
    masterLocationConfig.source === 'database'
      ? 'Supabase DB'
      : masterLocationConfig.source === 'storage'
        ? 'Cloud Sync'
        : 'Device Cache';

  coordsEl.innerHTML = `
    <div style="font-weight: 700; color: #1e293b;">📍 ${latStr}, ${lngStr}</div>
    <div style="font-size: 0.76rem; color: #64748b; margin-top: 3px;">Radius: <strong>${radiusM.toLocaleString()} m</strong> · Updated by ${byText} (${updatedText}) · ${sourceLabel}</div>
  `;
}

function bindMasterLocationControls() {
  if (masterLocationControlsBound) return;
  const radiusRange = document.getElementById('masterLocationRadiusRange');
  const radiusInput = document.getElementById('masterLocationRadiusInput');
  const radiusPreview = document.getElementById('masterLocationRadiusPreview');
  const detectBtn = document.getElementById('detectMasterLocationBtn');
  const saveBtn = document.getElementById('saveMasterLocationBtn');
  const saveNote = document.getElementById('masterLocationSaveNote');
  if (!detectBtn || !saveBtn) return;
  masterLocationControlsBound = true;

  const setSaveNote = (msg, isWarn = false) => {
    if (!saveNote) return;
    if (!msg) {
      saveNote.style.display = 'none';
      return;
    }
    saveNote.style.display = 'block';
    saveNote.style.color = isWarn ? '#b45309' : '#166534';
    saveNote.textContent = msg;
  };

  if (radiusRange && radiusInput) {
    radiusRange.addEventListener('input', () => {
      const val = clampGeofenceMeters(radiusRange.value);
      radiusInput.value = String(val);
      if (radiusPreview) radiusPreview.textContent = `${val.toLocaleString()} m`;
    });
    radiusInput.addEventListener('input', () => {
      const val = clampGeofenceMeters(radiusInput.value);
      radiusRange.value = String(Math.min(1000, val));
      if (radiusPreview) radiusPreview.textContent = `${val.toLocaleString()} m`;
    });
  }

  detectBtn.addEventListener('click', async () => {
    if (!isCurrentUserSuperAdmin()) return;
    if (!navigator.geolocation) {
      setSaveNote('GPS is not supported on this browser/device.', true);
      return;
    }
    detectBtn.disabled = true;
    detectBtn.textContent = '⏳ Detecting GPS...';
    setSaveNote('Detecting Super Admin master GPS location...', false);
    const res = await startBackgroundLocationCheck({ force: true, trigger: 'master_detect', timeoutMs: 12000 });
    detectBtn.disabled = false;
    detectBtn.textContent = '📍 Set My Current GPS';

    if (!res || !res.coords) {
      setSaveNote(
        res?.error === 'denied'
          ? 'Location permission denied. Enable Location access in your browser/iPhone Settings and try again.'
          : 'Could not detect GPS location. Please move near open sky or enable Location Services.',
        true
      );
      return;
    }

    const enabledVal = document.getElementById('masterLocationEnabledToggle')?.checked !== false;
    const autoFollowVal = document.getElementById('masterLocationAutoFollowToggle')?.checked === true;
    const radiusVal = clampGeofenceMeters(document.getElementById('masterLocationRadiusInput')?.value);
    const saved = await saveMasterLocationConfig({
      enabled: enabledVal,
      autoFollow: autoFollowVal,
      latitude: Number(res.coords.latitude),
      longitude: Number(res.coords.longitude),
      radiusMeters: radiusVal,
      updatedBy: currentEmployee?.name || 'Super Admin'
    });
    if (saved.ok) {
      const extra = saved.needsSql
        ? ' (Synced via cloud storage. Optional: add master_* columns to company_settings in Supabase SQL.)'
        : '';
      setSaveNote(`Master Location updated & synced (${Number(res.coords.latitude).toFixed(5)}, ${Number(res.coords.longitude).toFixed(5)} · ${radiusVal} m).${extra}`, false);
    } else {
      setSaveNote(`Saved on this device only. Cross-device sync needs company_settings columns in Supabase SQL${saved.error ? `: ${saved.error}` : '.'}`, true);
    }
  });

  saveBtn.addEventListener('click', async () => {
    if (!isCurrentUserSuperAdmin()) return;
    const enabledVal = document.getElementById('masterLocationEnabledToggle')?.checked !== false;
    const autoFollowVal = document.getElementById('masterLocationAutoFollowToggle')?.checked === true;
    const radiusRaw = String(document.getElementById('masterLocationRadiusInput')?.value ?? '').trim();
    const radiusNum = Number(radiusRaw);
    if (!Number.isFinite(radiusNum) || radiusNum < 10 || radiusNum > 50000) {
      setSaveNote('Radius must be between 10 and 50,000 meters.', true);
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = '⏳ Saving...';
    const saved = await saveMasterLocationConfig({
      enabled: enabledVal,
      autoFollow: autoFollowVal,
      radiusMeters: Math.round(radiusNum),
      updatedBy: currentEmployee?.name || 'Super Admin'
    });
    saveBtn.disabled = false;
    saveBtn.textContent = '💾 Save Master Location';

    if (saved.ok) {
      setSaveNote(
        saved.needsSql
          ? 'Master Location settings saved & synced via cloud storage.'
          : 'Master Location settings saved to Supabase database.',
        false
      );
    } else {
      setSaveNote(`Saved locally only — could not sync cross-device${saved.error ? `: ${saved.error}` : '.'}`, true);
    }
  });
}

function hydrateMasterStoreFromLocalCache() {
  try {
    const raw = localStorage.getItem(MASTER_STORE_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return;
    masterStoreConfig = {
      storeId: String(parsed.storeId || '').trim(),
      updatedAt: parsed.updatedAt || null,
      updatedBy: parsed.updatedBy || null,
      source: parsed.source || 'cache'
    };
  } catch (e) {}
}

function persistMasterStoreLocalCache() {
  try {
    localStorage.setItem(MASTER_STORE_CACHE_KEY, JSON.stringify(masterStoreConfig));
  } catch (e) {}
}

function getCleanCompanyLogoUrl(rawUrl) {
  const str = String(rawUrl || '').trim();
  if (!str) return DEFAULT_COMPANY_LOGO_URL;
  const idx = str.indexOf(MASTER_STORE_LOGO_TAG);
  const clean = idx >= 0 ? str.slice(0, idx).trim() : str;
  return clean || DEFAULT_COMPANY_LOGO_URL;
}

function extractMasterStoreFromLogoUrl(rawUrl) {
  const str = String(rawUrl || '').trim();
  if (!str) return null;
  const idx = str.indexOf(MASTER_STORE_LOGO_TAG);
  if (idx < 0) return null;
  const encoded = str.slice(idx + MASTER_STORE_LOGO_TAG.length).split('#')[0].trim();
  if (!encoded) return '';
  try {
    return decodeURIComponent(encoded).trim();
  } catch (e) {
    return encoded.trim();
  }
}

function buildLogoUrlWithMasterStore(rawUrl, storeId) {
  const base = getCleanCompanyLogoUrl(rawUrl);
  const cleanId = String(storeId || '').trim();
  return cleanId ? `${base}${MASTER_STORE_LOGO_TAG}${encodeURIComponent(cleanId)}` : base;
}

function getElectedMasterStoreId() {
  return String(masterStoreConfig?.storeId || '').trim();
}

function sortStoresWithMasterFirst(storeList = stores) {
  if (!Array.isArray(storeList)) return [];
  const masterId = getElectedMasterStoreId();
  return [...storeList].sort((a, b) => {
    const aId = String(a?.store_id || '').trim();
    const bId = String(b?.store_id || '').trim();
    const aIsMaster = Boolean(masterId && aId === masterId);
    const bIsMaster = Boolean(masterId && bId === masterId);
    if (aIsMaster !== bIsMaster) return aIsMaster ? -1 : 1;
    const slotA = Number.isFinite(Number(a?.slot_number)) ? Number(a.slot_number) : 999;
    const slotB = Number.isFinite(Number(b?.slot_number)) ? Number(b.slot_number) : 999;
    if (slotA !== slotB) return slotA - slotB;
    return String(a?.name || aId).localeCompare(String(b?.name || bId));
  });
}

function refreshMasterStoreOrderingAcrossUI() {
  if (typeof stores !== 'undefined' && Array.isArray(stores) && stores.length > 0) {
    stores = sortStoresWithMasterFirst(stores);
  }
  if (typeof updateStoreMaps === 'function') updateStoreMaps();
  if (typeof updateStoreOrder === 'function') updateStoreOrder();
  if (typeof populateStoreDropdowns === 'function') populateStoreDropdowns();
  if (typeof populateEmployeeStoreSelect === 'function') populateEmployeeStoreSelect();
}

function applyMasterStoreFromRow(row) {
  if (!row || typeof row !== 'object') return false;
  const hasNativeCol = Object.prototype.hasOwnProperty.call(row, 'master_store_id');
  const taggedStoreId = extractMasterStoreFromLogoUrl(row.company_logo_url);
  masterStoreHasDbColumn = hasNativeCol;

  let resolvedStoreId = '';
  if (hasNativeCol) {
    resolvedStoreId = String(row.master_store_id || '').trim() || String(taggedStoreId || '').trim();
  } else {
    resolvedStoreId = String(taggedStoreId || '').trim();
  }

  masterStoreConfig = {
    storeId: resolvedStoreId,
    updatedAt: row.master_store_updated_at || row.updated_at || null,
    updatedBy: row.master_store_updated_by || null,
    source: hasNativeCol ? 'database' : 'database_tag'
  };
  masterStoreLastLoadedAt = Date.now();
  persistMasterStoreLocalCache();
  refreshMasterStoreOrderingAcrossUI();
  return true;
}

function isMissingMasterStoreColumnError(err) {
  const msg = String(err?.message || err?.details || err?.hint || '').toLowerCase();
  return msg.includes('master_store_') && (msg.includes('column') || msg.includes('schema cache'));
}

async function loadMasterStoreConfig(forceRefresh = false, maxWaitMs = 4000) {
  const age = Date.now() - masterStoreLastLoadedAt;
  if (!forceRefresh && masterStoreLastLoadedAt > 0 && age < MASTER_REFRESH_INTERVAL_MS) {
    return masterStoreConfig;
  }
  if (masterStoreLoadPromise) {
    return masterStoreLoadPromise;
  }
  const task = (async () => {
    try {
      const { data, error } = await supabase
        .from('company_settings')
        .select('*')
        .order('id', { ascending: true })
        .limit(1)
        .maybeSingle();
      if (!error && data) {
        window.companySettings = data;
        if (applyMasterStoreFromRow(data)) {
          renderMasterStorePanel();
          if (typeof renderStoreList === 'function' && storeManagementModalOpen) {
            renderStoreList();
          }
          if (typeof renderProductGrid === 'function' && currentEmployee) {
            renderProductGrid();
          }
          return masterStoreConfig;
        }
      }
      masterStoreLastLoadedAt = Date.now();
      return masterStoreConfig;
    } catch (e) {
      return masterStoreConfig;
    } finally {
      masterStoreLoadPromise = null;
    }
  })();
  masterStoreLoadPromise = task;
  if (maxWaitMs > 0) {
    return Promise.race([
      task,
      new Promise(resolve => setTimeout(() => resolve(masterStoreConfig), maxWaitMs))
    ]);
  }
  return task;
}

async function saveMasterStoreConfig(nextStoreId) {
  const cleanStoreId = String(nextStoreId || '').trim();
  const next = {
    storeId: cleanStoreId,
    updatedAt: new Date().toISOString(),
    updatedBy: currentEmployee?.name || 'Super Admin',
    source: masterStoreConfig.source || 'none'
  };

  let persistedVia = 'local';
  let needsSql = false;
  let lastError = null;

  let settingsRow = window.companySettings;
  if (!settingsRow || settingsRow.id === undefined || settingsRow.id === null) {
    try {
      const { data } = await supabase
        .from('company_settings')
        .select('*')
        .order('id', { ascending: true })
        .limit(1)
        .maybeSingle();
      if (data) {
        settingsRow = data;
        window.companySettings = data;
      }
    } catch (e) {}
  }

  const targetId = settingsRow?.id ?? 1;

  // 1) Try native master_store_* columns in company_settings if present
  if (masterStoreHasDbColumn !== false) {
    try {
      const payload = {
        master_store_id: cleanStoreId || null,
        master_store_updated_at: next.updatedAt,
        master_store_updated_by: next.updatedBy
      };
      if (settingsRow && extractMasterStoreFromLogoUrl(settingsRow.company_logo_url) !== null) {
        payload.company_logo_url = getCleanCompanyLogoUrl(settingsRow.company_logo_url);
      }
      const { error } = await supabase
        .from('company_settings')
        .update(payload)
        .eq('id', targetId);
      if (!error) {
        masterStoreHasDbColumn = true;
        persistedVia = 'database';
        next.source = 'database';
        if (window.companySettings) {
          window.companySettings.master_store_id = cleanStoreId || null;
          window.companySettings.master_store_updated_at = next.updatedAt;
          window.companySettings.master_store_updated_by = next.updatedBy;
          if (payload.company_logo_url) {
            window.companySettings.company_logo_url = payload.company_logo_url;
          }
        }
      } else if (isMissingMasterStoreColumnError(error)) {
        masterStoreHasDbColumn = false;
        needsSql = true;
      } else {
        lastError = error;
      }
    } catch (e) {
      lastError = e;
    }
  } else {
    needsSql = true;
  }

  // 2) Fallback: persist in writable company_settings.company_logo_url URL fragment (#master_store=...)
  if (persistedVia !== 'database') {
    try {
      const currentRawLogo = settingsRow?.company_logo_url || DEFAULT_COMPANY_LOGO_URL;
      const taggedLogoUrl = buildLogoUrlWithMasterStore(currentRawLogo, cleanStoreId);
      const { error: tagErr } = await supabase
        .from('company_settings')
        .update({
          company_logo_url: taggedLogoUrl,
          updated_at: next.updatedAt
        })
        .eq('id', targetId);
      if (!tagErr) {
        persistedVia = 'database_tag';
        next.source = 'database_tag';
        if (window.companySettings) {
          window.companySettings.company_logo_url = taggedLogoUrl;
          window.companySettings.updated_at = next.updatedAt;
        }
      } else {
        lastError = tagErr;
      }
    } catch (e) {
      lastError = e;
    }
  }

  masterStoreConfig = next;
  masterStoreLastLoadedAt = Date.now();
  persistMasterStoreLocalCache();
  refreshMasterStoreOrderingAcrossUI();
  renderMasterStorePanel();
  if (typeof renderStoreList === 'function' && storeManagementModalOpen) {
    renderStoreList();
  }
  if (typeof applyRoleBasedUI === 'function' && currentEmployee) {
    applyRoleBasedUI();
  }
  if (typeof renderProductGrid === 'function' && currentEmployee) {
    renderProductGrid();
  }

  return {
    ok: persistedVia === 'database' || persistedVia === 'database_tag',
    persistedVia,
    needsSql,
    error: lastError ? String(lastError.message || lastError) : null,
    config: next
  };
}

function renderMasterStorePanel() {
  const selectEl = document.getElementById('masterStoreSelect');
  const badgeEl = document.getElementById('masterStoreStatusBadge');
  const activeId = String(masterStoreConfig?.storeId || '').trim();

  if (selectEl) {
    const activeStores = (typeof stores !== 'undefined' && Array.isArray(stores))
      ? sortStoresWithMasterFirst(stores.filter(s => s && s.is_active !== false))
      : [];
    let optsHtml = '<option value="">None (No Master Store)</option>';
    activeStores.forEach(s => {
      const emoji = typeof getStoreEmoji === 'function' ? getStoreEmoji(s.store_id) : '🏪';
      const isMaster = Boolean(activeId && s.store_id === activeId);
      optsHtml += `<option value="${escapeHtml(s.store_id)}">${isMaster ? '👑 ' : ''}${emoji} ${escapeHtml(s.name)}</option>`;
    });
    selectEl.innerHTML = optsHtml;
    selectEl.value = activeStores.some(s => s.store_id === activeId) ? activeId : '';
  }

  if (badgeEl) {
    if (!activeId) {
      badgeEl.textContent = 'None Elected';
      badgeEl.style.background = '#e5e7eb';
      badgeEl.style.color = '#475569';
    } else {
      const sObj = (typeof stores !== 'undefined' && Array.isArray(stores))
        ? stores.find(s => s.store_id === activeId)
        : null;
      const sName = sObj ? sObj.name : activeId;
      badgeEl.textContent = `👑 ${sName}`;
      badgeEl.style.background = '#7c3aed';
      badgeEl.style.color = '#ffffff';
    }
  }
}

function setMasterStoreSaveFeedback(msg, isWarn = false) {
  const note = document.getElementById('masterStoreSaveNote');
  if (!note) return;
  if (!msg) {
    note.style.display = 'none';
    return;
  }
  note.style.display = 'block';
  note.style.color = isWarn ? '#b45309' : '#6d28d9';
  note.textContent = msg;
}

function bindMasterStoreControls() {
  if (masterStoreControlsBound) return;
  const saveBtn = document.getElementById('saveMasterStoreBtn');
  const selectEl = document.getElementById('masterStoreSelect');
  if (!saveBtn || !selectEl) return;
  masterStoreControlsBound = true;

  saveBtn.addEventListener('click', async () => {
    if (!isCurrentUserSuperAdmin()) return;
    const chosenId = String(selectEl.value || '').trim();
    saveBtn.disabled = true;
    saveBtn.textContent = '⏳ Saving...';
    const res = await saveMasterStoreConfig(chosenId);
    saveBtn.disabled = false;
    saveBtn.textContent = '💾 Save Master Store';

    const sObj = (stores || []).find(s => s.store_id === chosenId);
    const chosenLabel = chosenId ? (sObj ? sObj.name : chosenId) : 'None';
    if (res.ok) {
      setMasterStoreSaveFeedback(
        chosenId
          ? `Master Store set to "${chosenLabel}". Assigned staff now see all store products & report IRS sales.`
          : 'Master Store cleared. Stores now follow standard per-store permissions.',
        false
      );
    } else {
      setMasterStoreSaveFeedback(
        `Saved on this device only${res.error ? ` (${res.error})` : ''}.`,
        true
      );
    }
  });
}

hydrateMasterStoreFromLocalCache();

async function loadCompanySettings() {
  try {
    const { data, error } = await supabase
      .from('company_settings')
      .select('*')
      .order('id', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    window.companySettings = data;
    const logoUrl = getCleanCompanyLogoUrl(data.company_logo_url);
    const headerLogo = document.getElementById('logoImage');
    if (headerLogo) headerLogo.src = logoUrl;
    const locationLogo = document.getElementById('locationBannerLogo') || document.querySelector('.location-banner-img');
    if (locationLogo) locationLogo.src = logoUrl;
    if (data.company_name && headerLogo) headerLogo.alt = `${data.company_name} Logo`;
    if (!applyMasterLocationFromRow(data)) {
      const storageCfg = await fetchMasterLocationFromStorage();
      if (storageCfg) {
        masterLocationConfig = storageCfg;
        masterLocationLastLoadedAt = Date.now();
        persistMasterLocationLocalCache();
      }
    }
    applyMasterStoreFromRow(data);
    renderMasterLocationPanel();
    renderMasterStorePanel();
    updateCartGeoStatusUI();
    return data;
  } catch (e) {
    console.warn('Could not load company_settings:', e);
    return null;
  }
}

function getCurrentPosBaseUrl() {
  try {
    return `${window.location.origin}${window.location.pathname}`;
  } catch (e) {
    return '';
  }
}

function getNavigationType() {
  try {
    const entries = performance.getEntriesByType && performance.getEntriesByType('navigation');
    if (entries && entries.length > 0 && entries[0].type) return entries[0].type;
    if (performance.navigation && performance.navigation.type === 1) return 'reload';
  } catch (e) {}
  return 'navigate';
}

function writeNavHandoff(direction, sessionObj = null) {
  const ts = Date.now();
  const safeSession = sessionObj && sessionObj.id ? {
    id: sessionObj.id,
    pin: sessionObj.pin,
    name: sessionObj.name || '',
    role: sessionObj.role || resolveEmployeeRole(sessionObj),
    store: sessionObj.store || null,
    activeStore: sessionObj.activeStore || ((typeof currentStore === 'string' && currentStore) ? currentStore : (sessionObj.store || null)),
    posReturnUrl: sessionObj.posReturnUrl || getCurrentPosBaseUrl(),
    ts
  } : null;
  const payload = JSON.stringify({ dir: direction, ts, session: safeSession });
  try { sessionStorage.setItem(NAV_HANDOFF_KEY, payload); } catch (e) {}
  try { localStorage.setItem(NAV_HANDOFF_KEY, payload); } catch (e) {}
  try { window.name = `asf_handoff_v2:${payload}`; } catch (e) {}
}

function consumeNavHandoff(expectedDir, expectedFromParam) {
  const isReload = getNavigationType() === 'reload';
  let fromQuery = '';
  let fromHash = '';
  try {
    fromQuery = new URLSearchParams(window.location.search).get('from') || '';
  } catch (e) {}
  try {
    const rawHash = (window.location.hash || '').replace(/^#/, '');
    if (rawHash) {
      fromHash = new URLSearchParams(rawHash).get('from') || '';
    }
  } catch (e) {}

  let matched = false;
  let embeddedSession = null;
  const now = Date.now();

  const parseToken = (raw) => {
    if (!raw) return null;
    if (raw === expectedDir) return { ok: true, session: null };
    try {
      const obj = JSON.parse(raw);
      if (obj && obj.dir === expectedDir && typeof obj.ts === 'number' && (now - obj.ts) < 120000) {
        return { ok: true, session: obj.session || null };
      }
    } catch (e) {}
    return null;
  };

  try {
    const res = parseToken(sessionStorage.getItem(NAV_HANDOFF_KEY));
    if (res && res.ok) { matched = true; if (res.session) embeddedSession = res.session; }
    sessionStorage.removeItem(NAV_HANDOFF_KEY);
  } catch (e) {}

  try {
    const res = parseToken(localStorage.getItem(NAV_HANDOFF_KEY));
    if (res && res.ok) { matched = true; if (!embeddedSession && res.session) embeddedSession = res.session; }
    localStorage.removeItem(NAV_HANDOFF_KEY);
  } catch (e) {}

  try {
    if (typeof window.name === 'string') {
      if (window.name.startsWith('asf_handoff_v2:')) {
        const res = parseToken(window.name.slice('asf_handoff_v2:'.length));
        if (res && res.ok) { matched = true; if (!embeddedSession && res.session) embeddedSession = res.session; }
        window.name = '';
      } else if (window.name.startsWith(`asf_handoff:${expectedDir}:`)) {
        const ts = parseInt(window.name.split(':').pop(), 10);
        if (Number.isFinite(ts) && (now - ts) < 120000) matched = true;
        window.name = '';
      }
    }
  } catch (e) {}

  if (fromQuery || fromHash) {
    try {
      window.history.replaceState({}, '', window.location.pathname);
    } catch (e) {}
  }

  if (isReload) return { ok: false, session: null };
  const ok = matched || fromQuery === expectedFromParam || fromHash === expectedFromParam;
  return { ok, session: embeddedSession };
}

function buildPosAuthSessionPayload(emp) {
  if (!emp || !emp.id) return null;
  return {
    id: emp.id,
    pin: emp.pin,
    name: emp.name || '',
    role: emp.role || resolveEmployeeRole(emp),
    store: emp.store || null,
    activeStore: (typeof currentStore === 'string' && currentStore) ? currentStore : (emp.store || null),
    posReturnUrl: getCurrentPosBaseUrl(),
    ts: Date.now()
  };
}

function savePosAuthSession(emp) {
  const sessionObj = buildPosAuthSessionPayload(emp);
  if (!sessionObj) return null;
  try {
    const payload = JSON.stringify(sessionObj);
    sessionStorage.setItem(POS_AUTH_SESSION_KEY, payload);
    localStorage.setItem(POS_AUTH_SESSION_KEY, payload);
  } catch (e) {
    console.warn('Could not persist POS auth session:', e);
  }
  return sessionObj;
}

async function tryResumePosSession(storesList = []) {
  // Only resume seamlessly when returning directly from Sales Dashboard; a normal reload auto-logs out.
  const handoff = consumeNavHandoff('to_pos', 'dashboard');
  let referrerIsDashboard = false;
  try {
    if (getNavigationType() !== 'reload' && document.referrer) {
      const refUrl = new URL(document.referrer);
      referrerIsDashboard = refUrl.origin === window.location.origin && /dashboard\.html/i.test(refUrl.pathname);
    }
  } catch (e) {}

  if (!handoff.ok && !referrerIsDashboard) {
    clearPosAuthSession();
    return false;
  }

  let parsed = handoff.session || null;
  if (!parsed) {
    let raw = null;
    try {
      raw = sessionStorage.getItem(POS_AUTH_SESSION_KEY) || localStorage.getItem(POS_AUTH_SESSION_KEY);
    } catch (e) {}
    if (!raw) return false;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      clearPosAuthSession();
      return false;
    }
  }
  if (!parsed || (!parsed.id && !parsed.pin)) {
    clearPosAuthSession();
    return false;
  }

  const storeModal = document.getElementById('storeSelectModal');
  const loginModal = document.getElementById('loginModal');
  if (storeModal) storeModal.style.display = 'none';

  try {
    let query = supabase.from('employees').select('*');
    if (parsed.id !== undefined && parsed.id !== null) {
      query = query.eq('id', parsed.id);
    } else {
      query = query.eq('pin', String(parsed.pin));
    }
    const { data, error } = await query.maybeSingle();
    if (error || !data || (parsed.pin && String(data.pin) !== String(parsed.pin))) {
      clearPosAuthSession();
      if (storeModal) storeModal.style.display = 'flex';
      return false;
    }

    let allowedCategories = data.allowed_categories;
    if (typeof allowedCategories === 'string') {
      try { allowedCategories = JSON.parse(allowedCategories); } catch (e) { allowedCategories = null; }
    }
    if (!Array.isArray(allowedCategories)) allowedCategories = null;

    const role = resolveEmployeeRole(data);
    const isSuperAdmin = (role === 'super_admin');
    const isStoreAdmin = (role === 'store_admin');
    const isAdmin = isSuperAdmin;
    const permissions = normalizeEmployeePermissions(data.permissions, role);

    currentEmployee = {
      id: data.id,
      name: data.name,
      pin: data.pin,
      role,
      isSuperAdmin,
      isStoreAdmin,
      isAdmin,
      permissions,
      allowed_categories: allowedCategories,
      store: data.store || null
    };

    const storeSelectEl = document.getElementById('storeSelect');
    if (!isAdmin && data.store) {
      currentStore = data.store;
      initialStore = data.store;
      if (storeSelectEl) {
        const optionExists = Array.from(storeSelectEl.options).some(opt => opt.value === data.store);
        if (!optionExists) {
          const storeObj = (storesList || stores || []).find(s => s.store_id === data.store);
          const opt = document.createElement('option');
          opt.value = data.store;
          opt.textContent = storeObj ? storeObj.name : data.store;
          storeSelectEl.appendChild(opt);
        }
        storeSelectEl.value = data.store;
        storeSelectEl.disabled = true;
      }
      preloadedDataMap = {};
    } else if (isAdmin) {
      const candidateStore = parsed.activeStore || parsed.store || '';
      const validStore = candidateStore && (storesList || stores || []).some(s => s.store_id === candidateStore)
        ? candidateStore
        : ((storesList && storesList[0]?.store_id) || '');
      currentStore = validStore;
      initialStore = validStore;
      if (storeSelectEl) {
        storeSelectEl.value = validStore;
        storeSelectEl.disabled = false;
      }
    } else {
      currentStore = '';
      initialStore = '';
      if (storeSelectEl) {
        storeSelectEl.value = '';
        storeSelectEl.disabled = true;
      }
    }

    savePosAuthSession(currentEmployee);
    productBrowseStore = currentStore || currentEmployee.store || '';
    document.getElementById('employeeNameHeader').innerText = `👤 ${currentEmployee.name}`;
    if (storeModal) storeModal.style.display = 'none';
    if (loginModal) loginModal.style.display = 'none';
    document.getElementById('mainContent').style.display = 'block';

    await loadMasterStoreConfig(false, 2500);
    await fetchProductsFromSheet(true);
    renderProductGrid();
    updateCustomerDisplay();
    await finishLoginAfterVerification();
    setTimeout(() => renderProductGrid(), 100);
    return true;
  } catch (err) {
    console.warn('Could not resume POS session:', err);
    if (storeModal) storeModal.style.display = 'flex';
    return false;
  }
}

function clearPosAuthSession() {
  stopCartLocationPolling();
  productBrowseStore = '';
  try {
    sessionStorage.removeItem(POS_AUTH_SESSION_KEY);
    localStorage.removeItem(POS_AUTH_SESSION_KEY);
  } catch (e) {}
}

function updateLoginPinDots(length) {
  const dots = document.querySelectorAll('#loginPinDots .pin-dot');
  dots.forEach((dot, idx) => {
    dot.classList.toggle('filled', idx < length);
  });
}

function triggerLoginPinError(message) {
  const errEl = document.getElementById('loginError');
  if (errEl) errEl.innerText = message;
  const dotsWrap = document.getElementById('loginPinDots');
  const pinInputEl = document.getElementById('pinInput');
  if (dotsWrap) {
    dotsWrap.classList.remove('shake');
    void dotsWrap.offsetWidth;
    dotsWrap.classList.add('shake');
    setTimeout(() => {
      dotsWrap.classList.remove('shake');
      if (pinInputEl) pinInputEl.value = '';
      updateLoginPinDots(0);
    }, 380);
  } else {
    if (pinInputEl) pinInputEl.value = '';
    updateLoginPinDots(0);
  }
}

async function verifyEmployeeByPin(pin) {
  try {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .eq('pin', pin)
      .single();
    
    if (error || !data) {
      triggerLoginPinError('Invalid PIN. Please try again.');
      return false;
    }
    
    // ✅ Parse allowed_categories properly
    let allowedCategories = data.allowed_categories;
    if (allowedCategories) {
      if (typeof allowedCategories === 'string') {
        try {
          allowedCategories = JSON.parse(allowedCategories);
        } catch(e) {
          console.warn('Failed to parse allowed_categories:', e);
          allowedCategories = null;
        }
      }
      if (!Array.isArray(allowedCategories)) {
        allowedCategories = null;
      }
    }
    
    // ✅ Resolve 3-tier role: super_admin (all stores), store_admin (own store), staff (own store)
    const role = resolveEmployeeRole(data);
    const isSuperAdmin = (role === 'super_admin');
    const isStoreAdmin = (role === 'store_admin');
    const isAdmin = isSuperAdmin;
    const permissions = normalizeEmployeePermissions(data.permissions, role);
    
    currentEmployee = {
      id: data.id,
      name: data.name,
      pin: data.pin,
      role,
      isSuperAdmin,
      isStoreAdmin,
      isAdmin: isAdmin,
      permissions,
      allowed_categories: allowedCategories,
      store: data.store || null
    };
    savePosAuthSession(currentEmployee);
    if (!isAdmin) {
      preloadedDataMap = {};
      Object.keys(localStorage).filter(key => key.startsWith('products_')).forEach(key => localStorage.removeItem(key));
    }
    
    // ✅ Log for debugging
    console.log('👤 Employee logged in:', {
      name: currentEmployee.name,
      isAdmin: currentEmployee.isAdmin,
      allowed_categories: currentEmployee.allowed_categories,
      assigned_store: currentEmployee.store
    });
    
    // ============================================================
    // ✅ NEW: SET STORE BASED ON EMPLOYEE'S ASSIGNMENT
    // ============================================================
    if (!isAdmin && data.store) {
      // Non-admin with assigned store → force that store
      currentStore = data.store;
      initialStore = data.store;
      console.log(`🏪 Non-admin login → setting store to assigned store: ${data.store}`);
      
      // Update the store dropdown
      const storeSelectEl = document.getElementById('storeSelect');
      if (storeSelectEl) {
        // Make sure the option exists
        const optionExists = Array.from(storeSelectEl.options).some(opt => opt.value === data.store);
        if (!optionExists) {
          const storeObj = stores.find(s => s.store_id === data.store);
          const opt = document.createElement('option');
          opt.value = data.store;
          opt.textContent = storeObj ? storeObj.name : data.store;
          storeSelectEl.appendChild(opt);
        }
        storeSelectEl.value = data.store;
        storeSelectEl.disabled = true; // Non-admin cannot switch stores
      }
      
      // ✅ Clear any cached products for all stores to force fresh scoped load
      localStorage.removeItem(`products_${currentStore}`);
      
    } else if (isAdmin) {
      // Admin → keep current store (from GPS auto-select) but allow switching
      console.log(`👑 Admin login → keeping current store: ${currentStore}`);
      const storeSelectEl = document.getElementById('storeSelect');
      if (storeSelectEl) {
        storeSelectEl.disabled = false;
      }
      initialStore = currentStore;
    } else {
      // Non-admin with NO assigned store → do NOT fall back to another store's inventory
      console.log('⚠️ Non-admin with no assigned store → inventory restricted');
      currentStore = '';
      initialStore = '';
      const storeSelectEl = document.getElementById('storeSelect');
      if (storeSelectEl) {
        storeSelectEl.value = '';
        storeSelectEl.disabled = true;
      }
    }
    
    // ============================================================
    // ✅ Update UI
    // ============================================================
    document.getElementById('employeeNameHeader').innerText = `👤 ${currentEmployee.name}`;
    document.getElementById('loginModal').style.display = 'none';
    document.getElementById('mainContent').style.display = 'block';
    
    // ============================================================
    // ✅ FORCE FRESH PRODUCT LOAD FOR THE EMPLOYEE'S STORE
    // ============================================================
    // Clear preloaded data for this store so we fetch fresh products
    if (preloadedDataMap[currentStore]) {
      delete preloadedDataMap[currentStore];
    }
    productBrowseStore = currentStore || currentEmployee.store || '';
    await loadMasterStoreConfig(false, 2500);
    
    // Fetch products for the employee's store (or all stores if Master Store / View All permission)
    await fetchProductsFromSheet(true);
    
    // Re-render the product grid and category dropdown
    renderProductGrid();
    
    // Update customer display to refresh UI
    updateCustomerDisplay();
    
    await finishLoginAfterVerification();
    
    // ✅ Extra safety: re-render after login finishes
    setTimeout(() => {
      renderProductGrid();
    }, 100);
    
    return true;
  } catch (err) {
    console.error(err);
    document.getElementById('loginError').innerText = 'Connection error';
    return false;
  }
}
async function switchToEmployee(newEmployee) {
  if (currentEmployee && currentEmployee.id === newEmployee.id) {
    await showAlertModal('Already logged in', `Already logged in as ${newEmployee.name}.`);
    return;
  }

  if (stockTakeMode) {
    toggleStockTakeMode();
  }
  if (inventoryMode) {
    toggleInventoryMode();
  }

  clearCart();
  stockHistory = [];
  if (typeof renderStockHistory === 'function') renderStockHistory();
  discountAmount = 0;
  buy2Free1Discount = 0;
  buy3Free1Discount = 0;
  customDiscount = 0;
  customPercentDiscount = 0;
  staffDiscountActive = false;
  staffDiscount = 0;
  selectedCustomer = null;
  updateCustomerDisplay();

  let allowedCategories = newEmployee.allowed_categories;
  if (typeof allowedCategories === 'string') {
    try {
      allowedCategories = JSON.parse(allowedCategories);
    } catch (e) {
      allowedCategories = null;
    }
  }
  if (!Array.isArray(allowedCategories)) {
    allowedCategories = null;
  }

  const role = resolveEmployeeRole(newEmployee);
  const isSuperAdmin = (role === 'super_admin');
  const isStoreAdmin = (role === 'store_admin');
  const isAdmin = isSuperAdmin;
  const permissions = normalizeEmployeePermissions(newEmployee.permissions, role);

  currentEmployee = {
    id: newEmployee.id,
    name: newEmployee.name,
    pin: newEmployee.pin,
    role,
    isSuperAdmin,
    isStoreAdmin,
    isAdmin: isAdmin,
    permissions,
    allowed_categories: allowedCategories,
    store: newEmployee.store || null
  };
  savePosAuthSession(currentEmployee);

  if (!isAdmin) {
    preloadedDataMap = {};
    Object.keys(localStorage).filter(key => key.startsWith('products_')).forEach(key => localStorage.removeItem(key));
    currentStore = currentEmployee.store || '';
    initialStore = currentStore;
  } else if (!currentStore && stores.length > 0) {
    currentStore = stores[0].store_id;
    initialStore = currentStore;
  }

  document.getElementById('employeeNameHeader').innerText = `👤 ${currentEmployee.name}`;

  if (!cachedEmployees || cachedEmployees.length === 0) {
    await loadAndCacheEmployees(true);
  }
  populateSoldBySelect(cachedEmployees);

  populateStoreDropdowns();
  productBrowseStore = currentStore || currentEmployee.store || '';
  await loadMasterStoreConfig(false, 2500);
  await fetchProductsFromSheet(true);
  applyRoleBasedUI();
  await showAccountSwitchModal(currentEmployee.name);

  const reportModal = document.getElementById('adminReportModal');
  if (reportModal && reportModal.style.display === 'flex') {
    reportModal.style.display = 'none';
    await openReportsModal();
  }
}

function applyRoleBasedUI() {
  if (!currentEmployee) return;

  // ============================================================
  // ✅ Admin mode class on body
  // ============================================================
  if (currentEmployee.isAdmin) {
    document.body.classList.add('admin-mode');
  } else {
    document.body.classList.remove('admin-mode');
  }

  // ============================================================
  // ✅ Store filter default based on role: shop-specific by default
  // ============================================================
  storeFilterActive = true;
  showAllProductsInInventory = false;

  // ============================================================
  // ✅ Side menu & header buttons — driven by Super Admin + Permissions
  // ============================================================
  const sideDashboard = document.getElementById('sideDashboardBtn');
  const sideSettlement = document.getElementById('sideSettlementBtn');
  const sideInventory = document.getElementById('sideInventoryBtn');
  const sideCollection = document.getElementById('sideCollectionBtn');
  const sideEmployee = document.getElementById('sideEmployeeBtn');
  const sideStockTake = document.getElementById('sideStockTakeBtn');
  const sideStockTakeApproval = document.getElementById('sideStockTakeApprovalBtn');
  const sideReceipts = document.getElementById('sideReceiptsBtn');
  const sideDrawer = document.getElementById('sideDrawerBtn');
  const sideStockAlert = document.getElementById('sideStockAlertBtn');
  const sideTelegram = document.getElementById('sideTelegramBtn');
  const sideWhatsApp = document.getElementById('sideWhatsAppBtn');
  const sideMasterLocation = document.getElementById('sideMasterLocationBtn');
  const printBarcodesBtn = document.getElementById('printBarcodesBtn');
  const promoVoucherBtn = document.getElementById('promoVoucherBtn');

  if (sideDashboard) sideDashboard.style.display = hasPermission('dashboard') ? 'flex' : 'none';
  if (sideSettlement) sideSettlement.style.display = hasPermission('settlement') ? 'flex' : 'none';
  if (sideReceipts) sideReceipts.style.display = hasPermission('receipts') ? 'flex' : 'none';
  if (sideDrawer) sideDrawer.style.display = hasPermission('drawer') ? 'flex' : 'none';
  if (sideStockAlert) sideStockAlert.style.display = hasPermission('stock_alerts') ? 'flex' : 'none';
  if (printBarcodesBtn) printBarcodesBtn.style.display = hasPermission('barcodes') ? 'inline-flex' : 'none';
  if (promoVoucherBtn) promoVoucherBtn.style.display = hasPermission('promo_voucher') ? 'inline-flex' : 'none';

  if (currentEmployee.isAdmin) {
    if (sideInventory) sideInventory.style.display = 'flex';
    if (sideCollection) sideCollection.style.display = 'flex';
    if (sideEmployee) {
      sideEmployee.textContent = '👥 Employees';
      sideEmployee.style.display = 'flex';
    }
    if (sideStockTake) sideStockTake.style.display = 'flex';
    if (sideStockTakeApproval) sideStockTakeApproval.style.display = 'flex';
    if (sideTelegram) sideTelegram.style.display = 'flex';
    if (sideWhatsApp) sideWhatsApp.style.display = 'flex';
    if (sideMasterLocation) sideMasterLocation.style.display = 'flex';
    storeSelect.disabled = false;
  } else {
    const hasStore = Boolean(currentEmployee.store);
    if (sideInventory) sideInventory.style.display = (hasStore && hasPermission('inventory')) ? 'flex' : 'none';
    if (sideCollection) sideCollection.style.display = 'none';
    if (sideEmployee) {
      sideEmployee.textContent = currentEmployee.isStoreAdmin ? '👥 Manage Staff' : '👥 Sales Persons';
      sideEmployee.style.display = (hasStore && hasPermission('manage_staff')) ? 'flex' : 'none';
    }
    if (sideStockTake) sideStockTake.style.display = (hasStore && hasPermission('stock_take')) ? 'flex' : 'none';
    if (sideStockTakeApproval) sideStockTakeApproval.style.display = 'none';
    if (sideTelegram) sideTelegram.style.display = 'none';
    if (sideWhatsApp) sideWhatsApp.style.display = 'none';
    if (sideMasterLocation) sideMasterLocation.style.display = 'none';
    storeSelect.disabled = true;
  }
  populateStoreDropdowns();

  // ============================================================
  // ✅ Report Modal - Store and Employee filters (Admin only)
  // ============================================================
  const reportStoreFilter = document.getElementById('reportStoreFilterGroup');
  const employeeFilterGroup = document.getElementById('employeeFilterGroup');
  if (currentEmployee.isAdmin) {
    if (reportStoreFilter) reportStoreFilter.style.display = 'flex';
    if (employeeFilterGroup) employeeFilterGroup.style.display = 'flex';
  } else {
    if (reportStoreFilter) reportStoreFilter.style.display = 'none';
    if (employeeFilterGroup) employeeFilterGroup.style.display = 'none';
  }

  // ============================================================
  // ✅ Report Modal - Payment breakdown rows (Admin only)
  // ============================================================
  const paymentRows = document.querySelectorAll('#adminReportModal .stat-item.breakdown');
  if (currentEmployee.isAdmin) {
    paymentRows.forEach(row => row.style.display = 'flex');
  } else {
    paymentRows.forEach(row => row.style.display = 'none');
  }

  // ============================================================
  // ✅ Settlement Modal - Store select (Admin only)
  // ============================================================
  const settlementStoreSelect = document.getElementById('settlementStoreSelect');
  if (settlementStoreSelect) {
    if (!currentEmployee.isAdmin) {
      settlementStoreSelect.value = initialStore;
      settlementStoreSelect.disabled = true;
    } else {
      settlementStoreSelect.disabled = false;
    }
  }

  // ============================================================
  // ✅ Settlement Modal - System totals display
  // ============================================================
  const systemTotalsDiv = document.getElementById('systemTotalsDisplay');
  if (systemTotalsDiv) {
    if (!currentEmployee.isAdmin) {
      systemTotalsDiv.style.display = 'block';
      const breakdownIds = ['sysCash', 'sysCard', 'sysQR', 'sysRefund', 'sysAlipay'];
      breakdownIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && el.parentElement) el.parentElement.style.display = 'none';
      });
      const netTotalParent = document.getElementById('sysNetTotal')?.parentElement;
      if (netTotalParent) netTotalParent.style.display = 'block';
    } else {
      systemTotalsDiv.style.display = 'block';
      const allIds = ['sysCash', 'sysCard', 'sysQR', 'sysRefund', 'sysAlipay', 'sysNetTotal'];
      allIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && el.parentElement) el.parentElement.style.display = 'block';
      });
    }
  }

  // ============================================================
  // ✅ Receipts Modal - Employee / Store filters (Admin only)
  // ============================================================
  const receiptsEmpFilter = document.getElementById('receiptsEmployeeFilter');
  const receiptsStoreFilter = document.getElementById('receiptsStoreFilterGroup');
  if (receiptsEmpFilter && receiptsStoreFilter) {
    if (currentEmployee.isAdmin) {
      receiptsEmpFilter.style.display = 'flex';
      receiptsStoreFilter.style.display = 'flex';
    } else {
      receiptsEmpFilter.style.display = 'none';
      receiptsStoreFilter.style.display = 'flex';
    }
  }

  // Receipts Store Select - Disable for non-admin
  const receiptsStore = document.getElementById('receiptsStoreSelect');
  if (receiptsStore) {
    if (!currentEmployee.isAdmin) {
      receiptsStore.value = currentStore;
      receiptsStore.disabled = true;
    } else {
      receiptsStore.disabled = false;
    }
  }

  // ============================================================
  // ✅ Store Management Button (Inventory mode, admin only)
  // ============================================================
  const manageStoresBtn = document.getElementById('manageStoresBtn');
  if (manageStoresBtn) {
    manageStoresBtn.style.display = (currentEmployee.isAdmin && inventoryMode) ? 'inline-flex' : 'none';
  }

  // ============================================================
  // ✅ Store Filter Toggle Button
  //   - Admin: visible in BOTH normal and inventory modes
  //   - Non-admin: always hidden (locked to their store)
  // ============================================================
  const storeFilterBtn = document.getElementById('storeFilterToggleBtn');
  if (storeFilterBtn) {
    if (inventoryMode ? currentEmployee.isAdmin : canViewAllStoreItems()) {
      storeFilterBtn.style.display = 'inline-flex';

      if (inventoryMode) {
        storeFilterBtn.textContent = showAllProductsInInventory
          ? '📋 Show All Products'
          : '🏪 Store Filter: ON';
        storeFilterBtn.classList.toggle('active', showAllProductsInInventory);
      } else {
        storeFilterBtn.textContent = storeFilterActive
          ? '🏪 Store Filter: ON'
          : '🏪 Store Filter: OFF (All Products)';
        storeFilterBtn.classList.toggle('active', !storeFilterActive);
      }
    } else {
      storeFilterBtn.style.display = 'none';
    }
  }

  // ============================================================
  // ✅ Low Stock Toggle Button (Inventory mode only)
  // ============================================================
  const lowStockBtn = document.getElementById('lowStockToggleBtn');
  if (lowStockBtn) {
    if (inventoryMode) {
      lowStockBtn.style.display = 'inline-flex';
    } else {
      lowStockBtn.style.display = 'none';
    }
  }

  // ============================================================
  // ✅ Manage Shop Products Header Button (Admin & Store Staff)
  // ============================================================
  const productEditTab = document.getElementById('editProductModeBtn');
  if (productEditTab) productEditTab.style.display = 'inline-flex';
  const storeAvailSection = document.getElementById('addProductStoreAvailabilitySection');
  if (storeAvailSection) storeAvailSection.style.display = currentEmployee.isAdmin ? 'block' : 'none';
  const nonAdminBanner = document.getElementById('nonAdminTargetStoreBanner');
  if (nonAdminBanner) {
    const activeStoreId = currentEmployee.isAdmin ? currentStore : currentEmployee.store;
    if (activeStoreId) {
      const empStoreObj = stores.find(s => s.store_id === activeStoreId);
      const empStoreName = empStoreObj ? empStoreObj.name : activeStoreId;
      nonAdminBanner.textContent = `🏪 Target Store: ${empStoreName} — Add, edit, or remove products for this store.`;
      nonAdminBanner.style.display = 'block';
    } else {
      nonAdminBanner.style.display = 'none';
    }
  }
  const initialStockGroup = document.getElementById('initialStockGroup');
  if (initialStockGroup) {
    initialStockGroup.style.display = 'block';
  }
  const editProductBtn = document.getElementById('editProductHeaderBtn');
  if (editProductBtn) {
    const canManageShop = currentEmployee.isAdmin || (!!currentEmployee.store && hasPermission('inventory'));
    editProductBtn.style.display = canManageShop ? 'inline-flex' : 'none';
    editProductBtn.textContent = '📦 Shop Products';
  }
  updateCategoryDropdown();

  // ============================================================
  // ✅ Non-Admin Stats Cards in Report
  // ============================================================
  const nonAdminStatsCards = document.getElementById('nonAdminStatsCards');
  const nonAdminDateRange = document.getElementById('nonAdminDateRange');
  const nonAdminOwnRow = document.getElementById('nonAdminOwnSalesStatRow');
  const nonAdminOnBehalfRow = document.getElementById('nonAdminOnBehalfStatRow');
  if (nonAdminStatsCards && nonAdminDateRange) {
    if (!currentEmployee.isAdmin) {
      nonAdminStatsCards.style.display = 'block';
      nonAdminDateRange.style.display = 'block';
      if (nonAdminOwnRow) nonAdminOwnRow.style.display = 'flex';
      if (nonAdminOnBehalfRow) nonAdminOnBehalfRow.style.display = 'flex';

      // Hide payment breakdown for non-admin
      const allBreakdownRows = document.querySelectorAll('#adminReportModal .stat-item.breakdown');
      allBreakdownRows.forEach(row => {
        const labelSpan = row.querySelector('span:first-child');
        if (labelSpan) {
          const text = labelSpan.innerText.trim();
          if (text.includes('Cash') || text.includes('Card') ||
              text.includes('QR Pay') || text.includes('Alipay')) {
            row.style.display = 'none';
          }
        }
      });
    } else {
      nonAdminStatsCards.style.display = 'none';
      nonAdminDateRange.style.display = 'none';
      if (nonAdminOwnRow) nonAdminOwnRow.style.display = 'none';
      if (nonAdminOnBehalfRow) nonAdminOnBehalfRow.style.display = 'none';
    }
  }

  // ============================================================
  // ✅ Report Modal - Refresh if open
  // ============================================================
  const reportModal = document.getElementById('adminReportModal');
  if (reportModal && reportModal.style.display === 'flex') {
    if (window.preloadedReportCache) window.preloadedReportCache = null;
    if (window.storeReportCache) window.storeReportCache = {};
    reportModal.style.display = 'none';
    setTimeout(() => {
      openReportsModal();
    }, 50);
  }

  // ============================================================
  // ✅ Receipts Modal - Update if open
  // ============================================================
  const receiptsModal = document.getElementById('receiptsModal');
  if (receiptsModal && receiptsModal.style.display === 'flex') {
    if (currentEmployee.isAdmin) {
      populateReceiptsEmployeeDropdown();
    }
    updateReceipts();
  }

  // ============================================================
  // ✅ Employee Name Header
  // ============================================================
  document.getElementById('employeeNameHeader').innerText = `👤 ${currentEmployee.name}`;

  // ============================================================
  // ✅ Update sold by select strictly scoped by role/store
  // ============================================================
  populateSoldBySelect(cachedEmployees);

  // ============================================================
  // ✅ Re-render product grid so store filter change takes effect
  // ============================================================
  renderProductGrid();

  console.log('✅ applyRoleBasedUI done. storeFilterActive:', storeFilterActive,
              '| showAllProductsInInventory:', showAllProductsInInventory);
}

function isEmployeeRecordAdmin(emp) {
  return resolveEmployeeRole(emp) === 'super_admin';
}

function isEmployeeRecordStoreAdmin(emp) {
  return resolveEmployeeRole(emp) === 'store_admin';
}

function getScopedEmployeesForSoldBy(employeesList) {
  const list = Array.isArray(employeesList) ? employeesList : [];
  if (!currentEmployee || currentEmployee.isAdmin) {
    return list;
  }
  const ownStore = String(currentEmployee.store || '').trim();
  const scoped = ownStore
    ? list.filter(emp => !isEmployeeRecordAdmin(emp) && String(emp.store || '').trim() === ownStore)
    : [];
  const hasSelf = scoped.some(emp => String(emp.id) === String(currentEmployee.id));
  if (!hasSelf) {
    scoped.unshift(currentEmployee);
  }
  return scoped.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
}

function populateSoldBySelect(employeesList) {
  if (!soldBySelectCart) return;
  const list = Array.isArray(employeesList) && employeesList.length > 0 ? employeesList : cachedEmployees;
  const prevValue = soldBySelectCart.value;
  employeeNameMap = {};
  (list || []).forEach(emp => {
    if (emp && emp.id !== undefined && emp.id !== null) {
      employeeNameMap[emp.id] = emp.name;
    }
  });

  const scoped = getScopedEmployeesForSoldBy(list);
  soldBySelectCart.innerHTML = '';
  scoped.forEach(emp => {
    const option = document.createElement('option');
    option.value = emp.id;
    option.textContent = `${emp.name} (ID: ${emp.id})`;
    soldBySelectCart.appendChild(option);
  });

  if (currentEmployee && scoped.some(emp => String(emp.id) === String(currentEmployee.id))) {
    soldBySelectCart.value = prevValue && scoped.some(emp => String(emp.id) === String(prevValue))
      ? prevValue
      : currentEmployee.id;
  } else if (prevValue && scoped.some(emp => String(emp.id) === String(prevValue))) {
    soldBySelectCart.value = prevValue;
  }
}

// Helper function to populate receipts employee dropdown
async function populateReceiptsEmployeeDropdown() {
  const select = document.getElementById('receiptsEmployeeSelect');
  if (!select) return;
  
  const currentValue = select.value;
  select.innerHTML = '<option value="all">All Employees</option>';
  
  try {
    const employees = await loadAndCacheEmployees();
    employees.forEach(emp => {
      const option = document.createElement('option');
      option.value = emp.id;
      option.textContent = `${emp.name} (ID: ${emp.id})`;
      select.appendChild(option);
    });
    
    if (currentValue && Array.from(select.options).some(opt => opt.value === currentValue)) {
      select.value = currentValue;
    }
  } catch (err) {
    console.error('Error populating employee dropdown:', err);
  }
}

function showAccountSwitchModal(employeeName) {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay corporate-modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modal-container" style="max-width: 500px;">
        <div class="modal-title">🔐 ACCOUNT SWITCHED</div>
        <div class="welcome-message">WELCOME ${employeeName.toUpperCase()}</div>
        <div class="modal-buttons">
          <button id="corpConfirmBtn" class="modal-btn modal-btn-primary">✓ CONFIRM</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const confirmBtn = modal.querySelector('#corpConfirmBtn');
    const closeModal = () => {
      modal.remove();
      resolve();
    };

    confirmBtn.addEventListener('click', closeModal);
    setTimeout(closeModal, 3000);
  });
}

// ==================== HELPER FUNCTIONS ====================

function showLoading(msg = 'Loading...') {
  if (loadingTimeout) clearTimeout(loadingTimeout);
  const msgEl = document.getElementById('loadingMessage');
  const overlay = document.getElementById('loadingOverlay');
  if (msgEl) msgEl.innerText = msg;
  if (overlay) overlay.style.display = 'flex';
  loadingTimeout = setTimeout(() => hideLoading(), 3000);
}

function hideLoading() {
  if (loadingTimeout) {
    clearTimeout(loadingTimeout);
    loadingTimeout = null;
  }
  const overlay = document.getElementById('loadingOverlay');
  if (overlay) overlay.style.display = 'none';
}

function showAlertModal(title, message) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('alertModal');
    document.getElementById('alertModalTitle').innerText = title;
    document.getElementById('alertModalMessage').innerHTML = message;
    overlay.style.display = 'flex';
    const okBtn = document.getElementById('alertModalOk');
    const closeBtn = document.getElementById('closeAlertModal');
    const onClose = () => { overlay.style.display = 'none'; cleanup(); resolve(); };
    const cleanup = () => {
      okBtn.removeEventListener('click', onClose);
      closeBtn.removeEventListener('click', onClose);
    };
    okBtn.addEventListener('click', onClose);
    closeBtn.addEventListener('click', onClose);
  });
}

function showConfirmModal(title, message) {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-container" style="max-width: 400px;">
        <div class="modal-title">${title}</div>
        <div class="modal-message">${message}</div>
        <div class="modal-buttons">
          <button id="confirmOk" class="modal-btn modal-btn-primary">OK</button>
          <button id="confirmCancel" class="modal-btn modal-btn-secondary">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.style.display = 'flex';
    const okBtn = modal.querySelector('#confirmOk');
    const cancelBtn = modal.querySelector('#confirmCancel');
    const cleanup = () => {
      modal.remove();
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
    };
    const onOk = () => { cleanup(); resolve(true); };
    const onCancel = () => { cleanup(); resolve(false); };
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
  });
}

function showInputModal(title, placeholder = '') {
  return new Promise((resolve) => {
    const overlay = document.getElementById('inputModal');
    document.getElementById('inputModalTitle').innerText = title;
    const field = document.getElementById('inputModalField');
    field.placeholder = placeholder;
    field.value = '';
    overlay.style.display = 'flex';
    const ok = () => { overlay.style.display = 'none'; cleanup(); resolve(field.value.trim()); };
    const cancel = () => { overlay.style.display = 'none'; cleanup(); resolve(null); };
    const cleanup = () => {
      okBtn.removeEventListener('click', ok);
      cancelBtn.removeEventListener('click', cancel);
      closeBtn.removeEventListener('click', cancel);
      field.removeEventListener('keydown', keydown);
    };
    const keydown = (e) => { if (e.key === 'Enter') ok(); if (e.key === 'Escape') cancel(); };
    const okBtn = document.getElementById('inputModalOk');
    const cancelBtn = document.getElementById('inputModalCancel');
    const closeBtn = document.getElementById('closeInputModal');
    okBtn.addEventListener('click', ok);
    cancelBtn.addEventListener('click', cancel);
    closeBtn.addEventListener('click', cancel);
    field.addEventListener('keydown', keydown);
    field.focus();
  });
}

function getLocalDateString(date) {
  // If date is a string, convert it
  if (typeof date === 'string') {
    date = new Date(date);
  }
  
  // If date is invalid, use current date
  if (isNaN(date.getTime())) {
    date = new Date();
  }
  
  // ✅ Use local time instead of UTC
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getUTCDateString(date) {
  if (typeof date === 'string') {
    date = new Date(date);
  }
  if (isNaN(date.getTime())) {
    date = new Date();
  }
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getLocalStartOfDayISO(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0).toISOString();
  }
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function getLocalEndOfDayISO(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length === 3 && !parts.some(isNaN)) {
    return new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59, 999).toISOString();
  }
  const d = new Date(dateStr);
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
}

function getEmployeeName(employeeId) {
  return employeeNameMap[employeeId] || employeeId;
}

function resetBarcodeBuffer() {
  // Reset product barcode buffer
  if (window.barcodeBuffer) window.barcodeBuffer = '';
  if (window.barcodeTimer) {
    clearTimeout(window.barcodeTimer);
    window.barcodeTimer = null;
  }
}

function resetClaimBarcodeBuffer() {
  claimBarcodeBuffer = '';
  if (claimBarcodeTimer) {
    clearTimeout(claimBarcodeTimer);
    claimBarcodeTimer = null;
  }
}

// ==================== STORE SELECTION ====================

function getDistanceFromLatLon(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// ============================================================
// AUTO-SELECT ON LOAD (Dynamic Stores)
// ============================================================
// Monitor changes to selectedCustomer
const originalSetSelectedCustomer = Object.getOwnPropertyDescriptor(window, 'selectedCustomer');
Object.defineProperty(window, 'selectedCustomer', {
  get: function() { return this._selectedCustomer; },
  set: function(value) {
    console.log('🔄 selectedCustomer changed:', {
      from: this._selectedCustomer,
      to: value,
      stack: new Error().stack
    });
    this._selectedCustomer = value;
  },
  configurable: true
});
window._selectedCustomer = null;
// Auto-select store on load
(async function autoSelectOnLoad() {
  loadCompanySettings().catch(console.warn);
  loadAndCacheEmployees().catch(console.warn);
  preloadAllStoresData();
  const storeModal = document.getElementById('storeSelectModal');
  const loginModal = document.getElementById('loginModal');
  const storeDisplaySpan = document.getElementById('selectedStoreDisplay');
  const storeValueHidden = document.getElementById('initialStoreValue');
  const retryBtn = document.getElementById('retryLocationBtn');

  if (!storeDisplaySpan || !storeValueHidden) return;

  // ✅ Get dynamic store names from Supabase
  let storesList = [];
  const storeNames = {};
  try {
    storesList = await fetchStores();
    (storesList || []).forEach(s => {
      storeNames[s.store_id] = s.name;
    });
  } catch (e) {
    console.warn('Could not load stores during startup:', e);
  }

  // ✅ Resume active POS login seamlessly (e.g., returning from Sales Dashboard)
  try {
    const resumed = await tryResumePosSession(storesList);
    if (resumed) {
      return;
    }
  } catch (e) {
    console.warn('Could not resume POS session:', e);
  }

  function showLocationRequiredState(reason) {
    // Strictly keep the PIN pad hidden when location is denied or unavailable
    if (window.autoLoginTimeout) {
      clearTimeout(window.autoLoginTimeout);
      window.autoLoginTimeout = null;
    }
    if (loginModal) loginModal.style.display = 'none';
    if (storeModal) {
      storeModal.style.display = 'flex';
      storeModal.classList.add('location-error');
    }
    const titleEl = storeModal?.querySelector('.location-title');
    const subEl = storeModal?.querySelector('.location-subtitle');

    if (reason === 'denied') {
      if (titleEl) titleEl.textContent = 'Location Required';
      if (subEl) subEl.textContent = 'Allow location access to unlock the PIN pad';
      storeDisplaySpan.innerText = '⚠️ Location permission denied. Enable Location in your browser or iPhone Settings, then tap Retry Location.';
    } else if (reason === 'unsupported') {
      if (titleEl) titleEl.textContent = 'Location Unavailable';
      if (subEl) subEl.textContent = 'GPS is required to open the register';
      storeDisplaySpan.innerText = '⚠️ This device/browser does not support location detection. Please retry from a supported browser.';
    } else if (reason === 'timeout') {
      if (titleEl) titleEl.textContent = 'Location Timed Out';
      if (subEl) subEl.textContent = 'Could not verify your store location';
      storeDisplaySpan.innerText = '⚠️ Location check timed out. Make sure GPS is turned on and tap Retry Location.';
    } else {
      if (titleEl) titleEl.textContent = 'Location Not Found';
      if (subEl) subEl.textContent = 'Allow location access to unlock the PIN pad';
      storeDisplaySpan.innerText = '⚠️ Could not detect your location. Please enable GPS and tap Retry Location.';
    }

    if (retryBtn) retryBtn.style.display = 'inline-block';
  }

  function showLocationCheckingState() {
    if (loginModal) loginModal.style.display = 'none';
    if (storeModal) {
      storeModal.style.display = 'flex';
      storeModal.classList.remove('location-error');
    }
    const titleEl = storeModal?.querySelector('.location-title');
    const subEl = storeModal?.querySelector('.location-subtitle');
    if (titleEl) titleEl.textContent = 'Finding Your Store';
    if (subEl) subEl.textContent = 'Checking GPS location to load the right register';
    storeDisplaySpan.innerText = '📍 Loading location...';
    if (retryBtn) retryBtn.style.display = 'none';
  }

  async function proceedToLogin(storeId) {
    if (loginInProgress) return;
    loginInProgress = true;

    if (window.autoLoginTimeout) clearTimeout(window.autoLoginTimeout);

    initialStore = storeId;
    currentStore = storeId;
    if (storeSelect && storeId) {
      try { storeSelect.value = storeId; } catch (e) {}
    }
    if (storeModal) {
      storeModal.classList.remove('location-error');
      storeModal.style.display = 'none';
    }
    if (loginModal) loginModal.style.display = 'flex';

    const pinInputEl = document.getElementById('pinInput');
    if (pinInputEl) {
      try { pinInputEl.focus({ preventScroll: true }); } catch (e) {
        try { pinInputEl.focus(); } catch (_) {}
      }
    }

    loadAndCacheEmployees().catch(console.warn);

    try {
      const preloaded = preloadedDataMap[storeId];
      if (preloaded && preloaded.products && preloaded.products.length > 0) {
        products = [...preloaded.products].sort((a, b) => a.name.localeCompare(b.name));
        hasLoadedProductsOnce = true;
        productsLoadError = false;
        updateCategoryDropdown();
        renderProductGrid();

        if (preloaded.employees && preloaded.employees.length > 0) {
          employeeNameMap = {};
          soldBySelectCart.innerHTML = '';
          preloaded.employees.forEach(emp => {
            employeeNameMap[emp.id] = emp.name;
            const option = document.createElement('option');
            option.value = emp.id;
            option.textContent = `${emp.name} (ID: ${emp.id})`;
            soldBySelectCart.appendChild(option);
          });
        } else {
          fetchEmployees().then(employees => {
            employeeNameMap = {};
            soldBySelectCart.innerHTML = '';
            employees.forEach(emp => {
              employeeNameMap[emp.id] = emp.name;
              const option = document.createElement('option');
              option.value = emp.id;
              option.textContent = `${emp.name} (ID: ${emp.id})`;
              soldBySelectCart.appendChild(option);
            });
          }).catch(console.warn);
        }
        initialDataPromise = Promise.resolve(true);
      } else {
        await loadInitialData();
      }
    } catch (e) {
      console.warn('Background init error after location verified:', e);
    }
  }

  async function runLocationCheck() {
    showLocationCheckingState();
    let result = { storeId: null, errorReason: 'unavailable' };
    try {
      result = await autoSelectStoreByLocationDynamic({ withStatus: true });
    } catch (e) {
      console.warn('Location detection failed:', e);
      result = { storeId: null, errorReason: 'unavailable' };
    }

    let selectedId = null;
    if (result && result.storeId && storeNames[result.storeId]) {
      selectedId = result.storeId;
      storeDisplaySpan.innerText = `📍 Nearest store: ${storeNames[selectedId]}`;
    } else if (storesList.length > 0) {
      selectedId = storesList[0].store_id;
      storeDisplaySpan.innerText = `📍 Store: ${storesList[0].name}`;
    }

    // Location is optional - if GPS fails/denied, default to first store without blocking
    if (!selectedId && storesList.length > 0) {
      selectedId = storesList[0].store_id;
    }

    if (selectedId) {
      storeValueHidden.value = selectedId;
      window.autoLoginTimeout = setTimeout(() => proceedToLogin(selectedId), 500);
    } else {
      proceedToLogin(storesList[0]?.store_id || 'store_default');
    }
  }

  await runLocationCheck();

  if (retryBtn) {
    retryBtn.onclick = async () => {
      await runLocationCheck();
    };
  }

  const skipBtn = document.getElementById('skipLocationBtn');
  if (skipBtn) {
    skipBtn.onclick = () => {
      if (window.autoLoginTimeout) clearTimeout(window.autoLoginTimeout);
      const fallbackId = storesList.length > 0 ? storesList[0].store_id : 'store_default';
      proceedToLogin(fallbackId);
    };
  }
})();

// ==================== PRODUCTS ====================

const PRODUCT_BASE_COLUMNS = 'id,name,price,category,assigned_store';
const PRODUCT_IMAGE_COLUMNS = 'id,name,price,category,assigned_store,image_url';
const PRODUCT_PHOTO_BUCKETS = ['payment-docs', 'product-images'];
let productImageColumnSupported = null; // null = unknown, true = exists, false = missing
let pendingProductPhotoFile = null;
let pendingProductPhotoPreviewUrl = null;
let pendingProductPhotoRemove = false;

function isMissingImageUrlColumnError(err) {
  if (!err) return false;
  const msg = String(err.message || err.details || err.hint || '').toLowerCase();
  return msg.includes('image_url') && (msg.includes('does not exist') || msg.includes('could not find') || msg.includes('schema cache'));
}

function isSafeImageUrl(url) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return /^https?:\/\//i.test(trimmed) || /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(trimmed);
}

function getProductPhotoMarkup(product, variant = 'card') {
  const safeUrl = isSafeImageUrl(product?.image_url) ? product.image_url.trim() : '';
  const sizeClass = variant === 'inventory'
    ? 'product-photo-thumb inventory-thumb'
    : variant === 'stock-list'
      ? 'product-photo-thumb stock-list-thumb'
      : variant === 'stock-grid'
        ? 'product-photo-thumb stock-grid-thumb'
        : 'product-photo-thumb sales-thumb';
  if (!safeUrl) {
    return `<div class="${sizeClass} is-empty" aria-hidden="true"><span>📦</span></div>`;
  }
  return `<div class="${sizeClass}"><img src="${escapeHtml(safeUrl)}" alt="${escapeHtml(product?.name || 'Product')}" loading="lazy" onerror="this.style.display='none'; this.parentElement.classList.add('is-empty'); this.parentElement.innerHTML='<span>📦</span>';"></div>`;
}

async function fetchProductsRowsWithOptionalImage() {
  if (productImageColumnSupported !== false) {
    const res = await supabase
      .from('products')
      .select(PRODUCT_IMAGE_COLUMNS)
      .order('name');
    if (!res.error) {
      productImageColumnSupported = true;
      return res;
    }
    if (isMissingImageUrlColumnError(res.error)) {
      console.warn('ℹ️ products.image_url column not found yet; loading without product photos.');
      productImageColumnSupported = false;
    } else {
      return res;
    }
  }
  return supabase
    .from('products')
    .select(PRODUCT_BASE_COLUMNS)
    .order('name');
}

function revokePendingProductPhotoObjectUrl() {
  if (pendingProductPhotoPreviewUrl) {
    try { URL.revokeObjectURL(pendingProductPhotoPreviewUrl); } catch (_) {}
    pendingProductPhotoPreviewUrl = null;
  }
}

function setProductPhotoPreview(url, hintText = null) {
  const img = document.getElementById('productPhotoPreviewImg');
  const placeholder = document.getElementById('productPhotoPlaceholder');
  const removeBtn = document.getElementById('removeProductPhotoBtn');
  const hintEl = document.getElementById('productPhotoHint');
  const safeUrl = isSafeImageUrl(url) ? url : '';

  if (img && placeholder) {
    if (safeUrl) {
      img.src = safeUrl;
      img.style.display = 'block';
      placeholder.style.display = 'none';
    } else {
      img.removeAttribute('src');
      img.style.display = 'none';
      placeholder.style.display = 'flex';
    }
  }
  if (removeBtn) {
    removeBtn.style.display = safeUrl ? 'inline-flex' : 'none';
  }
  if (hintEl && hintText !== null) {
    hintEl.textContent = hintText;
  }
}

function resetProductPhotoFormState(existingUrl = '') {
  revokePendingProductPhotoObjectUrl();
  pendingProductPhotoFile = null;
  pendingProductPhotoRemove = false;
  const fileInput = document.getElementById('productPhotoInput');
  if (fileInput) fileInput.value = '';
  const hasExisting = isSafeImageUrl(existingUrl);
  const defaultHint = productImageColumnSupported === false
    ? 'To save photos, run: ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;'
    : (hasExisting ? 'Photo saved. Upload a new photo to replace it.' : 'JPG, PNG or WebP — auto-resized for fast loading.');
  setProductPhotoPreview(hasExisting ? existingUrl : '', defaultHint);
}

function compressProductPhotoFile(file, maxDimension = 720, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file. Please select a JPG, PNG, or WebP image.'));
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;
        if (!width || !height) {
          reject(new Error('Could not read image dimensions.'));
          return;
        }
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas is unavailable in this browser.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        canvas.toBlob(
          blob => {
            if (!blob) {
              reject(new Error('Could not compress image.'));
              return;
            }
            resolve({ blob, dataUrl });
          },
          'image/jpeg',
          quality
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function uploadProductPhoto(file, productId) {
  const { blob, dataUrl } = await compressProductPhotoFile(file, 720, 0.78);
  const safeId = String(productId || 'prod').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filePath = `product-photos/${safeId}_${Date.now()}.jpg`;

  for (const bucket of PRODUCT_PHOTO_BUCKETS) {
    try {
      const { error: uploadErr } = await supabase.storage
        .from(bucket)
        .upload(filePath, blob, {
          contentType: 'image/jpeg',
          cacheControl: '31536000',
          upsert: true
        });
      if (!uploadErr) {
        const { data: pubData } = supabase.storage.from(bucket).getPublicUrl(filePath);
        if (pubData?.publicUrl) {
          return { url: pubData.publicUrl, source: `storage:${bucket}` };
        }
      }
    } catch (storageErr) {
      console.warn(`Storage upload skipped for bucket "${bucket}":`, storageErr?.message || storageErr);
    }
  }

  // Fallback: compact resized JPEG data URL saved directly to products.image_url
  const compact = await compressProductPhotoFile(file, 480, 0.72);
  return { url: compact.dataUrl || dataUrl, source: 'inline' };
}

function ensureProductInventoryMap(product) {
  if (!product) return {};
  if (!product.inventory || typeof product.inventory !== 'object') {
    product.inventory = {};
  }
  return product.inventory;
}

function getProductStockAtStore(product, storeId) {
  if (!product || !storeId) return 0;
  const inv = product.inventory && product.inventory[storeId];
  if (inv && inv.stock !== undefined && inv.stock !== null) {
    return parseInt(inv.stock, 10) || 0;
  }
  return 0;
}

function setProductStoreInventoryLocal(product, storeId, stock, isAvailable) {
  if (!product || !storeId) return;
  const map = ensureProductInventoryMap(product);
  const existing = map[storeId] || { stock: 0, is_available: product.assigned_store === storeId };
  map[storeId] = {
    stock: stock !== undefined && stock !== null ? (parseInt(stock, 10) || 0) : existing.stock,
    is_available: isAvailable !== undefined ? !!isAvailable : existing.is_available
  };
  if (storeId === currentStore && stock !== undefined && stock !== null) {
    product.stock = map[storeId].stock;
  }
}

function isProductAvailableAtStore(product, storeId) {
  if (!product || !storeId) return false;
  const inv = product.inventory && product.inventory[storeId];
  if (inv) {
    return inv.is_available === true;
  }
  return product.assigned_store === storeId;
}

async function fetchAllStoreInventoryRows(storeFilter = null) {
  const pageSize = 1000;
  let allRows = [];
  let from = 0;

  while (true) {
    let query = supabase
      .from('store_inventory')
      .select('store_id,product_id,stock,is_available')
      .range(from, from + pageSize - 1);

    if (storeFilter) {
      query = query.eq('store_id', storeFilter);
    }

    const { data, error } = await query;
    if (error) throw error;

    const batch = data || [];
    allRows = allRows.concat(batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }

  return allRows;
}

function buildInventoryByProductMap(rows) {
  const byProduct = new Map();
  (rows || []).forEach(row => {
    const pid = String(row.product_id);
    if (!byProduct.has(pid)) byProduct.set(pid, {});
    byProduct.get(pid)[row.store_id] = {
      stock: parseInt(row.stock, 10) || 0,
      is_available: row.is_available !== false
    };
  });
  return byProduct;
}

async function upsertStoreInventoryRows(rows) {
  const cleanRows = (rows || []).filter(r => r && r.store_id && r.product_id !== undefined && r.product_id !== null);
  if (cleanRows.length === 0) return { error: null };

  const nowIso = new Date().toISOString();
  // Group by key shape so PostgREST receives uniform columns in each upsert batch
  // (omitting `stock` preserves existing DB stock on conflict; omitting `is_available` preserves availability).
  const groups = new Map();
  cleanRows.forEach(r => {
    const hasStock = r.stock !== undefined;
    const hasAvail = r.is_available !== undefined;
    const shapeKey = `${hasStock ? 'S' : ''}${hasAvail ? 'A' : ''}`;
    const out = {
      store_id: String(r.store_id),
      product_id: String(r.product_id),
      updated_at: nowIso
    };
    if (hasStock) out.stock = parseInt(r.stock, 10) || 0;
    if (hasAvail) out.is_available = !!r.is_available;
    if (!groups.has(shapeKey)) groups.set(shapeKey, []);
    groups.get(shapeKey).push(out);
  });

  const chunkSize = 250;
  for (const payload of groups.values()) {
    for (let i = 0; i < payload.length; i += chunkSize) {
      const chunk = payload.slice(i, i + chunkSize);
      const { error } = await supabase
        .from('store_inventory')
        .upsert(chunk, { onConflict: 'store_id,product_id' });
      if (error) return { error };
    }
  }
  return { error: null };
}

function canManageCurrentStoreInventory() {
  return !!currentEmployee && (currentEmployee.isAdmin || (!!currentEmployee.store && currentStore === currentEmployee.store));
}
function ensureCurrentStoreInventoryAccess() {
  if (canManageCurrentStoreInventory()) return true;
  showAlertModal('Access Denied', 'Inventory access is limited to your assigned store. Ask an administrator to assign your store.');
  return false;
}
function getProductReadColumnsForStore(storeId) {
  return PRODUCT_BASE_COLUMNS;
}

function computeEan8CheckDigit(sevenDigits) {
  const digits = String(sevenDigits).replace(/\D/g, '').padStart(7, '0').slice(0, 7);
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    sum += parseInt(digits[i], 10) * (i % 2 === 0 ? 3 : 1);
  }
  return String((10 - (sum % 10)) % 10);
}

function computeEan13CheckDigit(twelveDigits) {
  const digits = String(twelveDigits).replace(/\D/g, '').padStart(12, '0').slice(0, 12);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(digits[i], 10) * (i % 2 === 0 ? 1 : 3);
  }
  return String((10 - (sum % 10)) % 10);
}

function hashStringDeterministic(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0);
}

function buildProductSkuAndBarcode(rawProd, usedBarcodes = null, usedSkus = null) {
  const rawId = String(rawProd?.id || '');
  const storeSource = String(rawProd?.assigned_store || currentStore || 'POS')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase();
  const storePrefix = (storeSource.slice(0, 3) || 'POS').padEnd(3, 'X');

  const idDigits = rawId.replace(/\D/g, '');
  const tail6 = idDigits.length >= 6 ? idDigits.slice(-6) : String(hashStringDeterministic(rawId) % 1000000).padStart(6, '0');

  let sku = rawProd?.sku ? String(rawProd.sku).trim() : `${storePrefix}-${tail6}`;
  let offset = 0;
  if (usedSkus) {
    while (usedSkus.has(sku)) {
      offset++;
      const bumped = String((parseInt(tail6, 10) + offset) % 1000000).padStart(6, '0');
      sku = `${storePrefix}-${bumped}`;
    }
    usedSkus.add(sku);
  }

  let barcode = rawProd?.barcode ? String(rawProd.barcode).trim() : '';
  if (!/^\d{8}$/.test(barcode) && !/^\d{13}$/.test(barcode)) {
    // Generate compact 8-digit EAN-8 barcode (in-store prefix '2' + 6 digits + check digit)
    let seq6 = hashStringDeterministic(rawId + '|' + sku) % 1000000;
    let body7 = '2' + String(seq6).padStart(6, '0');
    barcode = body7 + computeEan8CheckDigit(body7);
    if (usedBarcodes) {
      while (usedBarcodes.has(barcode)) {
        seq6 = (seq6 + 1) % 1000000;
        body7 = '2' + String(seq6).padStart(6, '0');
        barcode = body7 + computeEan8CheckDigit(body7);
      }
    }
  }
  if (usedBarcodes) usedBarcodes.add(barcode);

  return { sku, barcode };
}

function renderEan13BarcodeSvg(code, options = {}) {
  const digits = String(code || '').replace(/\D/g, '');
  if (digits.length !== 8 && digits.length !== 13) return '';

  const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
  const R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
  const PARITY = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];

  let bits = '101';
  if (digits.length === 8) {
    // EAN-8: 4 L-encoded digits + center guard + 4 R-encoded digits (67 modules total)
    for (let i = 0; i < 4; i++) {
      bits += L[parseInt(digits[i], 10)];
    }
    bits += '01010';
    for (let i = 4; i < 8; i++) {
      bits += R[parseInt(digits[i], 10)];
    }
  } else {
    // EAN-13 fallback for any existing saved 13-digit barcodes (95 modules total)
    const first = parseInt(digits[0], 10);
    const pattern = PARITY[first];
    for (let i = 1; i <= 6; i++) {
      const d = parseInt(digits[i], 10);
      bits += pattern[i - 1] === 'L' ? L[d] : G[d];
    }
    bits += '01010';
    for (let i = 7; i <= 12; i++) {
      bits += R[parseInt(digits[i], 10)];
    }
  }
  bits += '101';

  const isEan8 = digits.length === 8;
  const barHeight = options.height || (isEan8 ? 40 : 46);
  const width = options.width || (isEan8 ? 140 : 190);
  const quiet = isEan8 ? 7 : 10;
  const totalUnits = bits.length + quiet * 2;
  const moduleW = width / totalUnits;
  let rects = '';
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') {
      const x = ((i + quiet) * moduleW).toFixed(2);
      const w = (moduleW + 0.05).toFixed(2);
      rects += `<rect x="${x}" y="4" width="${w}" height="${barHeight}" fill="#0f172a"/>`;
    }
  }
  const svgHeight = barHeight + 22;
  const letterSpacing = isEan8 ? '2' : '1.5';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${svgHeight}" width="${width}" height="${svgHeight}" style="background:#ffffff; border-radius:8px; display:inline-block; max-width:100%;">
    <rect x="0" y="0" width="${width}" height="${svgHeight}" fill="#ffffff"/>
    ${rects}
    <text x="${(width / 2).toFixed(1)}" y="${barHeight + 17}" text-anchor="middle" font-family="monospace" font-size="11" font-weight="700" fill="#0f172a" letter-spacing="${letterSpacing}">${escapeHtml(digits)}</text>
  </svg>`;
}

async function fetchProductsFromSheet(force = false) {
  try {
    productsLoadError = false;
    const isNonAdmin = !!currentEmployee && !currentEmployee.isAdmin;
    const viewAll = canViewAllStoreItems();
    if (isNonAdmin && !currentEmployee.store && !viewAll) {
      currentStore = '';
      products = [];
      hasLoadedProductsOnce = true;
      updateCategoryDropdown();
      refreshCategoryHighlighting();
      renderProductGrid();
      return true;
    }

    const store = isNonAdmin ? currentEmployee.store : currentStore;
    currentStore = store;
    const storeSelectEl = document.getElementById('storeSelect');
    if (storeSelectEl && isNonAdmin) storeSelectEl.value = store;

    console.log(`📦 Loading inventory from store_inventory for store: ${viewAll ? 'all' : (store || 'all')}`);

    const [productsRes, invRows] = await Promise.all([
      fetchProductsRowsWithOptionalImage(),
      fetchAllStoreInventoryRows(viewAll ? null : store)
    ]);

    if (productsRes.error) throw productsRes.error;

    const invByProduct = buildInventoryByProductMap(invRows);
    let rawRows = productsRes.data || [];

    if (!viewAll) {
      rawRows = rawRows.filter(p => {
        const storeInv = invByProduct.get(String(p.id))?.[store];
        if (storeInv) return storeInv.is_available === true;
        return p.assigned_store === store;
      });
    }

    // ✅ Build product objects scoped to store unless user has View All Store Items permission
    const usedBarcodes = new Set();
    const usedSkus = new Set();
    products = rawRows.map(p => {
      const codes = buildProductSkuAndBarcode(p, usedBarcodes, usedSkus);
      const rawInv = invByProduct.get(String(p.id)) || {};
      const inventory = {};

      if (!viewAll) {
        const storeInv = rawInv[store];
        inventory[store] = storeInv
          ? { stock: parseInt(storeInv.stock, 10) || 0, is_available: storeInv.is_available === true }
          : { stock: 0, is_available: p.assigned_store === store };
      } else {
        Object.keys(rawInv).forEach(sId => {
          inventory[sId] = {
            stock: parseInt(rawInv[sId].stock, 10) || 0,
            is_available: rawInv[sId].is_available !== false
          };
        });
      }

      const activeViewStore = getProductBrowseStoreId() || store;
      const fallbackStoreStock = (viewAll && p.assigned_store && inventory[p.assigned_store])
        ? inventory[p.assigned_store].stock
        : 0;
      const product = {
        id: p.id,
        name: p.name,
        price: parseFloat(p.price),
        stock: (inventory[activeViewStore] && inventory[activeViewStore].stock) || fallbackStoreStock,
        category: p.category || "General",
        image_url: isSafeImageUrl(p.image_url) ? p.image_url.trim() : null,
        sku: codes.sku,
        barcode: codes.barcode,
        assigned_store: (!viewAll)
          ? (p.assigned_store === store ? store : null)
          : (p.assigned_store || null),
        inventory
      };

      return product;
    });

    hasLoadedProductsOnce = true;
    productsLoadError = false;
    console.log('✅ Products loaded:', products.length);
    updateCategoryDropdown();
    refreshCategoryHighlighting();
    renderProductGrid();
    return true;
  } catch (err) {
    console.error(err);
    hasLoadedProductsOnce = true;
    productsLoadError = true;
    renderProductGrid();
    await showAlertModal('Error', 'Failed to load products.');
    return false;
  }
}
// ==================== STOCK TAKE RENDER FUNCTION ====================

function renderStockTakeProductGrid() {
  if (currentEmployee && !currentEmployee.isAdmin) {
    if (!currentEmployee.store) {
      productGridEl.innerHTML = '<div style="text-align:center; padding:20px;">No store assigned to your account. Ask an administrator to assign your store.</div>';
      productGridEl.className = 'product-list';
      return;
    }
    currentStore = currentEmployee.store;
  }

  const searchTerm = searchInput.value.toLowerCase();

  // Shop-specific stock take list (no categories)
  let filtered = products.filter(p => isProductAvailableAtStore(p, currentStore));
  if (searchTerm) {
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(searchTerm) ||
      (p.sku && p.sku.toLowerCase().includes(searchTerm)) ||
      (p.barcode && p.barcode.toLowerCase().includes(searchTerm))
    );
  }
  
  if (filtered.length === 0) {
    const storeName = getStoreDisplayLabel(currentStore);
    const canAdd = canManageCurrentStoreInventory();
    productGridEl.innerHTML = `
      <div style="text-align:center; padding:32px 20px; grid-column: 1 / -1;">
        <div style="font-size:2rem; margin-bottom:8px;">📦</div>
        <div style="font-weight:600; color:#1e293b; margin-bottom:6px;">No products in ${escapeHtml(storeName)} yet.</div>
        <div style="color:#64748b; font-size:0.9rem; margin-bottom:16px;">Start by adding products for this store.</div>
        ${canAdd ? `<button id="emptyStockTakeAddBtn" style="padding:10px 20px; border-radius:40px; background:#2c7a4b; color:white; border:none; font-weight:600; cursor:pointer;">➕ Add Product</button>` : ''}
      </div>
    `;
    const addBtn = document.getElementById('emptyStockTakeAddBtn');
    if (addBtn) addBtn.addEventListener('click', showAddProductModal);
    productGridEl.className = 'product-list';
    return;
  }
  
  let html = '';
  
  // ✅ Check view mode - use grid or list
  if (viewMode === 'grid') {
    // Grid view for stock take
    filtered.forEach(prod => {
      const isLowStock = prod.stock < LOW_STOCK_THRESHOLD;
      const lowStockClass = isLowStock ? 'low-stock-card' : '';
      const stockTakeDataItem = stockTakeData[prod.id] || null;
      const currentCount = stockTakeDataItem ? stockTakeDataItem.counted_stock : prod.stock;
      const diff = stockTakeDataItem ? stockTakeDataItem.difference : 0;
      const diffColor = diff > 0 ? '#2c7a4b' : diff < 0 ? '#dc2626' : '#64748b';
      const diffText = diff > 0 ? `+${diff}` : diff < 0 ? `${diff}` : '✓';
      const diffBg = diff > 0 ? '#f0fdf4' : diff < 0 ? '#fef2f2' : '#f8fafc';
      const borderColor = diff !== 0 ? (diff > 0 ? '#2c7a4b' : '#dc2626') : '#e2e8f0';
      const cardBg = diff !== 0 ? (diff > 0 ? '#f0fdf4' : '#fef2f2') : '#f8fafc';
      
      html += `
        <div class="product-card stock-take-card ${lowStockClass}" data-id="${prod.id}" 
             style="background: ${cardBg}; border: 2px solid ${borderColor}; border-radius: 16px; padding: 12px; text-align: center;">
          ${getProductPhotoMarkup(prod, 'stock-grid')}
          <div class="product-name" style="font-weight: 600; font-size: 0.9rem; margin-bottom: 4px; word-wrap: break-word;">${escapeHtml(prod.name)}</div>
          <div class="product-price" style="font-size: 0.9rem; color: #2c7a4b; margin-bottom: 4px;">RM ${prod.price.toFixed(2)}</div>
          <div style="font-size: 0.75rem; margin-bottom: 8px;">
            System: ${prod.stock}
            <span class="diff-badge" style="display: inline-block; margin-left: 4px; padding: 1px 6px; border-radius: 10px; font-size: 0.65rem; color: ${diffColor}; background: ${diffBg}; border: 1px solid ${diffColor};">
              ${diffText}
            </span>
          </div>
          <div style="display: flex; align-items: center; gap: 6px; justify-content: center;">
            <button class="stock-take-btn" data-id="${prod.id}" data-action="dec" 
                    style="background: #f1f5f9; border: none; width: 30px; height: 30px; border-radius: 30px; font-weight: bold; font-size: 1.1rem; cursor: pointer; touch-action: manipulation;">−</button>
            <input type="number" class="stock-take-input" data-id="${prod.id}" 
                   value="${currentCount}" step="1" min="0" 
                   style="width: 55px; text-align: center; border-radius: 20px; border: 2px solid ${borderColor}; padding: 4px; background: ${cardBg}; font-size: 0.9rem; font-weight: 600;">
            <button class="stock-take-btn" data-id="${prod.id}" data-action="inc" 
                    style="background: #f1f5f9; border: none; width: 30px; height: 30px; border-radius: 30px; font-weight: bold; font-size: 1.1rem; cursor: pointer; touch-action: manipulation;">+</button>
          </div>
          <div class="stock-hint" style="font-size: 0.65rem; color: ${diffColor}; margin-top: 4px;">
            ${diff !== 0 ? (diff > 0 ? `📈 +${diff}` : `📉 ${diff}`) : '✅ Matches'}
          </div>
        </div>
      `;
    });
    productGridEl.className = 'product-grid';
  } else {
    // List view for stock take
    filtered.forEach(prod => {
      const isLowStock = prod.stock < LOW_STOCK_THRESHOLD;
      const lowStockClass = isLowStock ? 'low-stock-card' : '';
      const stockTakeDataItem = stockTakeData[prod.id] || null;
      const currentCount = stockTakeDataItem ? stockTakeDataItem.counted_stock : prod.stock;
      const diff = stockTakeDataItem ? stockTakeDataItem.difference : 0;
      const diffColor = diff > 0 ? '#2c7a4b' : diff < 0 ? '#dc2626' : '#64748b';
      const diffText = diff > 0 ? `+${diff} higher` : diff < 0 ? `${diff} lower` : '✓ Matches';
      const diffBg = diff > 0 ? '#f0fdf4' : diff < 0 ? '#fef2f2' : '#f8fafc';
      const borderColor = diff !== 0 ? (diff > 0 ? '#2c7a4b' : '#dc2626') : '#e2e8f0';
      const cardBg = diff !== 0 ? (diff > 0 ? '#f0fdf4' : '#fef2f2') : '#f8fafc';
      
      html += `
        <div class="product-card stock-take-card ${lowStockClass}" data-id="${prod.id}" 
             style="border: 2px solid ${borderColor}; background: ${cardBg}; padding: 16px 20px;">
          ${getProductPhotoMarkup(prod, 'stock-list')}
          <div class="product-name" style="font-size: 1rem; font-weight: 600; margin-bottom: 4px;">${escapeHtml(prod.name)}</div>
          <div class="product-price" style="font-size: 0.9rem; color: #2c7a4b; margin-bottom: 4px;">RM ${prod.price.toFixed(2)}</div>
          <div class="product-stock" style="font-size: 0.85rem; margin-bottom: 8px;">
            System: ${prod.stock}
            <span class="diff-badge" style="display: inline-block; margin-left: 8px; padding: 2px 10px; border-radius: 20px; font-size: 0.75rem; color: ${diffColor}; background: ${diffBg}; border: 1px solid ${diffColor};">
              ${diffText}
            </span>
          </div>
          <div class="inventory-controls" style="display: flex; align-items: center; gap: 8px; justify-content: center; margin-top: 8px;">
            <button class="stock-take-btn" data-id="${prod.id}" data-action="dec" 
                    style="background: #f1f5f9; border: none; width: 32px; height: 32px; border-radius: 30px; font-weight: bold; font-size: 1.2rem; cursor: pointer; touch-action: manipulation;">−</button>
            <input type="number" class="stock-take-input" data-id="${prod.id}" 
                   value="${currentCount}" step="1" min="0" 
                   style="width: 70px; text-align: center; border-radius: 20px; border: 2px solid ${borderColor}; padding: 6px; background: ${cardBg}; font-size: 1rem; font-weight: 600;">
            <button class="stock-take-btn" data-id="${prod.id}" data-action="inc" 
                    style="background: #f1f5f9; border: none; width: 32px; height: 32px; border-radius: 30px; font-weight: bold; font-size: 1.2rem; cursor: pointer; touch-action: manipulation;">+</button>
          </div>
          <div class="stock-hint" style="font-size: 0.75rem; color: ${diffColor}; margin-top: 4px; text-align: center;">
            ${diff !== 0 ? (diff > 0 ? `📈 Counted ${diff} more than system` : `📉 Counted ${Math.abs(diff)} less than system`) : '✅ Count matches system'}
          </div>
        </div>
      `;
    });
    productGridEl.className = 'product-list';
  }
  
  productGridEl.innerHTML = html;
  
  // ✅ Attach events AFTER rendering
  attachStockTakeEvents();
  updateStockTakeSummary();
}
function renderProductGrid() {
  const searchTerm = searchInput.value.toLowerCase();
  const isAdminUser = !!(currentEmployee && currentEmployee.isAdmin);
  const canBrowseAllStores = canViewAllStoreItems();
  const activeBrowseStore = getProductBrowseStoreId();

  // ============================================================
  // Stock Take Mode
  // ============================================================
  if (stockTakeMode) {
    renderStockTakeProductGrid();
    return;
  }

  const backBtn = document.getElementById('backToCategoriesBtn');

  if (currentEmployee && !currentEmployee.isAdmin && !currentEmployee.store && !canBrowseAllStores) {
    if (backBtn) backBtn.style.display = 'none';
    productGridEl.innerHTML = '<div style="text-align:center; padding:20px;">No store assigned to your account. Ask an administrator to assign your store.</div>';
    productGridEl.className = viewMode === 'grid' ? 'product-grid' : 'product-list';
    return;
  }

  // ============================================================
  // Loading / Error States
  // ============================================================
  if (!hasLoadedProductsOnce) {
    if (backBtn) backBtn.style.display = 'none';
    productGridEl.innerHTML = '<div style="text-align:center; padding:24px; grid-column: 1 / -1; color:#64748b;">⏳ Loading products...</div>';
    productGridEl.className = viewMode === 'grid' ? 'product-grid' : 'product-list';
    return;
  }

  if (productsLoadError) {
    if (backBtn) backBtn.style.display = 'none';
    productGridEl.innerHTML = `
      <div style="text-align:center; padding:24px; grid-column: 1 / -1;">
        <div style="color:#ef4444; margin-bottom:10px;">⚠️ Could not load products.</div>
        <button id="retryLoadProductsBtn" style="padding:8px 18px; border-radius:40px; background:#3b82f6; color:white; border:none; cursor:pointer; font-weight:600;">Retry</button>
      </div>
    `;
    const retryBtn = document.getElementById('retryLoadProductsBtn');
    if (retryBtn) retryBtn.addEventListener('click', async () => await fetchProductsFromSheet(true));
    productGridEl.className = viewMode === 'grid' ? 'product-grid' : 'product-list';
    return;
  }

  // ============================================================
  // ADMIN / MASTER STORE CATEGORY CARDS VIEW ("Stores as Categories")
  // ============================================================
  const showStoreBrowser = inventoryMode ? isAdminUser : canBrowseAllStores;
  const showingStoreCategories = showStoreBrowser && adminStoreBrowseMode && !searchTerm && !lowStockFilterActive && (inventoryMode ? !showAllProductsInInventory : storeFilterActive);
  if (showingStoreCategories) {
    if (backBtn) backBtn.style.display = 'none';
    const activeStores = sortStoresWithMasterFirst((stores || []).filter(s => s.is_active !== false));

    let html = '';
    activeStores.forEach(s => {
      const storeProducts = products.filter(p => isProductAvailableAtStore(p, s.store_id));
      const count = storeProducts.length;
      const emoji = getStoreEmoji(s.store_id);
      const isCurrent = s.store_id === (inventoryMode ? currentStore : activeBrowseStore);
      html += `
        <div class="category-card admin-store-category-card" data-store="${escapeHtml(s.store_id)}" style="${isCurrent ? 'border-color:#2c7a4b; box-shadow:0 4px 12px rgba(44,122,75,0.12);' : ''}">
          <div class="category-card-image" style="font-size:2.4rem;">${emoji}</div>
          <div class="category-card-name">${escapeHtml(s.name)}</div>
          <div class="category-card-count">${count === 0 ? 'No products yet' : `${count} product${count === 1 ? '' : 's'}`}</div>
        </div>
      `;
    });

    productGridEl.innerHTML = html;
    productGridEl.className = 'product-grid';

    document.querySelectorAll('.admin-store-category-card').forEach(card => {
      card.addEventListener('click', () => {
        selectStoreAsAdminCategory(card.dataset.store);
      });
    });
    return;
  }

  if (backBtn) {
    backBtn.style.display = (showStoreBrowser && (inventoryMode ? !showAllProductsInInventory : storeFilterActive)) ? 'inline-block' : 'none';
  }

  // Apply store-specific filters (no product categories)
  let filtered = products.slice();

  // 1. Store filter (locked unless user is Super Admin, Master Store member, or has View All Store Items permission)
  const scopeStoreId = inventoryMode ? currentStore : activeBrowseStore;
  const filteringToSingleStore = (currentEmployee && !(inventoryMode ? isAdminUser : canBrowseAllStores)) || (inventoryMode ? !showAllProductsInInventory : storeFilterActive);
  if (filteringToSingleStore) {
    filtered = filtered.filter(p => isProductAvailableAtStore(p, scopeStoreId));
  }

  // 2. Search filter (Name, SKU, Barcode, or ID)
  if (searchTerm) {
    filtered = filtered.filter(p =>
      p.name.toLowerCase().includes(searchTerm) ||
      (p.sku && p.sku.toLowerCase().includes(searchTerm)) ||
      (p.barcode && p.barcode.toLowerCase().includes(searchTerm)) ||
      String(p.id || '').toLowerCase().includes(searchTerm)
    );
  }

  // 3. Low stock filter
  if (lowStockFilterActive) {
    filtered = filtered.filter(p => p.stock < LOW_STOCK_THRESHOLD);
  }

  // ============================================================
  // Empty State ("Start by adding products")
  // ============================================================
  if (filtered.length === 0) {
    const storeName = getStoreDisplayLabel(scopeStoreId);
    const hasFilter = Boolean(searchTerm || lowStockFilterActive);
    const canAdd = canManageCurrentStoreInventory();
    const title = hasFilter
      ? `No matching products in ${escapeHtml(storeName)}.`
      : `No products in ${escapeHtml(storeName)} yet.`;
    const subtitle = hasFilter
      ? 'Try clearing your search or filters, or add a new product.'
      : 'Start by adding products to this store.';

    productGridEl.innerHTML = `
      <div style="text-align:center; padding:36px 20px; grid-column: 1 / -1;">
        <div style="font-size:2.4rem; margin-bottom:10px;">🛍️</div>
        <div style="font-size:1.05rem; font-weight:700; color:#1e293b; margin-bottom:6px;">${title}</div>
        <div style="color:#64748b; font-size:0.9rem; margin-bottom:18px;">${subtitle}</div>
        <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
          ${canAdd ? `<button id="emptyAddProductBtn" style="padding:10px 22px; border-radius:40px; background:#2c7a4b; color:white; border:none; font-weight:600; cursor:pointer; font-size:0.95rem;">➕ Add Product</button>` : ''}
          ${hasFilter ? `<button id="emptyClearFilterBtn" style="padding:10px 18px; border-radius:40px; background:#f1f5f9; color:#334155; border:1px solid #cbd5e1; font-weight:600; cursor:pointer; font-size:0.9rem;">Clear Filters</button>` : ''}
        </div>
      </div>
    `;
    const addBtn = document.getElementById('emptyAddProductBtn');
    if (addBtn) addBtn.addEventListener('click', showAddProductModal);
    const clearBtn = document.getElementById('emptyClearFilterBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        lowStockFilterActive = false;
        const lowBtn = document.getElementById('lowStockToggleBtn');
        if (lowBtn) lowBtn.classList.remove('active');
        renderProductGrid();
      });
    }
    productGridEl.className = viewMode === 'grid' ? 'product-grid' : 'product-list';
    return;
  }

  // ============================================================
  // Build product cards
  // ============================================================
  let html = '';

  // Show store filter indicator - ONLY in inventory mode
  if (inventoryMode && storeFilterActive && !showAllProductsInInventory) {
    const storeNames = {};
    stores.forEach(s => { storeNames[s.store_id] = s.name; });
    const productCount = filtered.length;
    html += `<div style="font-size:0.8rem; color:#64748b; margin-bottom:12px; padding:6px 14px; background:#f1f5f9; border-radius:20px; display:inline-block;">
      📍 Showing ${productCount} product(s) available at ${storeNames[currentStore] || currentStore}
    </div>`;
  }

  // ============================================================
  // INVENTORY MODE - Store-specific stock, price, edit & remove
  // ============================================================
  if (inventoryMode) {
    const isAdminUser = !currentEmployee || currentEmployee.isAdmin;
    filtered.forEach(prod => {
      const isLowStock = prod.stock < LOW_STOCK_THRESHOLD;
      const lowStockClass = isLowStock ? 'low-stock-card' : '';

      const inventoryStores = !isAdminUser
        ? stores.filter(s => s.store_id === currentStore)
        : sortStoresWithMasterFirst(stores);
      let anyStoreAvailable = false;
      inventoryStores.forEach(s => {
        if (isProductAvailableAtStore(prod, s.store_id)) {
          anyStoreAvailable = true;
        }
      });

      const priceControlHtml = `<div style="display: flex; align-items: center; gap: 6px; margin: 6px 0;">
        <span style="font-size: 0.85rem; color: #64748b; font-weight: 600;">RM</span>
        <input type="number" class="price-input-auto" data-id="${prod.id}" 
               value="${prod.price.toFixed(2)}" step="0.01" min="0" 
               style="width: 110px; padding: 6px 10px; border-radius: 8px; border: 2px solid #cbd5e1; font-size: 1.1rem; font-weight: 700; color: #2c7a4b; text-align: right; background: white; transition: border-color 0.2s, background 0.2s;">
        <span class="price-save-status" data-id="${prod.id}" style="font-size: 0.7rem; color: #94a3b8; min-width: 60px;">✓ Saved</span>
      </div>`;

      const storeBoxHtml = isAdminUser
        ? `<div style="display: flex; flex-direction: column; gap: 6px; background: #f8fafc; padding: 8px 12px; border-radius: 12px; border: 1px solid #e2e8f0; min-width: 140px;">
            <div style="font-size: 0.7rem; font-weight: 600; color: #64748b; text-align: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;">AVAILABLE AT</div>
            ${inventoryStores.map(store => {
              const isAvailable = isProductAvailableAtStore(prod, store.store_id);
              const isAssigned = prod.assigned_store === store.store_id;
              const storeName = store.name;
              const emoji = getStoreEmoji(store.store_id);

              const badge = isAssigned
                ? `<span style="background: linear-gradient(135deg, #f59e0b, #d97706); color: white; padding: 1px 8px; border-radius: 10px; font-size: 0.6rem; font-weight: 700; letter-spacing: 0.3px; margin-left: 4px; box-shadow: 0 1px 3px rgba(245,158,11,0.4);">⭐ STORE</span>`
                : '';

              const bg = isAssigned
                ? 'rgba(245, 158, 11, 0.12)'
                : (isAvailable ? 'rgba(44, 122, 75, 0.08)' : 'rgba(239, 68, 68, 0.08)');

              const border = isAssigned
                ? '1px solid rgba(245, 158, 11, 0.5)'
                : '1px solid transparent';

              return `
                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 0.85rem; padding: 3px 6px; border-radius: 6px; transition: background 0.2s; background: ${bg}; border: ${border};">
                  <input type="checkbox" 
                         class="store-availability-checkbox" 
                         data-product="${prod.id}" 
                         data-store="${store.store_id}" 
                         ${isAvailable ? 'checked' : ''} 
                         style="width: 18px; height: 18px; cursor: pointer; accent-color: #3b82f6;">
                  <span>${emoji} ${escapeHtml(storeName)}</span>
                  ${badge}
                  <span style="margin-left: auto; font-size: 0.7rem; color: ${isAvailable ? '#2c7a4b' : '#ef4444'};">${isAvailable ? '✅' : '❌'}</span>
                </label>
              `;
            }).join('')}
          </div>`
        : `<div style="display: flex; flex-direction: column; gap: 6px; background: #f0fdf4; padding: 8px 12px; border-radius: 12px; border: 1px solid #bbf7d0; min-width: 140px;">
            <div style="font-size: 0.7rem; font-weight: 600; color: #166534; text-align: center; border-bottom: 1px solid #bbf7d0; padding-bottom: 4px;">MY STORE</div>
            ${inventoryStores.map(store => {
              const emoji = getStoreEmoji(store.store_id);
              return `<div style="display:flex; align-items:center; gap:6px; font-size:0.85rem; font-weight:600; color:#166534; padding: 3px 4px;">
                <span>${emoji} ${escapeHtml(store.name)}</span>
                <span style="margin-left:auto;">✅</span>
              </div>`;
            }).join('')}
          </div>`;

      html += `<div class="product-card ${lowStockClass}" data-id="${prod.id}" style="padding: 16px; ${!anyStoreAvailable ? 'opacity: 0.6; border-color: #ef4444;' : ''}">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 10px;">
          ${getProductPhotoMarkup(prod, 'inventory')}
          <div style="flex: 1; min-width: 150px;">
            <div class="product-name" style="font-weight: 600; font-size: 1rem;">${escapeHtml(prod.name)} ${!anyStoreAvailable ? '🚫' : ''}</div>
            <div style="font-size: 0.72rem; color: #475569; font-family: monospace; margin-top: 2px;">🏷️ SKU: <strong>${escapeHtml(prod.sku)}</strong> · Barcode: <strong>${escapeHtml(prod.barcode)}</strong></div>
            ${priceControlHtml}
            <div style="font-size: 0.8rem; margin-top: 4px;">
              📦 Stock: <strong>${prod.stock}</strong>
              ${prod.stock <= 0 ? ' 🔴 OUT OF STOCK' : prod.stock < 5 ? ' ⚠️ Low Stock' : ''}
            </div>
            ${!anyStoreAvailable ? '<div style="font-size:0.75rem; color:#ef4444; margin-top:4px;">⚠️ Not available at any store</div>' : ''}
          </div>
          ${storeBoxHtml}
        </div>
        <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 6px;">
            <button class="inventory-btn dec-stock" data-id="${prod.id}" style="background: #f1f5f9; border: none; width: 30px; height: 30px; border-radius: 30px; font-weight: bold; font-size: 1.1rem; cursor: pointer; touch-action: manipulation;">−</button>
            <input type="number" class="stock-input" data-id="${prod.id}" value="${prod.stock}" step="1" min="0" style="width: 60px; text-align: center; border-radius: 20px; border: 1px solid #cbd5e1; padding: 4px 6px; font-size: 0.9rem; font-weight: 600;">
            <button class="inventory-btn inc-stock" data-id="${prod.id}" style="background: #f1f5f9; border: none; width: 30px; height: 30px; border-radius: 30px; font-weight: bold; font-size: 1.1rem; cursor: pointer; touch-action: manipulation;">+</button>
          </div>
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <button class="card-barcode-btn" data-id="${prod.id}" style="background: #f0fdfa; color: #0f766e; border: 1px solid #99f6e4; border-radius: 20px; padding: 5px 12px; font-size: 0.8rem; font-weight: 600; cursor: pointer;">🏷️ Barcode</button>
            <button class="card-edit-product-btn" data-id="${prod.id}" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; border-radius: 20px; padding: 5px 12px; font-size: 0.8rem; font-weight: 600; cursor: pointer;">✏️ Edit</button>
            <button class="card-remove-product-btn" data-id="${prod.id}" style="background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; border-radius: 20px; padding: 5px 12px; font-size: 0.8rem; font-weight: 600; cursor: pointer;">🗑️ Remove</button>
          </div>
        </div>
      </div>`;
    });

    productGridEl.innerHTML = html;
    productGridEl.className = viewMode === 'grid' ? 'product-grid' : 'product-list';

    attachInventoryEvents();
    attachAutoPriceUpdateEvents();
    if (isAdminUser) {
      attachStoreAvailabilityEvents();
    }
    document.querySelectorAll('.card-barcode-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const prod = products.find(p => String(p.id) === String(btn.dataset.id));
        if (prod) openBarcodeLabelsModal([prod]);
      });
    });
    document.querySelectorAll('.card-edit-product-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        showEditProductModal(btn.dataset.id);
      });
    });
    document.querySelectorAll('.card-remove-product-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteProductFromStore(btn.dataset.id);
      });
    });

    return;
  }

  // ============================================================
  // NORMAL SALES MODE - Direct shop-specific products (no category)
  // ============================================================
  filtered.forEach(prod => {
    let additionalClass = '';
    if (prod.stock <= 0) {
      additionalClass = 'out-of-stock-card';
    }

    let assignedBadge = '';
    if (currentEmployee && canViewAllStoreItems() && !storeFilterActive && prod.assigned_store) {
      const s = stores.find(x => x.store_id === prod.assigned_store);
      const name = s ? s.name : prod.assigned_store;
      const emoji = getStoreEmoji(prod.assigned_store);
      assignedBadge = ` <span style="background:rgba(245,158,11,0.15); color:#b45309; font-size:0.65rem; padding:2px 8px; border-radius:10px; margin-left:4px; font-weight:600;">${emoji} ${escapeHtml(name)}</span>`;
    }

    const stockStoreKey = (canBrowseAllStores && storeFilterActive) ? activeBrowseStore : (prod.assigned_store || activeBrowseStore);
    const displayStock = (prod.inventory && prod.inventory[stockStoreKey])
      ? getProductStockAtStore(prod, stockStoreKey)
      : prod.stock;
    const stockStatus = displayStock <= 0 ? '🔴 Out of Stock' : `📦 Stock: ${displayStock}`;

    html += `<div class="product-card sales-product-card ${additionalClass}" data-id="${prod.id}">
      ${getProductPhotoMarkup(prod, 'card')}
      <div class="product-card-body">
        <div class="product-name">${escapeHtml(prod.name)}${assignedBadge}</div>
        <div class="product-price">RM ${prod.price.toFixed(2)}</div>
        <div class="product-stock">${stockStatus}</div>
        <div style="font-size:0.7rem; color:#64748b; font-family:monospace; margin-top:4px;">🏷️ ${escapeHtml(prod.sku)} · ${escapeHtml(prod.barcode)}</div>
      </div>
    </div>`;
  });

  productGridEl.innerHTML = html;
  productGridEl.className = viewMode === 'grid' ? 'product-grid' : 'product-list';

  // Attach normal mode event listeners (click to add to cart)
  document.querySelectorAll('.product-card').forEach(card => {
    const productId = card.dataset.id;
    const product = products.find(p => p.id == productId);
    if (product) {
      card.addEventListener('click', (e) => {
        if (!inventoryMode) {
          addToCart(product);
        }
      });
    }
  });
}
// ============================================================
// HELPER FUNCTIONS FOR INVENTORY MODE
// ============================================================
// ==================== AUTO-SAVE PRICE UPDATE FUNCTIONS ====================

// ==================== AUTO-SAVE PRICE UPDATE FUNCTIONS ====================

// Debounce map for price saves
const priceDebounceMap = {};

function attachAutoPriceUpdateEvents() {
  document.querySelectorAll('.price-input-auto').forEach(input => {
    const productId = input.dataset.id;
    
    // Remove old listeners to prevent duplicates
    if (input._priceInputHandler) {
      input.removeEventListener('input', input._priceInputHandler);
    }
    if (input._priceBlurHandler) {
      input.removeEventListener('blur', input._priceBlurHandler);
    }
    if (input._priceKeydownHandler) {
      input.removeEventListener('keydown', input._priceKeydownHandler);
    }
    
    // Create new handlers
    input._priceInputHandler = function(e) {
      const product = products.find(p => p.id == productId);
      if (!product) return;
      
      const newPrice = parseFloat(this.value);
      
      // Validate
      if (isNaN(newPrice) || newPrice < 0) {
        this.style.borderColor = '#ef4444';
        this.style.boxShadow = '0 0 0 4px rgba(239, 68, 68, 0.15)';
        updatePriceStatus(productId, false, '⚠️ Invalid');
        return;
      }
      
      // Remove error state
      this.style.borderColor = '#cbd5e1';
      this.style.boxShadow = 'none';
      
      // Only trigger save if price changed
      if (newPrice !== product.price) {
        updatePriceStatus(productId, false, '⏳ Saving...');
        debouncePriceSave(productId, this);
      }
    };
    
    input._priceBlurHandler = function(e) {
      const product = products.find(p => p.id == productId);
      if (!product) return;
      
      const newPrice = parseFloat(this.value);
      
      // Only update if price actually changed and is valid
      if (!isNaN(newPrice) && newPrice !== product.price && newPrice >= 0) {
        // Clear any pending debounce and save immediately
        if (priceDebounceMap[productId]) {
          clearTimeout(priceDebounceMap[productId]);
          delete priceDebounceMap[productId];
        }
        updateProductPriceAuto(productId, this);
      } else if (!isNaN(newPrice) && newPrice >= 0) {
        // Reset display if same or invalid
        this.value = product.price.toFixed(2);
        updatePriceStatus(productId, true);
      }
    };
    
    input._priceKeydownHandler = function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const product = products.find(p => p.id == productId);
        if (!product) return;
        
        const newPrice = parseFloat(this.value);
        if (!isNaN(newPrice) && newPrice >= 0 && newPrice !== product.price) {
          // Clear any pending debounce
          if (priceDebounceMap[productId]) {
            clearTimeout(priceDebounceMap[productId]);
            delete priceDebounceMap[productId];
          }
          updateProductPriceAuto(productId, this);
        } else {
          this.value = product.price.toFixed(2);
          updatePriceStatus(productId, true);
        }
      }
    };
    
    input.addEventListener('input', input._priceInputHandler);
    input.addEventListener('blur', input._priceBlurHandler);
    input.addEventListener('keydown', input._priceKeydownHandler);
  });
}

function debouncePriceSave(productId, input) {
  // Clear existing debounce
  if (priceDebounceMap[productId]) {
    clearTimeout(priceDebounceMap[productId]);
    delete priceDebounceMap[productId];
  }
  
  // Set new debounce (500ms delay)
  priceDebounceMap[productId] = setTimeout(async () => {
    await updateProductPriceAuto(productId, input);
    delete priceDebounceMap[productId];
  }, 500);
}

async function updateProductPriceAuto(productId, input) {
  if (!ensureCurrentStoreInventoryAccess()) return false;
  const newPrice = parseFloat(input.value);
  
  // Validate
  if (isNaN(newPrice) || newPrice < 0) {
    const product = products.find(p => p.id == productId);
    if (product) {
      input.value = product.price.toFixed(2);
      input.style.borderColor = '#ef4444';
      input.style.boxShadow = '0 0 0 4px rgba(239, 68, 68, 0.15)';
      updatePriceStatus(productId, false, '⚠️ Invalid');
    }
    return false;
  }
  
  // Find the product
  const product = products.find(p => p.id == productId);
  if (!product) {
    return false;
  }
  if (currentEmployee && !currentEmployee.isAdmin && !isProductAvailableAtStore(product, currentStore)) {
    return false;
  }
  
  // Check if price actually changed
  const oldPrice = product.price;
  if (Math.abs(newPrice - oldPrice) < 0.001) {
    updatePriceStatus(productId, true);
    return true;
  }
  
  try {
    // Update in Supabase
    const { data, error } = await supabase
      .from('products')
      .update({ 
        price: newPrice 
      })
      .eq('id', productId)
      .select();
    
    if (error) {
      throw error;
    }
    
    // Update local product object
    product.price = newPrice;
    input.value = newPrice.toFixed(2);
    
    // Store the old price for reverting if needed
    input.dataset.oldPrice = oldPrice;
    
    // Show success state
    input.style.borderColor = '#10b981';
    input.style.boxShadow = '0 0 0 4px rgba(16, 185, 129, 0.2)';
    updatePriceStatus(productId, true, '✅ Saved');
    
    // Reset border after 1.5 seconds
    setTimeout(() => {
      if (input) {
        input.style.borderColor = '#cbd5e1';
        input.style.boxShadow = 'none';
      }
    }, 1500);
    
    // Sync after price update
    if (window._priceSyncTimeout) {
      clearTimeout(window._priceSyncTimeout);
    }
    window._priceSyncTimeout = setTimeout(async () => {
      try {
        await backgroundSync(true);
      } catch (syncErr) {
        // Silent fail - don't show errors to user
      }
      window._priceSyncTimeout = null;
    }, 1000);
    
    return true;
    
  } catch (err) {
    // Revert the local product price
    product.price = oldPrice;
    input.value = oldPrice.toFixed(2);
    
    // Show error state
    input.style.borderColor = '#ef4444';
    input.style.boxShadow = '0 0 0 4px rgba(239, 68, 68, 0.15)';
    updatePriceStatus(productId, false, '❌ Failed');
    
    setTimeout(() => {
      if (input) {
        input.style.borderColor = '#cbd5e1';
        input.style.boxShadow = 'none';
        updatePriceStatus(productId, true);
      }
    }, 3000);
    
    return false;
  }
}

function updatePriceStatus(productId, isSaved, customMessage = null) {
  const statusElements = document.querySelectorAll(`.price-save-status[data-id="${productId}"]`);
  
  statusElements.forEach(status => {
    if (customMessage) {
      status.textContent = customMessage;
      if (customMessage.includes('✅') || customMessage === '✓ Saved' || customMessage === '✅ Saved') {
        status.style.color = '#10b981';
      } else if (customMessage.includes('⚠️') || customMessage.includes('❌')) {
        status.style.color = '#ef4444';
      } else if (customMessage.includes('⏳')) {
        status.style.color = '#f59e0b';
      }
    } else if (isSaved) {
      status.textContent = '✅ Saved';
      status.style.color = '#10b981';
    } else {
      status.textContent = '⏳ Saving...';
      status.style.color = '#f59e0b';
    }
  });
}
function attachInventoryEvents() {
  // Stock decrement buttons
  document.querySelectorAll('.dec-stock').forEach(btn => {
    btn.removeEventListener('click', handleDecStock);
    btn.addEventListener('click', handleDecStock);
  });
  
  // Stock increment buttons
  document.querySelectorAll('.inc-stock').forEach(btn => {
    btn.removeEventListener('click', handleIncStock);
    btn.addEventListener('click', handleIncStock);
  });
  
  // Stock input change
  document.querySelectorAll('.stock-input').forEach(input => {
    input.removeEventListener('change', handleStockInputChange);
    input.addEventListener('change', handleStockInputChange);
  });
}

function handleDecStock(e) {
  const id = this.dataset.id;
  const input = document.querySelector(`.stock-input[data-id="${id}"]`);
  if (input) {
    let newVal = parseInt(input.value) - 1;
    if (isNaN(newVal)) newVal = 0;
    if (newVal < 0) newVal = 0;
    updateStockForProduct(id, newVal, -1);
  }
  e.stopPropagation();
}

function handleIncStock(e) {
  const id = this.dataset.id;
  const input = document.querySelector(`.stock-input[data-id="${id}"]`);
  if (input) {
    let newVal = parseInt(input.value) + 1;
    if (isNaN(newVal)) newVal = 0;
    updateStockForProduct(id, newVal, 1);
  }
  e.stopPropagation();
}

function handleStockInputChange(e) {
  const id = this.dataset.id;
  let newVal = parseInt(this.value);
  if (isNaN(newVal)) newVal = 0;
  if (newVal < 0) newVal = 0;
  const product = products.find(p => p.id == id);
  if (product) {
    const delta = newVal - product.stock;
    updateStockForProduct(id, newVal, delta);
  }
  e.stopPropagation();
}

function attachStoreAvailabilityEvents() {
  document.querySelectorAll('.store-availability-checkbox').forEach(cb => {
    cb.removeEventListener('change', handleAvailabilityChange);
    cb.addEventListener('change', handleAvailabilityChange);
  });
}

async function handleAvailabilityChange(e) {
  e.stopPropagation();
  if (!ensureCurrentStoreInventoryAccess()) { this.checked = !this.checked; return; }
  const cb = this;
  const productId = cb.dataset.product;
  const store = cb.dataset.store;
  const isChecked = cb.checked;
  if (currentEmployee && !currentEmployee.isAdmin && store !== currentEmployee.store) { cb.checked = !isChecked; return; }

  // Find product
  const product = products.find(p => p.id == productId);
  if (!product) {
    console.error('❌ Product not found:', productId);
    return;
  }

  const storeObj = stores.find(s => s.store_id === store);
  const prevAvailable = product.inventory && product.inventory[store]
    ? product.inventory[store].is_available
    : undefined;
  const prevAssignedStore = product.assigned_store;

  // ============================================================
  // ✅ RULE B: Block unticking the assigned store
  // ============================================================
  if (!isChecked && product.assigned_store === store) {
    // Revert the checkbox visually
    cb.checked = true;
    cb.disabled = false;

    await showAlertModal(
      '⚠️ Cannot Unassign',
      `<div style="text-align:left;">\
        <p><strong>${escapeHtml(product.name)}</strong> is currently assigned to <strong>${escapeHtml(storeObj ? storeObj.name : store)}</strong>.</p>\
        <p style="margin-top:12px;">To remove this store, first <strong>assign the product to a different store</strong> by ticking that store's checkbox. Then you can untick this one.</p>\
      </div>`
    );
    return;
  }

  // ============================================================
  // ✅ RULE A: Tick a store → becomes the assigned store
  // ============================================================
  let newAssignedStore = null;

  if (isChecked) {
    // Most recently ticked store becomes the assigned store
    if ((!currentEmployee || currentEmployee.isAdmin) && product.assigned_store !== store) {
      newAssignedStore = store;
      product.assigned_store = store;
      console.log(`⭐ ${product.name} → assigned to ${store} (most recent tick wins)`);
    }
    setProductStoreInventoryLocal(product, store, undefined, true);
  } else {
    // Unticking a non-assigned store is fine — just removes availability
    setProductStoreInventoryLocal(product, store, undefined, false);
    console.log(`📤 ${product.name} → unticked at ${store} (not the assigned store)`);
  }

  // ============================================================
  // ✅ OPTIMISTIC UI UPDATE
  // ============================================================
  renderProductGrid();

  // ============================================================
  // ✅ SAVE TO SUPABASE (store_inventory + optional assigned_store)
  // ============================================================
  try {
    const { error: invError } = await upsertStoreInventoryRows([
      { store_id: store, product_id: productId, is_available: isChecked }
    ]);
    if (invError) throw invError;

    if (newAssignedStore) {
      const { error: assignErr } = await supabase
        .from('products')
        .update({ assigned_store: newAssignedStore })
        .eq('id', productId);
      if (assignErr) throw assignErr;
    }

    console.log(`✅ Saved store_inventory availability:`, { store, productId, is_available: isChecked, assigned_store: newAssignedStore });
  } catch (err) {
    console.error('❌ Failed to save availability/assignment:', err);

    // Rollback local changes
    if (prevAvailable === undefined && product.inventory) {
      delete product.inventory[store];
    } else {
      setProductStoreInventoryLocal(product, store, undefined, prevAvailable);
    }
    product.assigned_store = prevAssignedStore;
    renderProductGrid();

    await showAlertModal('Error', 'Failed to save: ' + err.message);
    return;
  }

  // ============================================================
  // ✅ BACKGROUND SYNC
  // ============================================================
  if (window._availabilitySyncTimeout) clearTimeout(window._availabilitySyncTimeout);
  window._availabilitySyncTimeout = setTimeout(() => {
    backgroundSync(true).catch(err =>
      console.warn('⚠️ Background sync after availability update failed:', err)
    );
    window._availabilitySyncTimeout = null;
  }, 1000);
}
function refreshInventoryCheckboxes() {
  console.log('🔄 Refreshing inventory checkboxes...');
  
  document.querySelectorAll('.store-availability-checkbox').forEach(cb => {
    const productId = cb.dataset.product;
    const store = cb.dataset.store;
    const product = products.find(p => p.id == productId);
    
    if (!product) return;
    
    // Read availability from normalized store_inventory map
    const isAvailable = isProductAvailableAtStore(product, store);
    
    // Update checkbox
    cb.checked = isAvailable;
    
    // Update the status indicator
    const label = cb.closest('label');
    const statusSpan = label ? label.querySelector('span:last-child') : null;
    if (statusSpan) {
      statusSpan.textContent = isAvailable ? '✅' : '❌';
      statusSpan.style.color = isAvailable ? '#2c7a4b' : '#ef4444';
    }
    if (label) {
      label.style.background = isAvailable ? 'rgba(44, 122, 75, 0.08)' : 'rgba(239, 68, 68, 0.08)';
    }
  });
}

// Call this after fetching products or when entering inventory mode
function enterInventoryMode() {
  inventoryMode = true;
  // ... rest of your inventory mode code ...
  // Then refresh checkboxes
  setTimeout(refreshInventoryCheckboxes, 100);
}
// ==================== HELPER FUNCTIONS FOR STORE AVAILABILITY ====================

function getStoreAvailabilityBadge(product) {
  if (!product) return '';
  const activeStores = (stores || []).filter(s => s.is_active !== false);
  const availStores = activeStores.filter(s => isProductAvailableAtStore(product, s.store_id));

  if (availStores.length === 0) return '🚫';
  if (activeStores.length > 0 && availStores.length === activeStores.length) return '🌍';
  const tags = availStores.map(s => String(s.name || s.store_id || '?').trim().charAt(0).toUpperCase());
  return `📍${tags.join('')}`;
}

function getStoreAvailabilityText(product) {
  if (!product) return '';
  const activeStores = (stores || []).filter(s => s.is_active !== false);
  const available = activeStores
    .filter(s => isProductAvailableAtStore(product, s.store_id))
    .map(s => s.name || s.store_id);

  if (available.length === 0) return '🚫 Not available at any store';
  if (activeStores.length > 0 && available.length === activeStores.length) return '🌍 Available at all stores';
  return `📍 Available at: ${available.join(', ')}`;
}

function updateStockForProduct(productId, newStock, delta) {
  if (!ensureCurrentStoreInventoryAccess()) return;
  const product = products.find(p => p.id == productId);
  if (!product) {
    console.warn('⚠️ Product not found:', productId);
    return;
  }
  if (currentEmployee && !currentEmployee.isAdmin && !isProductAvailableAtStore(product, currentStore)) {
    showAlertModal('Access Denied', 'You can only update stock for products in your assigned store.');
    return;
  }
  
  const oldStock = product.stock;
  if (newStock === oldStock) {
    console.log('ℹ️ No stock change for', product.name);
    return;
  }

  // Update local product
  setProductStoreInventoryLocal(product, currentStore, newStock);

  // Update input field if exists
  const inputField = document.querySelector(`.stock-input[data-id="${productId}"]`);
  if (inputField) inputField.value = newStock;

  // Log stock change in history
  logStockChange(productId, product.name, product.category, oldStock, newStock, delta);
  
  // ✅ UPDATE IN SUPABASE (store_inventory)
  console.log(`📦 Updating stock for ${product.name} @ ${currentStore}: ${oldStock} → ${newStock} (Δ${delta})`);

  upsertStoreInventoryRows([
    { store_id: currentStore, product_id: productId, stock: newStock }
  ]).then(({ error }) => {
    if (error) {
      console.error('❌ Error updating stock:', error);
      // If update fails, revert the local change
      setProductStoreInventoryLocal(product, currentStore, oldStock);
      if (inputField) inputField.value = oldStock;
      showAlertModal('Stock Update Failed', `Failed to update stock for ${product.name}. Please try again.`);
    } else {
      console.log('✅ Stock updated in Supabase for', product.name, 'new stock:', newStock);
      
      // ✅ SYNC AFTER SUCCESSFUL STOCK UPDATE - with debounce
      if (window._stockSyncTimeout) {
        clearTimeout(window._stockSyncTimeout);
      }
      window._stockSyncTimeout = setTimeout(() => {
        console.log('🔄 Syncing after stock updates...');
        backgroundSync(true).catch(err => {
          console.warn('⚠️ Background sync after stock update failed:', err);
        });
        window._stockSyncTimeout = null;
      }, 1000);
    }
  });
    
  // Check for out of stock & low stock notifications
  checkAndNotifyOutOfStock(productId, product.name, newStock, currentStore);
  
  // Refresh UI
  refreshCategoryHighlighting();
  
  // Update the product card if it's visible
  updateProductCard(productId);
}

// ✅ Helper function to update a single product card
function updateProductCard(productId) {
  const product = products.find(p => p.id == productId);
  if (!product) return;
  
  // Update grid view cards
  const gridCards = document.querySelectorAll(`.product-card[data-id="${productId}"]`);
  gridCards.forEach(card => {
    const stockElement = card.querySelector('.product-stock');
    if (stockElement) {
      stockElement.textContent = `📦 Stock: ${product.stock}`;
    }
    
    // Update out of stock class
    if (!inventoryMode) {
      if (product.stock <= 0) {
        card.classList.add('out-of-stock-card');
      } else {
        card.classList.remove('out-of-stock-card');
      }
    } else if (inventoryMode && product.stock < LOW_STOCK_THRESHOLD) {
      card.classList.add('low-stock-card');
    } else {
      card.classList.remove('low-stock-card');
    }
  });
  
  // Update list view cards
  const listCards = document.querySelectorAll(`.product-list .product-card[data-id="${productId}"]`);
  listCards.forEach(card => {
    const stockElement = card.querySelector('.product-stock');
    if (stockElement) {
      stockElement.textContent = `📦 Stock: ${product.stock}`;
    }
  });
  
  // Update inventory mode controls
  const stockInputs = document.querySelectorAll(`.stock-input[data-id="${productId}"]`);
  stockInputs.forEach(input => {
    if (input.value != product.stock) {
      input.value = product.stock;
    }
  });
}

function updateCategoryDropdown() {
  if (!categorySelect) return;

  if (!currentEmployee || !canViewAllStoreItems()) {
    categorySelect.innerHTML = '<option value="all">All</option>';
    categorySelect.value = 'all';
    categorySelect.style.display = 'none';
    return;
  }

  categorySelect.style.display = 'inline-block';
  const activeStores = sortStoresWithMasterFirst((stores || []).filter(s => s.is_active !== false));

  let html = '<option value="all">🏪 All Stores (Categories)</option>';
  activeStores.forEach(s => {
    const emoji = getStoreEmoji(s.store_id);
    html += `<option value="${escapeHtml(s.store_id)}">${emoji} ${escapeHtml(s.name)}</option>`;
  });
  categorySelect.innerHTML = html;

  const activeBrowseStore = getProductBrowseStoreId();
  if (adminStoreBrowseMode) {
    categorySelect.value = 'all';
  } else if (activeBrowseStore && Array.from(categorySelect.options).some(opt => opt.value === activeBrowseStore)) {
    categorySelect.value = activeBrowseStore;
  } else {
    categorySelect.value = 'all';
  }
}

async function selectStoreAsAdminCategory(storeId) {
  if (!currentEmployee || !canViewAllStoreItems()) return;
  storeFilterActive = true;
  const filterBtn = document.getElementById('storeFilterToggleBtn');
  if (filterBtn && !inventoryMode) {
    filterBtn.textContent = '🏪 Store Filter: ON';
    filterBtn.classList.remove('active');
  }
  if (!storeId || storeId === 'all') {
    adminStoreBrowseMode = true;
    if (categorySelect) categorySelect.value = 'all';
    renderProductGrid();
    return;
  }

  adminStoreBrowseMode = false;
  if (currentEmployee.isAdmin) {
    currentStore = storeId;
    if (storeSelect) storeSelect.value = storeId;
  } else {
    // Master Store / View-All non-Super-Admin browses products across stores without changing their own assigned store
    productBrowseStore = storeId;
  }
  if (categorySelect) categorySelect.value = storeId;

  const nonAdminBanner = document.getElementById('nonAdminTargetStoreBanner');
  if (nonAdminBanner && currentEmployee.isAdmin) {
    nonAdminBanner.textContent = `🏪 Target Store: ${getStoreDisplayLabel(storeId)} — Add, edit, or remove products for this store.`;
  }

  if (currentEmployee.isAdmin) {
    await fetchProductsFromSheet(true);
  } else {
    products.forEach(prod => {
      if (prod.inventory && prod.inventory[storeId]) {
        prod.stock = getProductStockAtStore(prod, storeId);
      } else if (prod.assigned_store && prod.inventory && prod.inventory[prod.assigned_store]) {
        prod.stock = getProductStockAtStore(prod, prod.assigned_store);
      }
    });
    renderProductGrid();
  }
  renderCartStoreSplit();
}
// ==================== WRAP MENU ACTION ====================
function wrapMenuAction(actionFn) {
    return async (...args) => {
        if (stockTakeMode) {
            toggleStockTakeMode();
        }
        if (inventoryMode && actionFn !== toggleInventoryMode) toggleInventoryMode();
        await actionFn(...args);
        closeSideMenu();
    };
}
function refreshCategoryHighlighting() {
  if (!categorySelect) return;
  for (let i = 0; i < categorySelect.options.length; i++) {
    categorySelect.options[i].style.backgroundColor = '';
    categorySelect.options[i].style.color = '';
  }
}

function setViewMode(mode) {
  viewMode = mode;
  document.getElementById('gridViewBtn').classList.toggle('active', mode === 'grid');
  document.getElementById('listViewBtn').classList.toggle('active', mode === 'list');
  renderProductGrid();
}

function toggleLowStockFilter() {
  lowStockFilterActive = !lowStockFilterActive;
  const btn = document.getElementById('lowStockToggleBtn');
  if (btn) btn.classList.toggle('active', lowStockFilterActive);
  renderProductGrid();
}

// ==================== STOCK HISTORY ====================

function logStockChange(productId, productName, category, oldStock, newStock, delta) {
  const now = Date.now();
  const formattedTime = new Date().toLocaleString();
  stockHistory.unshift({
    productId,
    productName,
    category,
    oldStock,
    newStock,
    delta,
    timestamp: formattedTime,
    timestampMs: now
  });
  renderStockHistory();
  if (inventoryMode) refreshCategoryHighlighting();
}

function renderStockHistory() {
  const historyList = document.getElementById('stockHistoryList');
  if (!historyList) return;
  if (stockHistory.length === 0) {
    historyList.innerHTML = '<div style="text-align: center; color: #94a3b8; padding: 20px;">No adjustments yet.</div>';
    return;
  }
  const aggregated = new Map();
  for (const entry of stockHistory) {
    const id = entry.productId;
    if (!aggregated.has(id)) {
      aggregated.set(id, {
        productId: id,
        productName: entry.productName,
        category: entry.category,
        delta: 0,
        newStock: entry.newStock,
        timestampMs: entry.timestampMs,
        timestamp: entry.timestamp
      });
    }
    const agg = aggregated.get(id);
    agg.delta += entry.delta;
    if (entry.timestampMs > agg.timestampMs) {
      agg.newStock = entry.newStock;
      agg.timestamp = entry.timestamp;
      agg.timestampMs = entry.timestampMs;
    }
  }
  let html = '';
  for (const entry of aggregated.values()) {
    const deltaClass = entry.delta > 0 ? 'delta' : 'delta negative';
    const deltaSymbol = entry.delta > 0 ? `+${entry.delta}` : `${entry.delta}`;
    const stockChange = `Net change: ${deltaSymbol} → Final stock: ${entry.newStock}`;
    html += `
      <div class="history-entry">
        <div class="delta-badge ${deltaClass}">${deltaSymbol}</div>
        <div class="history-main">
          <div class="product-name">${escapeHtml(entry.productName)}</div>
          <div class="product-category" style="font-size:0.7rem; color:#64748b; margin-bottom:4px;">${escapeHtml(entry.category)}</div>
          <div class="stock-change">${stockChange}</div>
          <div class="timestamp">${entry.timestamp}</div>
        </div>
      </div>
    `;
  }
  historyList.innerHTML = html;
}

async function clearStockHistory() {
  if (!ensureCurrentStoreInventoryAccess()) return;
  if (stockHistory.length === 0) {
    await showAlertModal('No History', 'There is no stock adjustment history to clear.');
    return;
  }
  
  // ✅ Show confirmation with options
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 500px;">
      <div class="modal-title">🗑️ Clear Stock History</div>
      <div class="modal-message" style="margin: 16px 0;">
        <p>You have <strong>${stockHistory.length}</strong> stock adjustment records for store "${currentStore}".</p>
        <p style="margin-top: 12px; color: #64748b; font-size: 0.9rem;">
          Choose an option:
        </p>
      </div>
      <div style="display: flex; flex-direction: column; gap: 10px; margin: 16px 0;">
        <button id="clearLocalOnly" class="modal-btn modal-btn-secondary" style="width:100%;">
          📋 Clear Display Only (Keep in Database)
        </button>
        <button id="clearPermanent" class="modal-btn" style="width:100%; background: #ef4444; color: white;">
          🗑️ Permanently Delete from Database
        </button>
        <button id="cancelClearHistory" class="modal-btn modal-btn-secondary" style="width:100%;">
          Cancel
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  
  return new Promise((resolve) => {
    const cleanup = () => {
      modal.remove();
      resolve();
    };
    
    modal.querySelector('#cancelClearHistory').addEventListener('click', cleanup);
    
    // ✅ Clear local only
    modal.querySelector('#clearLocalOnly').addEventListener('click', async () => {
      modal.remove();
      stockHistory = [];
      renderStockHistory();
      await showAlertModal('✅ Cleared', 'Stock history display has been cleared. Records remain in the database.');
      resolve();
    });
    
    // ✅ Permanent delete from database
    modal.querySelector('#clearPermanent').addEventListener('click', async () => {
      modal.remove();
      
      const confirmPermanent = await showConfirmModal(
        '⚠️ Confirm Permanent Deletion',
        `Are you SURE you want to permanently delete ALL stock history for "${currentStore}" from the database?\n\nThis action cannot be undone!`
      );
      
      if (!confirmPermanent) {
        resolve();
        return;
      }
      
      showLoading('Deleting stock history...');
      
      try {
        const { error } = await supabase
          .from('stock_history')
          .delete()
          .eq('store', currentStore);
        
        if (error) throw error;
        
        stockHistory = [];
        renderStockHistory();
        
        await showAlertModal('✅ Deleted', `All stock history for "${currentStore}" has been permanently deleted from the database.`);
        
      } catch (err) {
        console.error('Error deleting stock history:', err);
        await showAlertModal('Error', 'Failed to delete stock history: ' + err.message);
      } finally {
        hideLoading();
      }
      resolve();
    });
  });
}

// ==================== CART FUNCTIONS ====================

function addToCart(product) {
  const activeBrowseStore = getProductBrowseStoreId();
  const isScopedFilter = currentEmployee && canViewAllStoreItems() && storeFilterActive && !adminStoreBrowseMode;
  const useScopedStore = isScopedFilter && activeBrowseStore && isProductAvailableAtStore(product, activeBrowseStore)
    && (!product.assigned_store || product.assigned_store === activeBrowseStore);
  const itemStoreId = useScopedStore
    ? activeBrowseStore
    : (product.assigned_store || activeBrowseStore);
  const existing = cart.find(item =>
    item.product.id === product.id &&
    (!item.storeId || item.storeId === itemStoreId)
  );
  if (existing) {
    existing.quantity += 1;
    if (!existing.storeId) existing.storeId = itemStoreId;
    
    // ✅ For 2-state items (100ML/50ML PERFUME EDP), keep free count proportional
    const isTwoStateItem = existing.product.category === "100ML PERFUME EDP" || existing.product.category === "50ML PERFUME EDP";
    if (isTwoStateItem) {
      // Keep free count, but don't exceed quantity
      if (existing.freeQuantity > existing.quantity) {
        existing.freeQuantity = existing.quantity;
      }
    } else {
      // For other items, reset free count if it exceeds quantity
      if (existing.freeQuantity > existing.quantity) {
        existing.freeQuantity = existing.quantity;
      }
    }
    
    // ✅ If special price was active, check if we need to adjust specialQuantity
    if (existing.isSpecialOffer && existing.specialPriceActive) {
      if (existing.specialQuantity > 1) {
        existing.specialQuantity = 1;
      }
    }
  } else {
    // ✅ Check which special offer this product qualifies for
    let specialPrice = null;
    let specialLabel = null;
    let offerType = 'none'; // 'special', 'free', 'none'
    
    // ✅ 100ML and 50ML PERFUME EDP → FREE GIFT only (no RM 1 special)
    if (product.category === "100ML PERFUME EDP" || product.category === "50ML PERFUME EDP") {
      specialPrice = 0;  // Free
      specialLabel = "FREE GIFT";
      offerType = 'free';
    } else if (product.category === "15ML PERFUME EDP") {
      specialPrice = 10;
      specialLabel = "RM 10";
      offerType = 'special';
    } else if (product.category === "CAR AROMATIC") {
      specialPrice = 5;
      specialLabel = "RM 5";
      offerType = 'special';
    }
    
    const isSpecialOffer = specialPrice !== null;
    
    cart.push({ 
      product: { ...product }, 
      storeId: itemStoreId,
      quantity: 1, 
      freeQuantity: 0,
      isSpecialOffer: isSpecialOffer,
      specialPriceActive: false,
      specialQuantity: 0,
      specialPrice: specialPrice,
      specialLabel: specialLabel,
      offerType: offerType,
      offerState: 0
    });
  }
  updateCartUI();
  clearPromo();
  // Start detecting GPS quietly right when adding products to cart so checkout is instant
  startBackgroundLocationCheck({ trigger: 'cart' });
}

function clearCart() {
  if (cart.length === 0) return;
  cart = [];
  discountAmount = 0;
  buy2Free1Discount = 0;
  buy3Free1Discount = 0;
  customDiscount = 0;
  customPercentDiscount = 0;
  staffDiscountActive = false;
  staffDiscount = 0;
  claimedReceiptInfo = null;
  pendingPrize = null;
  // ✅ DON'T reset selectedCustomer here
  // selectedCustomer = null;  // ← REMOVE THIS LINE
  updateCustomerDisplay();
  updateCartUI();
}

function clearPromo() {
  buy2Free1Discount = 0;
  buy3Free1Discount = 0;
  customDiscount = 0;
  customPercentDiscount = 0;
  staffDiscountActive = false;
  staffDiscount = 0;
  updateCartUI();
}

function updateCartUI() {
  if (!cartContainer) return;
  if (cart.length === 0) {
    cartContainer.innerHTML = '<div style="color:#94a3b8; text-align:center;">Cart is empty</div>';
    subtotalSpan.innerText = `RM 0.00`;
    discountAmount = 0;
    buy2Free1Discount = 0;
    buy3Free1Discount = 0;
    customDiscount = 0;
    customPercentDiscount = 0;
    staffDiscountActive = false;
    staffDiscount = 0;
    discountRow.style.display = 'none';
    promoBuy2Free1Row.style.display = 'none';
    promoBuy3Free1Row.style.display = 'none';
    customDiscountRow.style.display = 'none';
    if (customPercentDiscountRow) customPercentDiscountRow.style.display = 'none';
    if (staffDiscountRow) staffDiscountRow.style.display = 'none';
    totalSpan.innerText = `RM 0.00`;
	renderCartStoreSplit();
    updateCartGeoStatusUI();
    syncCartLocationPolling();
    return;
  }

  let html = '';
  let subtotal = 0;
  cart.forEach((item, idx) => {
    // ✅ Calculate effective pricing based on state
    let regularCount = item.quantity;
    let specialCount = 0;
    let freeCount = item.freeQuantity || 0;
    let specialPrice = item.specialPrice || 1;
    let regularPrice = item.product.price;
    let effectivePrice = regularPrice;
    let itemTotal = 0;
    
    // ✅ Check if this is a 3-state item (CAR AROMATIC or 15ML PERFUME EDP)
    const isThreeStateItem = item.product.category === "CAR AROMATIC" || item.product.category === "15ML PERFUME EDP";
    
    // ✅ Check if this is a 2-state item (100ML or 50ML PERFUME EDP) - normal ↔ free only
    const isTwoStateItem = item.product.category === "100ML PERFUME EDP" || item.product.category === "50ML PERFUME EDP";
    
    if (isThreeStateItem) {
      // 3-state cycling: normal → special → free → normal
      if (item.offerState === 1) {
        // Special price state
        specialCount = Math.min(item.specialQuantity || 1, item.quantity);
        regularCount = item.quantity - specialCount;
        const regularTotal = regularCount * regularPrice;
        const specialTotal = specialCount * specialPrice;
        itemTotal = regularTotal + specialTotal;
        effectivePrice = specialPrice;
      } else if (item.offerState === 2) {
        // Free gift state - one unit is free
        freeCount = Math.min(1, item.quantity);
        const paidCount = item.quantity - freeCount;
        itemTotal = paidCount * regularPrice;
        effectivePrice = 0; // Free
      } else {
        // Normal state
        itemTotal = item.quantity * regularPrice;
        effectivePrice = regularPrice;
        freeCount = 0;
      }
    } else if (isTwoStateItem) {
      // ✅ 2-state: normal ↔ free only (no special price)
      // freeCount can be 0, 1, 2, etc. up to quantity
      const maxFree = item.quantity;
      freeCount = Math.min(item.freeQuantity || 0, maxFree);
      const paidCount = item.quantity - freeCount;
      itemTotal = paidCount * regularPrice;
      effectivePrice = regularPrice;
    } else if (item.isSpecialOffer && item.specialPriceActive) {
      // 2-state items with special price (for other items)
      specialCount = Math.min(item.specialQuantity || 1, item.quantity);
      regularCount = item.quantity - specialCount;
      const regularTotal = regularCount * regularPrice;
      const specialTotal = specialCount * specialPrice;
      itemTotal = regularTotal + specialTotal;
      effectivePrice = specialPrice;
      freeCount = 0;
    } else {
      // Normal items
      const paidUnits = item.quantity - freeCount;
      itemTotal = paidUnits * regularPrice;
      effectivePrice = regularPrice;
    }
    
    subtotal += itemTotal;
    
    const categoryDisplay = item.product.category
      ? `<div class="cart-item-category">${escapeHtml(item.product.category)}</div>`
      : '';
    
    // ✅ Determine which button to show based on item type
    let buttonHtml = '';
    
    if (isTwoStateItem) {
      // ✅ 2-state button with free count shown ON the button (no separate indicator)
      const freeCountDisplay = item.freeQuantity || 0;
      const maxFree = item.quantity;
      
      if (freeCountDisplay > 0) {
        // Show "Remove Free (X/Y)" on the button
        const freeText = freeCountDisplay === maxFree ? `All ${freeCountDisplay} Free` : `${freeCountDisplay}/${maxFree} Free`;
        buttonHtml = `
          <div class="cart-item-special">
            <button class="special-price-btn active" data-index="${idx}" 
                    style="background: #f59e0b; border-color: #f59e0b; color: white; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.4); padding: 6px 16px; font-size: 0.9rem;">
              🎁 Remove Free (${freeText})
            </button>
          </div>
        `;
      } else {
        // Show "Mark as Free (X available)" on the button
        buttonHtml = `
          <div class="cart-item-special">
            <button class="special-price-btn" data-index="${idx}" 
                    style="background: #f1f5f9; border-color: #e2e8f0; color: #1e293b; padding: 6px 16px; font-size: 0.9rem;">
              ✨ Mark as Free (${maxFree} avail)
            </button>
          </div>
        `;
      }
    } else if (isThreeStateItem) {
      // 3-state button for CAR AROMATIC and 15ML PERFUME EDP
      let stateText = '';
      let stateColor = '';
      let bgColor = '';
      
      if (item.offerState === 0) {
        stateText = `🏷️ ${item.specialLabel}`;
        stateColor = '#1e293b';
        bgColor = '#f1f5f9';
      } else if (item.offerState === 1) {
        stateText = `🔄 ${item.specialLabel} ✓`;
        stateColor = 'white';
        bgColor = getSpecialPriceColor(item.specialPrice);
      } else if (item.offerState === 2) {
        stateText = `🎁 FREE ✓`;
        stateColor = 'white';
        bgColor = '#f59e0b';
      }
      
      buttonHtml = `
        <div class="cart-item-special">
          <button class="special-price-btn ${item.offerState > 0 ? 'active' : ''}" data-index="${idx}" 
                  style="${item.offerState > 0 ? `background: ${bgColor}; border-color: ${bgColor}; color: ${stateColor};` : ''}">
            ${stateText}
          </button>
          <span class="special-price-hint" style="font-size:0.65rem; color:#64748b; display:block; text-align:center;">
            ${item.offerState === 0 ? 'Click for special price' : 
              item.offerState === 1 ? `${item.specialLabel} on 1 unit` : 
              '1 unit FREE'}
            (Click to cycle)
          </span>
        </div>
      `;
    } else if (item.isSpecialOffer) {
      // Other items with special offer
      const isActive = item.specialPriceActive;
      const specialCountDisplay = isActive ? (item.specialQuantity || 1) : 0;
      const label = item.specialLabel || `RM ${item.specialPrice}`;
      const bgColor = getSpecialPriceColor(item.specialPrice);
      
      buttonHtml = `
        <div class="cart-item-special">
          <button class="special-price-btn ${isActive ? 'active' : ''}" data-index="${idx}" 
                  style="${isActive ? `background: ${bgColor}; border-color: ${bgColor}; color: white;` : ''}">
            ${isActive ? `🔄 ${label} ✓ (${specialCountDisplay} unit)` : `🏷️ AT ${label}`}
          </button>
          <span class="special-price-hint" style="font-size:0.65rem; color:#64748b; display:block; text-align:center;">
            ${isActive ? `${specialCountDisplay} unit at ${label}, ${regularCount} at RM ${regularPrice.toFixed(2)}` : `Click for ${label} on 1 unit`}
          </span>
        </div>
      `;
    } else {
      // Regular free gift button
      const freeClass = item.freeQuantity > 0 ? 'active' : '';
      const buttonText = item.freeQuantity > 0 
        ? `🎁 ${item.freeQuantity} Free` 
        : '🎁 Activate Free Gift';
      buttonHtml = `
        <div class="cart-item-free">
          <button class="free-toggle-btn ${freeClass}" data-index="${idx}">${buttonText}</button>
        </div>
      `;
    }
    
    // Build price display
    let priceDisplay = '';
    let priceColor = '';
    let specialBadge = '';
    
    if (isTwoStateItem) {
      // ✅ 2-state: normal or free
      if (freeCount > 0) {
        priceColor = '#f59e0b';
        priceDisplay = `${freeCount} x FREE + ${item.quantity - freeCount} x RM ${regularPrice.toFixed(2)}`;
        specialBadge = ` <span style="font-size:0.7rem; color:#f59e0b; background:#f59e0b22; padding:2px 8px; border-radius:10px;">🎁 ${freeCount} FREE</span>`;
      } else {
        priceDisplay = `RM ${regularPrice.toFixed(2)}`;
      }
    } else if (isThreeStateItem) {
      if (item.offerState === 1) {
        priceColor = getSpecialPriceColor(item.specialPrice);
        priceDisplay = `${specialCount} x ${item.specialLabel} + ${regularCount} x RM ${regularPrice.toFixed(2)}`;
        specialBadge = ` <span style="font-size:0.7rem; color:${priceColor}; background:${priceColor}22; padding:2px 8px; border-radius:10px;">SPECIAL</span>`;
      } else if (item.offerState === 2) {
        priceColor = '#f59e0b';
        priceDisplay = `${freeCount} x FREE + ${item.quantity - freeCount} x RM ${regularPrice.toFixed(2)}`;
        specialBadge = ` <span style="font-size:0.7rem; color:#f59e0b; background:#f59e0b22; padding:2px 8px; border-radius:10px;">🎁 FREE</span>`;
      } else {
        priceDisplay = `RM ${regularPrice.toFixed(2)}`;
      }
    } else if (item.isSpecialOffer && item.specialPriceActive) {
      priceColor = getSpecialPriceColor(item.specialPrice);
      priceDisplay = `${specialCount} x ${item.specialLabel} + ${regularCount} x RM ${regularPrice.toFixed(2)}`;
      specialBadge = ` <span style="font-size:0.7rem; color:${priceColor}; background:${priceColor}22; padding:2px 8px; border-radius:10px;">SPECIAL</span>`;
    } else {
      priceDisplay = `RM ${regularPrice.toFixed(2)}`;
    }
    
    const totalDisplay = itemTotal.toFixed(2);
    
    html += `
      <div class="cart-item" data-index="${idx}">
        <div class="cart-item-info">
          <div class="cart-item-name">${escapeHtml(item.product.name)}</div>
          ${categoryDisplay}
          <div class="cart-item-price" style="${(freeCount > 0 || item.offerState > 0 || (item.isSpecialOffer && item.specialPriceActive)) ? `color:${priceColor || '#dc2626'}; font-weight:700;` : ''}">
            ${priceDisplay}${specialBadge}
          </div>
        </div>
        ${buttonHtml}
        <div class="cart-item-qty">
          <button class="qty-btn" data-index="${idx}" data-delta="-1">−</button>
          <span>${item.quantity}</span>
          <button class="qty-btn" data-index="${idx}" data-delta="1">+</button>
        </div>
        <div class="cart-item-total">RM ${totalDisplay}</div>
        <button class="remove-item" data-index="${idx}">✕</button>
      </div>
    `;
  });
  cartContainer.innerHTML = html;

  subtotalSpan.innerText = `RM ${subtotal.toFixed(2)}`;

  // Calculate staff discount
  if (staffDiscountActive) {
    staffDiscount = subtotal * 0.10;
  } else {
    staffDiscount = 0;
  }

  // Calculate custom percentage discount
  const customPercentDiscountValue = customPercentDiscount > 0
    ? Math.round((subtotal * (customPercentDiscount / 100)) * 100) / 100
    : 0;

  // Calculate total with all discounts
  const totalPromoDiscount = buy2Free1Discount + buy3Free1Discount + customDiscount + customPercentDiscountValue + staffDiscount;
  const total = Math.max(0, subtotal - discountAmount - totalPromoDiscount);

  // Update discount rows (Lucky Draw hidden at checkout)
  discountRow.style.display = 'none';

  if (buy2Free1Discount > 0) {
    promoBuy2Free1Row.style.display = 'flex';
    promoBuy2Free1Amount.innerText = `RM ${buy2Free1Discount.toFixed(2)}`;
  } else {
    promoBuy2Free1Row.style.display = 'none';
  }

  if (buy3Free1Discount > 0) {
    promoBuy3Free1Row.style.display = 'flex';
    promoBuy3Free1Amount.innerText = `RM ${buy3Free1Discount.toFixed(2)}`;
  } else {
    promoBuy3Free1Row.style.display = 'none';
  }

  if (customDiscount > 0) {
    customDiscountRow.style.display = 'flex';
    customDiscountAmount.innerText = `RM ${customDiscount.toFixed(2)}`;
  } else {
    customDiscountRow.style.display = 'none';
  }

  if (customPercentDiscountRow && customPercentDiscountAmount) {
    if (customPercentDiscountValue > 0) {
      customPercentDiscountRow.style.display = 'flex';
      if (customPercentDiscountLabel) {
        const pctLabel = Number.isInteger(customPercentDiscount) ? String(customPercentDiscount) : customPercentDiscount.toFixed(1).replace(/\.0$/, '');
        customPercentDiscountLabel.textContent = `Custom Discount (${pctLabel}%)`;
      }
      customPercentDiscountAmount.innerText = `RM ${customPercentDiscountValue.toFixed(2)}`;
    } else {
      customPercentDiscountRow.style.display = 'none';
    }
  }

  if (staffDiscountRow && staffDiscountAmount) {
    if (staffDiscount > 0) {
      staffDiscountRow.style.display = 'flex';
      staffDiscountAmount.innerText = `RM ${staffDiscount.toFixed(2)}`;
    } else {
      staffDiscountRow.style.display = 'none';
    }
  }

  totalSpan.innerText = `RM ${total.toFixed(2)}`;
  renderCartStoreSplit();
  updateCartGeoStatusUI();
  syncCartLocationPolling();
  // Event listeners
  document.querySelectorAll('.qty-btn').forEach(btn => {
    btn.removeEventListener('click', handleQtyClick);
    btn.addEventListener('click', handleQtyClick);
  });
  
  document.querySelectorAll('.remove-item').forEach(btn => {
    btn.removeEventListener('click', handleRemoveClick);
    btn.addEventListener('click', handleRemoveClick);
  });
  
  document.querySelectorAll('.free-toggle-btn').forEach(btn => {
    btn.removeEventListener('click', handleFreeToggle);
    btn.addEventListener('click', handleFreeToggle);
  });
  
  document.querySelectorAll('.special-price-btn').forEach(btn => {
    btn.removeEventListener('click', handleSpecialPriceClick);
    btn.addEventListener('click', handleSpecialPriceClick);
  });
}

// Helper functions for event handlers
function handleQtyClick(e) {
  const idx = parseInt(this.dataset.index);
  const delta = parseInt(this.dataset.delta);
  if (!isNaN(idx) && !isNaN(delta)) updateQuantity(idx, delta);
  e.stopPropagation();
}

function handleRemoveClick(e) {
  const idx = parseInt(this.dataset.index);
  if (!isNaN(idx)) removeCartItem(idx);
  e.stopPropagation();
}

function handleFreeToggle(e) {
  const idx = parseInt(this.dataset.index);
  if (!isNaN(idx)) toggleFreeCount(idx);
  e.stopPropagation();
}

function handleSpecialPriceClick(e) {
  const idx = parseInt(this.dataset.index);
  if (!isNaN(idx)) toggleSpecialPrice(idx);
  e.stopPropagation();
}

// Helper function to get color based on special price
function getSpecialPriceColor(specialPrice) {
  if (specialPrice === 1) return '#dc2626';      // Red for RM 1
  if (specialPrice === 5) return '#8b5cf6';      // Purple for RM 5
  if (specialPrice === 10) return '#059669';     // Green for RM 10
  return '#dc2626'; // Default red
}
function toggleSpecialPrice(index) {
  const item = cart[index];
  if (!item) return;
  
  // ✅ For 100ML and 50ML PERFUME EDP - cycle free items one by one
  if (item.product.category === "100ML PERFUME EDP" || item.product.category === "50ML PERFUME EDP") {
    const currentFree = item.freeQuantity || 0;
    const maxFree = item.quantity;
    
    if (currentFree >= maxFree) {
      // All items are free → reset to 0 free
      item.freeQuantity = 0;
      item.offerState = 0;
    } else {
      // Add one more free item
      item.freeQuantity = currentFree + 1;
      item.offerState = 2;
    }
    
    // Ensure freeQuantity doesn't exceed quantity
    if (item.freeQuantity > item.quantity) {
      item.freeQuantity = item.quantity;
    }
    
    updateCartUI();
    return;
  }
  
  // ✅ For CAR AROMATIC and 15ML PERFUME EDP - 3-state cycling
  if (item.product.category === "CAR AROMATIC" || item.product.category === "15ML PERFUME EDP") {
    // Cycle states: 0=normal → 1=special → 2=free → 0=normal
    item.offerState = (item.offerState + 1) % 3;
    
    if (item.offerState === 0) {
      // Normal state
      item.specialPriceActive = false;
      item.specialQuantity = 0;
      item.freeQuantity = 0;
    } else if (item.offerState === 1) {
      // Special price state (RM 5 or RM 10)
      item.specialPriceActive = true;
      item.specialQuantity = 1;
      item.freeQuantity = 0;
    } else if (item.offerState === 2) {
      // Free gift state - one unit free
      item.specialPriceActive = false;
      item.specialQuantity = 0;
      item.freeQuantity = 1; // One free unit
    }
    
    updateCartUI();
    return;
  }
  
  // ✅ Default toggle for other items
  item.specialPriceActive = !item.specialPriceActive;
  if (item.specialPriceActive) {
    item.specialQuantity = 1;
    item.freeQuantity = 0;
  } else {
    item.specialQuantity = 0;
  }
  updateCartUI();
}
function updateQuantity(index, delta) {
  const item = cart[index];
  if (!item) return;
  const newQty = item.quantity + delta;
  if (newQty <= 0) {
    cart.splice(index, 1);
  } else {
    item.quantity = newQty;
    if (item.freeQuantity > newQty) item.freeQuantity = newQty;
    
    // ✅ If special price is active, ensure specialQuantity doesn't exceed total quantity
    if (item.isSpecialOffer && item.specialPriceActive) {
      if (item.specialQuantity > newQty) {
        item.specialQuantity = newQty;
      }
      if (item.specialQuantity < 1) {
        item.specialQuantity = 1;
      }
    }
    
    // ✅ If 3-state item, ensure states are valid
    const isThreeStateItem = item.product.category === "CAR AROMATIC" || item.product.category === "15ML PERFUME EDP";
    if (isThreeStateItem) {
      if (item.offerState === 2 && item.freeQuantity > newQty) {
        item.freeQuantity = newQty;
      }
    }
  }
  updateCartUI();
  clearPromo();
  if (delta > 0) {
    startBackgroundLocationCheck({ trigger: 'cart' });
  }
}

function removeCartItem(index) {
  cart.splice(index, 1);
  updateCartUI();
  clearPromo();
}

function toggleFreeCount(index) {
  const item = cart[index];
  if (!item) return;
  const maxFree = item.quantity;
  const newFree = (item.freeQuantity + 1) % (maxFree + 1);
  item.freeQuantity = newFree;
  updateCartUI();
  clearPromo();
}

// ==================== CHECKOUT ====================

async function verifyCheckoutGeofence() {
  // Super Admin can check out anywhere without geofence restrictions
  if (isCurrentUserSuperAdmin()) {
    if (masterLocationConfig && masterLocationConfig.autoFollow === true) {
      syncMasterLocationIfAutoFollow(null);
    }
    return { allowed: true };
  }

  // Refresh Master Location quickly (capped at 2.5s) so Staff & Store Admin follow Super Admin's latest spot
  await loadMasterLocationConfig(false, 2500);

  const target = getActiveGeofenceTarget();
  if (!target) {
    console.warn('ℹ️ Geofence skipped: neither Super Admin Master Location nor active store GPS is configured yet.');
    return { allowed: true };
  }

  const locationLabel = target.type === 'master'
    ? 'the Super Admin Master Location'
    : target.label;

  if (!navigator.geolocation) {
    return {
      allowed: false,
      title: 'Location Required',
      message: `Checkout denied. This device/browser does not support GPS verification against ${locationLabel}.`
    };
  }

  // Use fresh prefetched GPS fix immediately (zero wait!) if available from adding products to cart
  let positionResult = null;
  const cacheAge = Date.now() - checkoutLocationCache.timestamp;
  if (checkoutLocationCache.status === 'ready' && checkoutLocationCache.coords && cacheAge <= CHECKOUT_GPS_FRESH_MS) {
    positionResult = { coords: checkoutLocationCache.coords, cached: true };
  } else if (checkoutLocationCache.promise) {
    showLoading('Finishing location check...');
    positionResult = await checkoutLocationCache.promise;
    hideLoading();
  } else {
    try {
      if (navigator.permissions && typeof navigator.permissions.query === 'function') {
        const perm = await navigator.permissions.query({ name: 'geolocation' });
        if (perm && perm.state === 'denied') {
          checkoutLocationCache.status = 'error';
          checkoutLocationCache.error = 'denied';
          checkoutLocationCache.timestamp = Date.now();
          updateCartGeoStatusUI();
          return {
            allowed: false,
            title: 'Checkout Denied — Location Permission Needed',
            message: `Checkout denied. Please enable Location access in your browser or iPhone Settings to verify your distance from ${locationLabel}.`
          };
        }
      }
    } catch (e) {}

    showLoading('Verifying your location...');
    positionResult = await startBackgroundLocationCheck({ force: true, trigger: 'checkout', timeoutMs: 10000 });
    hideLoading();
  }

  if (!positionResult || !positionResult.coords) {
    const errMsg = positionResult?.error === 'denied'
      ? `Location permission was denied. Please enable Location access in your browser or iPhone Settings to checkout near ${locationLabel}.`
      : positionResult?.error === 'timeout'
        ? `Location check timed out. Make sure GPS is enabled and try checking out again near ${locationLabel}.`
        : `Could not detect your GPS location. Please enable Location Services to checkout near ${locationLabel}.`;
    return {
      allowed: false,
      title: 'Checkout Denied — Location Required',
      message: errMsg
    };
  }

  const userLat = positionResult.coords.latitude;
  const userLng = positionResult.coords.longitude;
  const distanceMeters = Math.round(getDistanceFromLatLon(userLat, userLng, target.lat, target.lng) * 1000);

  if (distanceMeters > target.radiusMeters) {
    return {
      allowed: false,
      title: target.type === 'master'
        ? 'Checkout Denied — Outside Master Location'
        : 'Checkout Denied — Outside Perimeter',
      message: `Your location is ${distanceMeters.toLocaleString()} m away from ${locationLabel}, which exceeds the allowed ${target.radiusMeters.toLocaleString()} m radius. Move inside the perimeter to complete checkout.`
    };
  }

  return { allowed: true, distanceMeters, radiusMeters: target.radiusMeters, targetType: target.type };
}

async function startCheckout() {
  if (checkoutLock) {
    await showAlertModal('Processing', 'A checkout is already in progress. Please wait.');
    return;
  }
  
  if (cart.length === 0) {
    await showAlertModal('Empty Cart', 'No items to checkout.');
    return;
  }

  // ✅ Enforce geofence radius for non-Super Admins (Super Admin can checkout anywhere)
  const geoCheck = await verifyCheckoutGeofence();
  if (!geoCheck.allowed) {
    await showAlertModal(geoCheck.title || 'Checkout Denied', geoCheck.message || 'You are outside the allowed store location.');
    return;
  }

  // ✅ Calculate subtotal with special pricing (mixed pricing)
  let subtotal = 0;
  for (let item of cart) {
    if (item.isSpecialOffer && item.specialPriceActive) {
      // ✅ Only ONE unit gets special price, the rest at regular price
      const specialCount = Math.min(item.specialQuantity || 1, item.quantity);
      const regularCount = item.quantity - specialCount;
      const regularTotal = regularCount * item.product.price;
      const specialTotal = specialCount * (item.specialPrice || 1);
      subtotal += regularTotal + specialTotal;
    } else {
      const paidQty = item.quantity - (item.freeQuantity || 0);
      subtotal += paidQty * item.product.price;
    }
  }

  console.log('💰 Cart Subtotal (with special pricing):', subtotal);

  // Calculate discounts
  let effectiveStaffDiscount = 0;
  if (staffDiscountActive) {
    effectiveStaffDiscount = subtotal * 0.10;
  }
  const effectiveCustomPercentAmount = customPercentDiscount > 0
    ? Math.round((subtotal * (customPercentDiscount / 100)) * 100) / 100
    : 0;
  const effectiveCustomDiscount = (customDiscount || 0) + effectiveCustomPercentAmount;
  
  const totalAmount = Math.max(0, subtotal - discountAmount - (buy2Free1Discount + buy3Free1Discount + effectiveCustomDiscount + effectiveStaffDiscount));
  
  console.log('💰 Checkout total:', {
    subtotal,
    discountAmount,
    buy2Free1Discount,
    buy3Free1Discount,
    customDiscount: effectiveCustomDiscount,
    customPercentDiscount,
    staffDiscount: effectiveStaffDiscount,
    totalAmount
  });
  
  pendingTransaction = { totalAmount, effectiveCustomDiscount };
  showPaymentModal(totalAmount);
}
function showPaymentModal(totalAmount) {
  const modal = document.getElementById('paymentModal');
  const cashOptionsDiv = document.getElementById('cashOptions');
  const otherOptionsDiv = document.getElementById('otherPaymentOptions');
  const suggestionsContainer = document.getElementById('suggestionsContainer');
  cashOptionsDiv.style.display = 'none';
  otherOptionsDiv.style.display = 'none';
  modal.style.display = 'flex';

  const paymentBtns = document.querySelectorAll('.payment-btn');
  paymentBtns.forEach(btn => {
    btn.classList.remove('selected');
    btn.addEventListener('click', () => {
      paymentBtns.forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      if (btn.dataset.method === 'Cash') {
        cashOptionsDiv.style.display = 'block';
        otherOptionsDiv.style.display = 'none';
        const suggestions = new Set();
        [100, 50, 20, 10].forEach(amt => { if (amt >= totalAmount) suggestions.add(amt); });
        const roundedUp10 = Math.ceil(totalAmount / 10) * 10;
        if (roundedUp10 >= totalAmount) suggestions.add(roundedUp10);
        const roundedUp50 = Math.ceil(totalAmount / 50) * 50;
        if (roundedUp50 >= totalAmount) suggestions.add(roundedUp50);
        suggestions.add(totalAmount);
        suggestionsContainer.innerHTML = '';
        Array.from(suggestions).sort((a, b) => a - b).forEach(amt => {
          const btn = document.createElement('button');
          btn.className = 'suggestion-btn';
          btn.innerText = `RM ${amt.toFixed(2)}`;
          btn.onclick = () => { document.getElementById('customCashInput').value = amt.toFixed(2); };
          suggestionsContainer.appendChild(btn);
        });
        document.getElementById('customCashInput').value = '';
      } else {
        cashOptionsDiv.style.display = 'none';
        otherOptionsDiv.style.display = 'block';
      }
    });
  });

  document.getElementById('confirmCashBtn').onclick = async () => {
    const cashVal = parseFloat(document.getElementById('customCashInput').value);
    if (isNaN(cashVal) || cashVal < totalAmount) {
      await showAlertModal('Invalid', `Cash amount must be at least RM ${totalAmount.toFixed(2)}`);
      return;
    }
    const changeAmount = cashVal - totalAmount;
    
    const changeModal = document.getElementById('changeModal');
    const changeDisplay = document.getElementById('changeAmountDisplay');
    changeDisplay.innerText = `RM ${changeAmount.toFixed(2)}`;
    changeModal.style.display = 'flex';

    const confirmBtn = document.getElementById('confirmChangeBtn');
    const closeModal = () => {
      changeModal.style.display = 'none';
      confirmBtn.removeEventListener('click', onConfirm);
      document.getElementById('closeChangeModal').removeEventListener('click', onConfirm);
    };
    
    const onConfirm = () => {
      closeModal();
      completeCheckout('Cash', cashVal);
    };
    
    confirmBtn.addEventListener('click', onConfirm);
    document.getElementById('closeChangeModal').addEventListener('click', onConfirm);
    
    changeModal.addEventListener('click', (e) => {
      if (e.target === changeModal) onConfirm();
    }, { once: true });
  };
  document.getElementById('confirmOtherBtn').onclick = () => {
    const selected = document.querySelector('.payment-btn.selected');
    if (!selected) {
      showAlertModal('Error', 'Please select a payment method.');
      return;
    }
    completeCheckout(selected.dataset.method, null);
  };
  const confirmCashBtn = document.getElementById('confirmCashBtn');
  const confirmOtherBtn = document.getElementById('confirmOtherBtn');

  document.getElementById('cancelPaymentBtn').onclick = () => {
    modal.style.display = 'none';
    confirmCashBtn.disabled = false;
    confirmOtherBtn.disabled = false;
    checkoutLock = false;
  };

  document.getElementById('cancelOtherBtn').onclick = () => {
    modal.style.display = 'none';
    confirmCashBtn.disabled = false;
    confirmOtherBtn.disabled = false;
    checkoutLock = false;
  };

  document.getElementById('closePaymentModal').onclick = () => {
    modal.style.display = 'none';
    confirmCashBtn.disabled = false;
    confirmOtherBtn.disabled = false;
    checkoutLock = false;
  };
}
// ============================================================
// ✅ NEW: Build per-store breakdown from sale items
// ============================================================
function buildStoreBreakdown(saleItems) {
  const breakdown = {}; // { store_id: { items: [], total: 0 } }

    for (const item of saleItems) {
    const storeId = getStoreForProduct(item);
    if (!breakdown[storeId]) {
      breakdown[storeId] = { items: [], total: 0 };
    }

    breakdown[storeId].items.push({
      id: item.id,
      store_id: storeId,
      name: item.name,
      category: item.category,
      quantity: item.quantity,
      regular_quantity: item.regular_quantity,
      special_quantity: item.special_quantity,
      free_quantity: item.free_quantity,
      price: item.price,
      effective_price: item.effective_price,
      special_label: item.special_label,
      total: item.total,
      is_special_offer: item.is_special_offer,
      is_free_offer: item.is_free_offer,
      offer_state: item.offer_state,
      special_price_active: item.special_price_active
    });
    breakdown[storeId].total += item.total;
  }

  return breakdown;
}

// ============================================================
// ✅ NEW: Deduct stock from EACH item's assigned store column
// ============================================================
async function deductStockPerStore(saleItems) {
  const deductionByStore = {}; // { store_id: { product_id: qty } }

  for (const item of saleItems) {
    const product = products.find(p => p.id == item.id);
    let storeId = getStoreForProduct(item);
    if (product && product.assigned_store && product.assigned_store !== storeId && !isProductAvailableAtStore(product, storeId)) {
      storeId = product.assigned_store;
    }
    if (!deductionByStore[storeId]) deductionByStore[storeId] = {};
    deductionByStore[storeId][item.id] =
      (deductionByStore[storeId][item.id] || 0) + item.quantity;
  }

  const queueFallbackDeduction = (fallbackStore, productId, qty) => {
    if (!fallbackStore) return;
    if (!deductionByStore[fallbackStore]) deductionByStore[fallbackStore] = {};
    deductionByStore[fallbackStore][productId] =
      (deductionByStore[fallbackStore][productId] || 0) + qty;
  };

  const processedStores = new Set();
  while (true) {
    const pendingEntry = Object.entries(deductionByStore).find(([sId]) => !processedStores.has(sId));
    if (!pendingEntry) break;
    const [storeId, productQtys] = pendingEntry;
    processedStores.add(storeId);

    const productIds = Object.keys(productQtys).map(String);
    if (productIds.length === 0) continue;

    // Fetch latest store_inventory stock & availability so we never auto-enable another store's item
    let liveRowByProduct = {};
    let fetchedLiveOk = false;
    try {
      const { data: liveRows, error: liveErr } = await supabase
        .from('store_inventory')
        .select('product_id,stock,is_available')
        .eq('store_id', storeId)
        .in('product_id', productIds);
      if (!liveErr && liveRows) {
        fetchedLiveOk = true;
        liveRows.forEach(r => {
          liveRowByProduct[String(r.product_id)] = {
            stock: parseInt(r.stock, 10) || 0,
            is_available: r.is_available === true
          };
        });
      }
    } catch (e) {
      console.warn('⚠️ Could not fetch live stock before deduction, falling back to cache:', e);
    }

    const upsertRows = [];
    for (const [productId, qty] of Object.entries(productQtys)) {
      const product = products.find(p => p.id == productId);
      if (!product) continue;

      const liveRow = liveRowByProduct[String(productId)] || null;
      const isHomeStore = !product.assigned_store || product.assigned_store === storeId;
      const isEnabledAtStore = liveRow ? liveRow.is_available : isHomeStore;

      // Guard: if storeId is NOT the product's assigned_store and not explicitly enabled there,
      // deduct from product.assigned_store instead of creating a phantom is_available=true row!
      if (fetchedLiveOk && !isHomeStore && !isEnabledAtStore && !processedStores.has(product.assigned_store)) {
        queueFallbackDeduction(product.assigned_store, productId, qty);
        continue;
      }

      const baseStock = liveRow
        ? liveRow.stock
        : getProductStockAtStore(product, storeId);
      const newStock = baseStock - qty;

      upsertRows.push({
        store_id: storeId,
        product_id: String(productId),
        stock: newStock,
        is_available: isEnabledAtStore
      });

      // Update local cache immediately without altering is_available unexpectedly
      setProductStoreInventoryLocal(product, storeId, newStock, isEnabledAtStore);
      checkAndNotifyOutOfStock(product.id, product.name, newStock, storeId);
    }

    if (upsertRows.length > 0) {
      const { error } = await upsertStoreInventoryRows(upsertRows);
      if (error) {
        console.error(`❌ Stock update failed for store ${storeId}:`, error);
      } else {
        console.log(`✅ Stock deducted for ${upsertRows.length} item(s) @ ${storeId}`);
      }
    }
  }
}

async function saveTransactionToSheet(transaction) {
  try {
    console.log('💾 Saving transaction:', transaction.transaction_id);
    console.log('📋 Customer ID:', transaction.customer_id);
    
    // 1. Save to transactions table
        // 1. Save to transactions table
    const { data, error } = await supabase
      .from('transactions')
      .insert([{
        transaction_id: transaction.transaction_id,
        timestamp: transaction.timestamp,
        items: transaction.items || [],
        total: transaction.total || 0,
        payment_method: transaction.payment_method || 'Cash',
        cash_received: transaction.cash_received || 0,
        store: transaction.store || currentStore || '',
        employee_id: transaction.employee_id,
        employee_name: transaction.employee_name || currentEmployee?.name || '',
        settled: transaction.settled || false,
        refunded: transaction.refunded || false,
        refund_of: transaction.refund_of || '',
        original_payment_method: transaction.original_payment_method || '',
        customer_id: transaction.customer_id || '',
        points_awarded: transaction.points_awarded || 0,
        discount: transaction.discount || 0,
        buy2_free1_discount: transaction.buy2_free1_discount || 0,
        buy3_free1_discount: transaction.buy3_free1_discount || 0,
        custom_discount: transaction.custom_discount || 0,
        refunded_by: transaction.refunded_by || '',
        staff_discount: transaction.staff_discount || 0,
        sales_person_name: transaction.sales_person_name || '',
        sales_person_id: transaction.sales_person_id || '',
        store_breakdown: transaction.store_breakdown || null  // ✅ NEW
      }])
      .select();
    
    if (error) {
      console.error('❌ Save transaction error:', error);
      return false;
    }
    
    console.log('✅ Transaction saved:', data);
    if (typeof invalidateAllReportCaches === 'function') invalidateAllReportCaches();
    preloadedReportCache = null;

    // 2. ✅ IRS Reporting for Card and Alipay — Admin On-Behalf sales ONLY
    if (isIrsPaymentMethod(transaction.payment_method)) {
      if (isAdminOnBehalfForIRS(transaction)) {
        console.log(`📋 Saving Admin On-Behalf sale to IRS report (${transaction.payment_method})`);
        
        const invoiceNo = await getNextIRSInvoiceNumber();
        
        const { data: irsData, error: irsError } = await supabase
          .from('irs_reporting')
          .insert([{
            invoice_no: invoiceNo,
            transaction_id: transaction.transaction_id,
            timestamp: transaction.timestamp,
            items: JSON.stringify(transaction.items || []),
            total: transaction.total || 0,
            store: transaction.store || currentStore || '',
            employee_id: transaction.employee_id,
            employee_name: transaction.employee_name || currentEmployee?.name || ''
          }])
          .select();
        
        if (irsError) {
          console.error('❌ IRS reporting error:', irsError);
          await showAlertModal('⚠️ IRS Report Warning', 
            `Transaction saved but IRS report failed.\n` +
            `Error: ${irsError.message}\n\n` +
            `Transaction ID: ${transaction.transaction_id}\n` +
            `Please manually record this transaction for IRS purposes.`
          );
        } else {
          console.log(`✅ IRS report saved: ${invoiceNo}`, irsData);
        }
      } else {
        console.log(`ℹ️ Skipping IRS reporting for non-admin own sale (${transaction.payment_method}) — saved to transactions only.`);
      }
    }
    
    return true;
    
  } catch (err) {
    console.error('❌ saveTransactionToSheet error:', err);
    return false;
  }
}

async function completeCheckout(paymentMethod, cashReceived) {
  if (checkoutLock) {
    console.warn('Checkout already in progress, ignoring duplicate call.');
    return;
  }
  checkoutLock = true;

  const confirmCashBtn = document.getElementById('confirmCashBtn');
  const confirmOtherBtn = document.getElementById('confirmOtherBtn');
  if (confirmCashBtn) confirmCashBtn.disabled = true;
  if (confirmOtherBtn) confirmOtherBtn.disabled = true;

  try {
    document.getElementById('paymentModal').style.display = 'none';
    const totalAmount = pendingTransaction.totalAmount;

    // ✅ NEW: Force-refresh category→store map right before checkout
    await fetchCategoryStoreMap(true);
    console.log('🔎 Checkout: categoryStoreMap has', Object.keys(categoryStoreMap).length, 'entries');

    const transactionId = await getNextTransactionNumber(currentStore);
    const salesPersonSelect = document.getElementById('soldBySelectCart');
    const selectedOption = salesPersonSelect.options[salesPersonSelect.selectedIndex];
    const salesPersonName = selectedOption ? selectedOption.text.split(' (ID:')[0] : '';
    const salesPersonId = salesPersonSelect.value;

    // ✅ Get customer data
    const customerToUse = selectedCustomer || window.selectedCustomer;
    let sessionCustomer = null;
    if (!customerToUse) {
      try {
        const saved = sessionStorage.getItem('selectedCustomer');
        if (saved) {
          sessionCustomer = JSON.parse(saved);
          console.log('🔄 Found customer in sessionStorage:', sessionCustomer);
        }
      } catch(e) {}
    }
    const finalCustomer = customerToUse || sessionCustomer;

    const customerPhone = finalCustomer ? finalCustomer.phone : null;
    const customerId = finalCustomer ? finalCustomer.id : null;

    const checkoutStore = (currentEmployee && !currentEmployee.isAdmin && currentEmployee.store)
      ? currentEmployee.store
      : currentStore;

    // ============================================================
    // ✅ Calculate sale items with all special offers
    // ============================================================
    const saleItems = cart.map(item => {
      let specialPrice = null;
      let specialLabel = null;

      if (item.product.category === "100ML PERFUME EDP" || item.product.category === "50ML PERFUME EDP") {
        specialPrice = 1;
        specialLabel = "RM 1";
      } else if (item.product.category === "15ML PERFUME EDP") {
        specialPrice = 10;
        specialLabel = "RM 10";
      } else if (item.product.category === "CAR AROMATIC") {
        specialPrice = 5;
        specialLabel = "RM 5";
      }

      const isEligibleForSpecial = specialPrice !== null;
      const isThreeStateItem = item.product.category === "CAR AROMATIC" || item.product.category === "15ML PERFUME EDP";

      let specialCount = 0;
      let regularCount = item.quantity;
      let freeCount = item.freeQuantity || 0;
      let itemTotal = 0;
      let isSpecialActive = false;
      let isFreeActive = false;
      let effectivePrice = item.product.price;

      if (isThreeStateItem) {
        if (item.offerState === 1) {
          specialCount = Math.min(item.specialQuantity || 1, item.quantity);
          regularCount = item.quantity - specialCount;
          const regularTotal = regularCount * item.product.price;
          const specialTotal = specialCount * specialPrice;
          itemTotal = regularTotal + specialTotal;
          isSpecialActive = true;
          effectivePrice = specialPrice;
        } else if (item.offerState === 2) {
          freeCount = Math.min(1, item.quantity);
          const paidCount = item.quantity - freeCount;
          itemTotal = paidCount * item.product.price;
          isFreeActive = true;
          effectivePrice = 0;
        } else {
          itemTotal = item.quantity * item.product.price;
          effectivePrice = item.product.price;
          freeCount = 0;
        }
      } else if (isEligibleForSpecial && item.specialPriceActive) {
        specialCount = Math.min(item.specialQuantity || 1, item.quantity);
        regularCount = item.quantity - specialCount;
        const regularTotal = regularCount * item.product.price;
        const specialTotal = specialCount * specialPrice;
        itemTotal = regularTotal + specialTotal;
        isSpecialActive = true;
        effectivePrice = specialPrice;
        freeCount = 0;
      } else {
        const paidQty = item.quantity - freeCount;
        itemTotal = paidQty * item.product.price;
        effectivePrice = item.product.price;
      }

      return {
        id: item.product.id,
        store_id: (currentEmployee && !canViewAllStoreItems() && currentEmployee.store)
          ? currentEmployee.store
          : (item.storeId || getStoreForProduct(item.product)),
        category: item.product.category,
        name: item.product.name,
        price: item.product.price,
        effective_price: isSpecialActive ? specialPrice : (isFreeActive ? 0 : item.product.price),
        special_label: isSpecialActive ? specialLabel : (isFreeActive ? 'FREE' : null),
        quantity: item.quantity,
        regular_quantity: regularCount,
        special_quantity: specialCount,
        free_quantity: freeCount,
        total: itemTotal,
        is_special_offer: isSpecialActive,
        is_free_offer: isFreeActive,
        offer_state: item.offerState || 0,
        special_price_active: isSpecialActive
      };
    });

    // ============================================================
    // ✅ NEW: Build per-store breakdown from sale items
    // ============================================================
    const storeBreakdown = buildStoreBreakdown(saleItems);
    console.log('📦 Store breakdown:', storeBreakdown);
    console.log('📦 Store count:', Object.keys(storeBreakdown).length);

    // ============================================================
    // ✅ Build transaction
    // ============================================================
    const transaction = {
      transaction_id: transactionId,
      items: saleItems,
      total: totalAmount,
      payment_method: paymentMethod,
      cash_received: cashReceived || 0,
      timestamp: new Date().toISOString(),
      discount: discountAmount || 0,
      buy2_free1_discount: buy2Free1Discount || 0,
      buy3_free1_discount: buy3Free1Discount || 0,
      custom_discount: pendingTransaction?.effectiveCustomDiscount ?? (customDiscount || 0),
      staff_discount: staffDiscount || 0,
      prize_claimed: claimedReceiptInfo || null,
      customer_id: customerId,
      customer_phone: customerPhone,
      store: checkoutStore,
      employee_id: currentEmployee.id,
      employee_name: currentEmployee.name,
      sales_person_name: salesPersonName || '',
      sales_person_id: salesPersonId || '',
      // ✅ NEW: Multi-store breakdown
      store_breakdown: storeBreakdown
    };

    console.log('💾 Transaction with customer:', {
      transaction_id: transactionId,
      customer_id: customerId,
      customer_phone: customerPhone,
      total: totalAmount,
      store_count: Object.keys(storeBreakdown).length
    });

    // ============================================================
    // Print receipt (BEFORE saving)
    // ============================================================
    let receiptPrinted = false;
    if (window.printerAPI?.isConnected && window.printerAPI.printReceipt) {
      const transactionWithName = {
        ...transaction,
        employee_name: currentEmployee.name,
        store: currentStore
      };
      receiptPrinted = await printReceiptWithAnimation(transactionWithName, 2);
      if (receiptPrinted) {
        console.log('✅ Receipt printed successfully');
      } else {
        console.warn('⚠️ Receipt printing failed or was cancelled');
      }
    } else {
      const connectNow = await showConfirmModal(
        '🖨️ Printer Not Connected',
        'Would you like to connect a printer to print the receipt now?'
      );
      if (connectNow) {
        showLoading('Opening Bluetooth selection...');
        try {
          await connectPrinter();
          hideLoading();
          await showAlertModal('✅ Connected', 'Printer connected successfully!');
          const transactionWithName = {
            ...transaction,
            employee_name: currentEmployee.name,
            store: currentStore
          };
          receiptPrinted = await printReceiptWithAnimation(transactionWithName, 2);
          if (receiptPrinted) {
            console.log('✅ Receipt printed after connection');
          }
        } catch (err) {
          hideLoading();
          await showAlertModal('❌ Connection Failed', 'Could not connect to printer. You can print later from Receipts.');
        }
      } else {
        await showAlertModal('📋 Reminder', 'Receipt was not printed. You can reprint later from the Receipts section.');
      }
    }

    // ============================================================
    // ✅ SAVE TRANSACTION
    // ============================================================
    showLoading('Processing transaction...');
    const success = await saveTransactionToSheet(transaction);
    hideLoading();

    if (success) {
      // ============================================================
      // ✅ NEW: Deduct stock from EACH item's assigned store
      // ============================================================
      console.log('🔄 Deducting stock per store...');
      await deductStockPerStore(saleItems);

      localStorage.setItem(`products_${currentStore}`, JSON.stringify({
        timestamp: Date.now(),
        products: products
      }));

      console.log('🔄 Syncing data after sale...');
      try {
        await backgroundSync(true);
        console.log('✅ Background sync completed after sale');
      } catch (syncErr) {
        console.warn('⚠️ Background sync failed after sale:', syncErr);
      }

      // ============================================================
      // Lucky Draw checkout features hidden (clear any pending prize state silently)
      // ============================================================
      pendingPrize = null;
      claimedReceiptInfo = null;

      // ============================================================
      // ✅ CLEAR CART AFTER PRIZE IS CLAIMED
      // ============================================================
      clearCart();

      // ============================================================
      // ✅ UPDATE CUSTOMER POINTS
      // ============================================================
      console.log('🔍 DEBUG: About to update customer points');
      console.log('🔍 customerId:', customerId);
      console.log('🔍 customerPhone:', customerPhone);
      console.log('🔍 totalAmount:', totalAmount);

      if (customerPhone) {
        try {
          let { data: customerData, error: customerError } = await supabase
            .from('customers')
            .select('id, points, name, phone')
            .eq('phone', customerPhone)
            .maybeSingle();

          if (customerError) {
            console.error('❌ Error finding customer:', customerError);
            throw customerError;
          }

          if (!customerData) {
            console.warn('⚠️ Customer not found with phone:', customerPhone);
            if (customerId) {
              console.log('🔄 Trying to find by ID:', customerId);
              const { data: idData, error: idError } = await supabase
                .from('customers')
                .select('id, points, name, phone')
                .eq('id', customerId)
                .maybeSingle();

              if (idError || !idData) {
                throw new Error('Customer not found by phone or ID');
              }
              customerData = idData;
            } else {
              throw new Error('Customer not found');
            }
          }

          console.log('✅ Customer found:', customerData);

          const pointsEarned = Math.floor(totalAmount);
          console.log('========================================');
          console.log('⭐ CUSTOMER POINTS UPDATE START');
          console.log('👤 Customer:', customerData.name);
          console.log('📱 Phone:', customerData.phone);
          console.log('🆔 ID:', customerData.id);
          console.log('💰 Total Amount:', totalAmount);
          console.log('⭐ Points to Earn:', pointsEarned);

          const currentPoints = customerData.points || 0;
          const newPoints = currentPoints + pointsEarned;

          console.log('📊 Current points:', currentPoints);
          console.log('📊 New points:', newPoints);

          const { data: updateData, error: updateError } = await supabase
            .from('customers')
            .update({ points: newPoints })
            .eq('id', customerData.id)
            .select();

          if (updateError) {
            console.error('❌ Error updating customer points:', updateError);
            throw updateError;
          }

          console.log('✅ Supabase update response:', updateData);

          const { data: verifyData, error: verifyError } = await supabase
            .from('customers')
            .select('id, points')
            .eq('id', customerData.id)
            .maybeSingle();

          if (verifyError) {
            console.error('❌ Error verifying points:', verifyError);
          } else {
            console.log('✅ Verified points:', verifyData);
          }

          if (selectedCustomer) {
            selectedCustomer.points = newPoints;
            selectedCustomer.id = customerData.id;
            try {
              sessionStorage.setItem('selectedCustomer', JSON.stringify(selectedCustomer));
            } catch(e) {}
          }
          if (window.selectedCustomer) {
            window.selectedCustomer.points = newPoints;
            window.selectedCustomer.id = customerData.id;
          }

          updateCustomerDisplay();

          console.log('✅ Points updated successfully!');
          console.log('⭐ New total points:', newPoints);
          console.log('========================================');

          await showAlertModal('⭐ Points Earned!',
            `${customerData.name || 'Customer'} earned ${pointsEarned} points!\n` +
            `Total points: ${newPoints}`
          );

        } catch (err) {
          console.error('❌ Failed to update customer points:', err);
          await showAlertModal('⚠️ Points Update Failed',
            `Transaction completed but points update failed.\n` +
            `Error: ${err.message || 'Unknown error'}\n` +
            `Please contact support to have points added manually.`
          );
        }
      } else {
        console.log('ℹ️ No customer selected, skipping points update');
      }

      renderProductGrid();

      // ============================================================
      // ✅ SHOW STORE BREAKDOWN IN CONFIRMATION MODAL
      // ============================================================
      let breakdownText = '';
      const breakdownEntries = Object.entries(storeBreakdown);
      if (breakdownEntries.length > 1) {
        breakdownText = '\n\n📦 Sale attributed to:\n' +
          breakdownEntries.map(([sid, data]) => {
            const s = stores.find(x => x.store_id === sid);
            return `• ${s ? s.name : sid}: RM ${data.total.toFixed(2)}`;
          }).join('\n');
      }

      await showAlertModal('✅ Transaction Complete!',
        `Transaction ID: ${transaction.transaction_id}\n` +
        `Total: RM ${totalAmount.toFixed(2)}\n` +
        `Payment: ${paymentMethod}\n` +
        `Items: ${saleItems.length}` +
        breakdownText
      );

    } else {
      console.warn('⚠️ Transaction failed, saving to pending...');
      pendingSales.push(transaction);
      localStorage.setItem('pendingSales', JSON.stringify(pendingSales));
      await syncPendingSales();

      await showAlertModal('⚠️ Offline Mode',
        'Transaction saved locally and will sync when online.\n' +
        `Transaction ID: ${transaction.transaction_id}`
      );
    }
  } catch (err) {
    console.error('Checkout error:', err);
    await showAlertModal('Error', 'An error occurred during checkout. Please try again.');
  } finally {
    checkoutLock = false;
    if (confirmCashBtn) confirmCashBtn.disabled = false;
    if (confirmOtherBtn) confirmOtherBtn.disabled = false;
  }
}



function processClaimBarcode() {
  const code = claimBarcodeBuffer.trim();
  if (code === '') return;
  document.getElementById('claimReceiptInput').value = code;
  checkReceiptForClaim();
  resetClaimBarcodeBuffer();
}
// ============================================================
// PRINTER MANAGER UI FUNCTIONS
// ============================================================

// Show a small status message inside the modal
function setPrinterModalStatus(icon, title, subtitle, color = '#64748b') {
  const box = document.getElementById('printerStatusModal');
  if (!box) return;
  box.style.borderLeftColor = color;
  box.innerHTML = `
    <span style="font-size: 1.8rem;">${icon}</span>
    <div style="flex: 1;">
      <div style="font-weight: 600; color: #0f172a;">${title}</div>
      <div style="font-size: 0.85rem; color: #64748b;">${subtitle}</div>
    </div>
  `;
}

// Update the modal status based on current state
function refreshPrinterModalStatus() {
  if (isPrinterConnected && wifiPrinterConnected) {
    const label = wifiPrinterName || 'Unknown Printer';
    const macLine = wifiPrinterMac ? `MAC: ${wifiPrinterMac}` : '';
    setPrinterModalStatus('✅', label, macLine, '#059669');
  } else {
    setPrinterModalStatus('⚪', 'Not Connected', 
      'No printer bridge active', '#64748b');
  }
}

// Open the printer modal
function openPrinterModal() {
  const modal = document.getElementById('printerModal');
  if (!modal) return;
  
  // Pre-fill IP
  const ipInput = document.getElementById('esp32PrinterIpInput');
  if (ipInput) {
    ipInput.value = ESP32_PRINTER_URL.replace('http://', '').replace('https://', '');
  }
  
  // Refresh status
  refreshPrinterModalStatus();
  
  // Hide scan results by default
  const scanResults = document.getElementById('printerScanResults');
  if (scanResults) scanResults.style.display = 'none';
  
  // Hide manual pair section
  const pairSection = document.getElementById('manualPairSection');
  if (pairSection) pairSection.style.display = 'none';
  
  modal.style.display = 'flex';
}

// ---- Save ESP32 IP ----
async function savePrinterIp() {
  const input = document.getElementById('esp32PrinterIpInput');
  if (!input) return;
  let ip = input.value.trim();
  if (!ip) {
    await showAlertModal('Error', 'Please enter a valid IP address');
    return;
  }
  if (!ip.startsWith('http')) ip = 'http://' + ip;
  localStorage.setItem('esp32_printer_ip', ip);
  await showAlertModal('✅ Saved', `ESP32 IP saved as ${ip}. Refreshing...`);
  setTimeout(() => location.reload(), 800);
}

// ---- Auto Connect ----
async function handleAutoConnect() {
  setPrinterModalStatus('🔄', 'Connecting...', 'Auto-detecting printer', '#3b82f6');
  try {
    await connectPrinter();
    refreshPrinterModalStatus();
    await showAlertModal('✅ Connected', 
      isPrinterConnected ? `Printer: ${wifiPrinterMac || 'Ready'}` : 'Connection failed'
    );
  } catch (err) {
    setPrinterModalStatus('❌', 'Connection Failed', err.message, '#ef4444');
    await showAlertModal('❌ Connection Failed', 
      `Could not connect to printer.\n\n${err.message}\n\n` +
      `Make sure ESP32 is powered and on the same WiFi.`
    );
  }
}

// ---- Scan for Printers ----
async function handleScanPrinters() {
  const results = document.getElementById('printerScanResults');
  if (!results) return;
  
  results.style.display = 'block';
  results.innerHTML = `
    <div style="text-align: center; padding: 20px; color: #64748b;">
      <div style="font-size: 2rem; margin-bottom: 8px;">📡</div>
      <div>Scanning for Bluetooth printers...</div>
      <div style="font-size: 0.85rem; margin-top: 4px;">This may take 15-20 seconds</div>
    </div>
  `;
  
  try {
    if (isBlockedMixedContentEsp32Url(ESP32_PRINTER_URL)) {
      throw new Error(`Local WiFi printer (${ESP32_PRINTER_URL}) cannot be accessed while the POS is open over HTTPS. Use an HTTP local server or HTTPS bridge URL.`);
    }
    const res = await fetch(`${ESP32_PRINTER_URL}/bt/scan`, { cache: 'no-store' });
    const data = await res.json();
    
    if (!data.ok) throw new Error(data.error || 'Scan failed');
    
    const devices = data.devices || [];
    
    if (devices.length === 0) {
      results.innerHTML = `
        <div style="text-align: center; padding: 20px; color: #64748b;">
          <div style="font-size: 2rem; margin-bottom: 8px;">📭</div>
          <div>No devices found</div>
          <div style="font-size: 0.85rem;">Make sure printer is ON and nearby</div>
        </div>
      `;
      return;
    }
    
    // Render device list
    let html = `<div style="font-size: 0.8rem; font-weight: 600; color: #475569; margin-bottom: 8px; padding: 0 8px;">
      📱 Found ${devices.length} device${devices.length > 1 ? 's' : ''}
    </div>`;
    
    devices.forEach(dev => {
      const isPrinter = dev.is_printer || false;
      const bg = isPrinter ? '#f0fdf4' : '#f8fafc';
      const border = isPrinter ? '#10b981' : '#e2e8f0';
      const badge = isPrinter 
        ? '<span style="background: #10b981; color: white; font-size: 0.65rem; padding: 2px 8px; border-radius: 8px; font-weight: 700;">PRINTER</span>'
        : '<span style="background: #94a3b8; color: white; font-size: 0.65rem; padding: 2px 8px; border-radius: 8px; font-weight: 600;">UNKNOWN</span>';
      
      const name = dev.name || '(no name)';
      const mac = dev.real_mac || dev.mac || 'N/A';
      const rssi = dev.rssi || 'N/A';
      
      html += `
        <div style="
          display: flex; justify-content: space-between; align-items: center;
          background: ${bg}; border: 2px solid ${border};
          border-radius: 12px; padding: 12px 16px; margin-bottom: 8px;
          gap: 12px; flex-wrap: wrap;">
          <div style="flex: 1; min-width: 140px;">
            <div style="font-weight: 600; font-size: 0.95rem; display: flex; align-items: center; gap: 6px;">
              ${escapeHtml(name)} ${badge}
            </div>
            <div style="font-family: monospace; font-size: 0.8rem; color: #3b82f6; margin-top: 2px;">
              ${escapeHtml(mac)}
            </div>
            <div style="font-size: 0.75rem; color: #64748b; margin-top: 2px;">
              📶 ${rssi} dBm
            </div>
          </div>
          <button onclick="selectPrinterForPair('${escapeHtml(mac)}', '${escapeHtml(name).replace(/'/g, "\\'")}')"
                  style="background: #3b82f6; color: white; border: none; border-radius: 40px;
                         padding: 8px 16px; font-size: 0.85rem; font-weight: 600; cursor: pointer;
                         white-space: nowrap;">
            📝 Pair
          </button>
        </div>
      `;
    });
    
    results.innerHTML = html;
    
  } catch (err) {
    results.innerHTML = `
      <div style="text-align: center; padding: 20px; color: #dc2626;">
        <div style="font-size: 2rem; margin-bottom: 8px;">❌</div>
        <div>Scan failed</div>
        <div style="font-size: 0.85rem;">${escapeHtml(err.message)}</div>
      </div>
    `;
  }
}

// ---- Select a printer for manual pairing ----
function selectPrinterForPair(mac, name) {
  const section = document.getElementById('manualPairSection');
  const nameEl = document.getElementById('manualPairDeviceName');
  const pinEl = document.getElementById('manualPairPin');
  
  if (section && nameEl && pinEl) {
    section.style.display = 'block';
    nameEl.innerHTML = `Selected: <strong>${escapeHtml(name)}</strong><br><code style="color:#3b82f6;">${escapeHtml(mac)}</code>`;
    pinEl.value = '0000';
    
    // Store selected MAC
    section.dataset.mac = mac;
    section.dataset.name = name;
    
    // Scroll to the section
    section.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

// ---- Confirm Manual Pair ----
async function confirmManualPair() {
  const section = document.getElementById('manualPairSection');
  if (!section || !section.dataset.mac) {
    await showAlertModal('Error', 'No printer selected');
    return;
  }
  
  const mac = section.dataset.mac;
  const name = section.dataset.name;
  const pin = document.getElementById('manualPairPin').value.trim() || '0000';
  
  setPrinterModalStatus('🔄', 'Pairing...', `${name} with PIN ${pin}`, '#f59e0b');
  
  try {
    if (isBlockedMixedContentEsp32Url(ESP32_PRINTER_URL)) {
      throw new Error(`Local WiFi printer (${ESP32_PRINTER_URL}) cannot be accessed over HTTPS.`);
    }
    // Save MAC first
    await fetch(`${ESP32_PRINTER_URL}/bt/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mac: mac, name: name })
    });
    
    // Then connect
    const res = await fetch(`${ESP32_PRINTER_URL}/bt/connect`, {
      method: 'POST',
      cache: 'no-store'
    });
    const data = await res.json();
    
    if (data.ok) {
      wifiPrinterConnected = true;
      isPrinterConnected = true;
      wifiPrinterMac = data.mac || mac;
	  wifiPrinterName = data.name || name;
      
      window.printerAPI = {
        isConnected: true,
        printReceipt: printReceipt,
        openDrawer: openCashDrawer,
        printPrizeVoucher: printPrizeVoucher,
        printPromoVoucher: printPromoVoucher,
        printSettlementReport: printSettlementReport,
        isWifi: true,
        mac: wifiPrinterMac
      };
      
      refreshPrinterModalStatus();
      
      // Hide manual pair section
      section.style.display = 'none';
      section.dataset.mac = '';
      
      await showAlertModal('✅ Paired & Connected', 
        `Successfully paired with ${name}\n\nMAC: ${wifiPrinterMac}\n\nThe printer will auto-connect on next ESP32 boot.`
      );
    } else {
      throw new Error(data.error || 'Pair failed');
    }
  } catch (err) {
    setPrinterModalStatus('❌', 'Pair Failed', err.message, '#ef4444');
    await showAlertModal('❌ Pair Failed', 
      `${err.message}\n\nCheck the PIN and try again.`
    );
  }
}

// ---- Disconnect ----
async function handleDisconnect() {
  setPrinterModalStatus('🔄', 'Disconnecting...', 'Please wait', '#f59e0b');
  await disconnectPrinter();
  refreshPrinterModalStatus();
  await showAlertModal('Disconnected', 'Printer has been disconnected.');
}

// ---- Forget Saved Printer ----
async function handleForget() {
  const confirmed = await showConfirmModal(
    '🗑️ Forget Saved Printer',
    `<div style="text-align:left;">
      <p>This will clear the saved printer MAC from ESP32.</p>
      <p style="margin-top:12px; color:#64748b; font-size:0.9rem;">
        You will need to scan and pair again next time.
      </p>
    </div>`
  );
  
  if (!confirmed) return;
  
  setPrinterModalStatus('🔄', 'Forgetting...', 'Clearing saved MAC', '#ef4444');
  
  try {
    // Disconnect first
    try {
      await fetch(`${ESP32_PRINTER_URL}/bt/disconnect`, { method: 'POST' });
    } catch(e) {}
    
    // Clear by saving a placeholder then... actually we need to delete
    // Since our firmware doesn't have a delete endpoint, we'll send an invalid MAC
    await fetch(`${ESP32_PRINTER_URL}/bt/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mac: '00:00:00:00:00:00', name: 'NONE' })
    });
    
    // Update local state
    wifiPrinterConnected = false;
    isPrinterConnected = false;
    wifiPrinterMac = '';
    window.printerAPI = {
      isConnected: false,
      printReceipt: printReceipt,
      openDrawer: openCashDrawer,
      printPrizeVoucher: printPrizeVoucher,
      printPromoVoucher: printPromoVoucher,
      printSettlementReport: printSettlementReport
    };
    
    stopPrinterHealthCheck();
    refreshPrinterModalStatus();
    
    await showAlertModal('✅ Forgotten', 
      'Saved printer has been cleared. ESP32 will no longer auto-connect.'
    );
  } catch (err) {
    setPrinterModalStatus('❌', 'Forget Failed', err.message, '#ef4444');
    await showAlertModal('Error', `Failed to forget printer: ${err.message}`);
  }
}

// ---- Wire up the buttons (run after DOM ready) ----
document.addEventListener('DOMContentLoaded', function() {
  const autoBtn = document.getElementById('autoConnectPrinterBtn');
  const scanBtn = document.getElementById('scanPrinterBtn');
  const discBtn = document.getElementById('disconnectPrinterBtn');
  const forgetBtn = document.getElementById('forgetPrinterBtn');
  const saveIpBtn = document.getElementById('savePrinterIpBtn');
  const confirmPairBtn = document.getElementById('confirmManualPairBtn');
  const cancelPairBtn = document.getElementById('cancelManualPairBtn');
  
  if (autoBtn) autoBtn.addEventListener('click', handleAutoConnect);
  if (scanBtn) scanBtn.addEventListener('click', handleScanPrinters);
  if (discBtn) discBtn.addEventListener('click', handleDisconnect);
  if (forgetBtn) forgetBtn.addEventListener('click', handleForget);
  if (saveIpBtn) saveIpBtn.addEventListener('click', savePrinterIp);
  if (confirmPairBtn) confirmPairBtn.addEventListener('click', confirmManualPair);
  if (cancelPairBtn) cancelPairBtn.addEventListener('click', () => {
    const section = document.getElementById('manualPairSection');
    if (section) {
      section.style.display = 'none';
      section.dataset.mac = '';
    }
  });
});
// ==================== LUCKY DRAW FUNCTIONS ====================

async function saveToLuckyDraw(transaction, customerPhone = null) {
  try {
    console.log('🎲 SAVE TO LUCKY DRAW CALLED!');
    console.log('Transaction total:', transaction.total);
    console.log('Customer phone:', customerPhone);
    console.log('🏪 Store from transaction:', transaction.store);
    console.log('🏪 Current store:', currentStore);
    
    // Check if transaction qualifies for lucky draw
    const qualifies = transaction.total >= 5;
    
    if (!qualifies) {
      console.log('❌ Transaction does not qualify for lucky draw (below RM 5)');
      return false;
    }
    
    console.log('✅ Transaction qualifies for Lucky Draw!');
    
    // ✅ Get the correct store - use transaction.store first
    const storeForLuckyDraw = transaction.store || currentStore || '';
    console.log('🏪 Using store for Lucky Draw:', storeForLuckyDraw);
    
    // Check if this transaction already has a lucky draw entry
    const { data: existing, error: checkError } = await supabase
      .from('lucky_draw_prizes')
      .select('id, prize_label, discount_value, store')
      .eq('receipt', transaction.transaction_id)
      .maybeSingle();
    
    if (checkError) {
      console.error('Error checking existing lucky draw:', checkError);
    }
    
    // Store the transaction ID for later use
    window._luckyDrawTransactionId = transaction.transaction_id;
    
    // If already exists, show the print modal directly
    if (existing) {
      console.log('Lucky draw entry already exists for this transaction');
      console.log('Store in existing entry:', existing.store);
      
      // ✅ If the store is wrong, update it!
      if (existing.store !== storeForLuckyDraw) {
        console.log('🔄 Updating store from', existing.store, 'to', storeForLuckyDraw);
        const { error: updateError } = await supabase
          .from('lucky_draw_prizes')
          .update({ store: storeForLuckyDraw })
          .eq('receipt', transaction.transaction_id);
        
        if (updateError) {
          console.error('❌ Error updating store:', updateError);
        } else {
          console.log('✅ Store updated successfully!');
        }
      }
      
      document.getElementById('luckyDrawReceiptNumber').innerText = transaction.transaction_id;
      document.getElementById('luckyDrawPrizeLabel').innerText = existing.prize_label || 'RM 38 FREE GIFT';
      document.getElementById('luckyDrawPrintModal').style.display = 'flex';
      return true;
    }
    
    // ✅ BUILD THE URL WITH STORE PARAMETER
    let luckyUrl = `https://teohmarcus584.github.io/salesanalysis/?receipt=${transaction.transaction_id}`;
    if (customerPhone) {
      luckyUrl += `&phone=${encodeURIComponent(customerPhone)}`;
    }
    // ✅ CRITICAL: Add store parameter
    luckyUrl += `&store=${encodeURIComponent(storeForLuckyDraw)}`;
    
    console.log('🔗 Opening Lucky Draw URL:', luckyUrl);
    
    // Show the lucky draw modal
    const txIdSpan = document.getElementById('luckyTxId');
    if (txIdSpan) {
      txIdSpan.innerText = transaction.transaction_id;
    }
    
    // ✅ Store the URL for the button
    const openBtn = document.getElementById('openLuckyDrawBtn');
    if (openBtn) {
      openBtn.dataset.url = luckyUrl;
    }
    
    const luckyModal = document.getElementById('luckyDrawModal');
    if (luckyModal) {
      luckyModal.style.display = 'flex';
    }
    
    return true;
    
  } catch (err) {
    console.error('Lucky draw error:', err);
    return false;
  }
}
async function debugLuckyDraw(receiptNumber) {
  console.log('🔍 DEBUGGING LUCKY DRAW FOR:', receiptNumber);
  
  // 1. Check lucky_draw_prizes table
  const { data: luckyData, error: luckyError } = await supabase
    .from('lucky_draw_prizes')
    .select('*')
    .eq('receipt', receiptNumber)
    .maybeSingle();
  
  if (luckyError) {
    console.error('❌ Error checking lucky_draw_prizes:', luckyError);
  }
  
  if (!luckyData) {
    console.log('❌ No entry found in lucky_draw_prizes for receipt:', receiptNumber);
  } else {
    console.log('📋 lucky_draw_prizes entry:');
    console.log('  - ID:', luckyData.id);
    console.log('  - Receipt:', luckyData.receipt);
    console.log('  - Prize:', luckyData.prize_label);
    console.log('  - Store:', luckyData.store);
    console.log('  - Claimed:', luckyData.claimed);
    console.log('  - Claimed At:', luckyData.claimed_at);
  }
  
  // 2. Check transactions table
  const { data: txData, error: txError } = await supabase
    .from('transactions')
    .select('*')
    .eq('transaction_id', receiptNumber)
    .maybeSingle();
  
  if (txError) {
    console.error('❌ Error checking transactions:', txError);
  }
  
  if (!txData) {
    console.log('❌ No transaction found for receipt:', receiptNumber);
  } else {
    console.log('📋 Transaction found:');
    console.log('  - Store:', txData.store);
    console.log('  - Total:', txData.total);
    console.log('  - Customer:', txData.customer_phone);
  }
  
  return { luckyDraw: luckyData, transaction: txData };
}

// Call from console: debugLuckyDraw('QUE00123456')
// ==================== LUCKY DRAW EVENT LISTENERS ====================


// Open Lucky Draw link AND show print modal with auto-print
// Open Lucky Draw link with phone number
document.getElementById('openLuckyDrawBtn').addEventListener('click', function() {
  const txId = document.getElementById('luckyTxId').innerText;
  
  // ✅ Get the URL from data attribute (which now includes store)
  const url = this.dataset.url || `https://teohmarcus584.github.io/salesanalysis/?receipt=${txId}`;
  
  if (!txId || txId === '') {
    showAlertModal('Error', 'No transaction ID found.');
    return;
  }
  
  // Store the transaction ID globally
  window._luckyDrawTransactionId = txId;
  
  // ✅ Open the Lucky Draw page with the URL (includes store and phone if available)
  window.open(url, '_blank');
  
  // Close the lucky draw modal
  document.getElementById('luckyDrawModal').style.display = 'none';
  
  // Show the print modal with a message
  document.getElementById('luckyDrawReceiptNumber').innerText = txId;
  document.getElementById('luckyDrawPrizeLabel').innerText = '🎰 Waiting for spin result...';
  document.getElementById('luckyDrawPrintModal').style.display = 'flex';
  
  // Start checking for the lucky draw result
  checkForLuckyDrawResult(txId);
});

// Close Lucky Draw Print Modal
document.getElementById('closeLuckyDrawPrintModal').addEventListener('click', function() {
  document.getElementById('luckyDrawPrintModal').style.display = 'none';
  if (window._luckyDrawCheckInterval) {
    clearInterval(window._luckyDrawCheckInterval);
  }
});

document.getElementById('closeLuckyDrawPrintModalBtn').addEventListener('click', function() {
  document.getElementById('luckyDrawPrintModal').style.display = 'none';
  if (window._luckyDrawCheckInterval) {
    clearInterval(window._luckyDrawCheckInterval);
  }
});

// Print Prize Voucher
document.getElementById('printPrizeVoucherBtn').addEventListener('click', async function() {
  const receiptNumber = document.getElementById('luckyDrawReceiptNumber').innerText;
  const prizeLabel = document.getElementById('luckyDrawPrizeLabel').innerText;
  
  if (!receiptNumber || receiptNumber === '') {
    await showAlertModal('Error', 'No receipt number found.');
    return;
  }
  
  if (prizeLabel === 'Waiting for spin result...') {
    await showAlertModal('Waiting', 'Please wait for the customer to spin and win a prize.');
    return;
  }
  
  // Check if the lucky draw entry exists
  try {
    const { data, error } = await supabase
      .from('lucky_draw_prizes')
      .select('*')
      .eq('receipt', receiptNumber)
      .maybeSingle();
    
    if (error) {
      console.error('Error checking lucky draw:', error);
      await showAlertModal('Error', 'Failed to check prize status.');
      return;
    }
    
    if (!data) {
      await showAlertModal('Not Found', 'No lucky draw prize found for this receipt. Please make sure the customer has spun the wheel.');
      return;
    }
    
    // Check if printer is connected
    if (!isPrinterConnected) {
      showLoading('Printer not connected. Opening Bluetooth selection...');
      try {
        await connectPrinter();
        hideLoading();
      } catch (err) {
        hideLoading();
        await showAlertModal('Connection Failed', 'Could not connect to printer. Please try again.');
        return;
      }
    }
    
    // Print the prize voucher
    const prizeLabelToPrint = data.prize_label || 'RM 38 FREE GIFT';
    const success = await printPrizeVoucher(prizeLabelToPrint, receiptNumber);
    
    if (success) {
      await showAlertModal('Success', 'Lucky Draw voucher printed successfully!');
      document.getElementById('luckyDrawPrintModal').style.display = 'none';
      if (window._luckyDrawCheckInterval) {
        clearInterval(window._luckyDrawCheckInterval);
      }
    } else {
      await showAlertModal('Print Failed', 'Could not print voucher. Check printer connection.');
    }
    
  } catch (err) {
    console.error('Print voucher error:', err);
    await showAlertModal('Error', 'Failed to print voucher: ' + err.message);
  }
});

// Check for Lucky Draw Result (polling)
// ==================== LUCKY DRAW CHECK FUNCTION ====================

function checkForLuckyDrawResult(txId) {
  // Clear any existing interval
  if (window._luckyDrawCheckInterval) {
    clearInterval(window._luckyDrawCheckInterval);
  }
  
  let attempts = 0;
  const maxAttempts = 60; // 60 * 2 seconds = 2 minutes max
  
  window._luckyDrawCheckInterval = setInterval(async function() {
    attempts++;
    
    try {
      const { data, error } = await supabase
        .from('lucky_draw_prizes')
        .select('prize_label, discount_value, store, claimed')  // ✅ Include store
        .eq('receipt', txId)
        .maybeSingle();
      
      if (error) {
        console.error('Polling error:', error);
        return;
      }
      
      if (data) {
        // Found the prize - update the print modal
        console.log('✅ Lucky draw prize found!', data);
        console.log('🏪 Store in lucky draw:', data.store);
        
        document.getElementById('luckyDrawReceiptNumber').innerText = txId;
        document.getElementById('luckyDrawPrizeLabel').innerText = data.prize_label || 'RM 38 FREE GIFT';
        
        // ✅ Auto-print the voucher
        console.log('🖨️ Auto-printing voucher...');
        
        // Close the print modal
        document.getElementById('luckyDrawPrintModal').style.display = 'none';
        
        // Clear the interval
        if (window._luckyDrawCheckInterval) {
          clearInterval(window._luckyDrawCheckInterval);
          window._luckyDrawCheckInterval = null;
        }
        
        // ✅ Print the voucher automatically
        try {
          // Check if printer is connected
          if (!isPrinterConnected) {
            showLoading('Printer not connected. Opening Bluetooth selection...');
            try {
              await connectPrinter();
              hideLoading();
            } catch (err) {
              hideLoading();
              await showAlertModal('Connection Failed', 'Could not connect to printer. Please try again.');
              return;
            }
          }
          
          // Print the prize voucher
          const prizeLabelToPrint = data.prize_label || 'RM 38 FREE GIFT';
          const success = await printPrizeVoucher(prizeLabelToPrint, txId);
          
          if (success) {
            await showAlertModal('🎉 Prize Printed!', 
              `The customer has won: ${data.prize_label}\n\n🖨️ Voucher printed successfully!`
            );
          } else {
            await showAlertModal('Print Failed', 'Could not print voucher. Check printer connection.');
          }
          
        } catch (printErr) {
          console.error('Print error:', printErr);
          await showAlertModal('Print Failed', 'Error printing voucher: ' + printErr.message);
        }
        
      } else if (attempts >= maxAttempts) {
        // Timeout - stop checking
        console.log('⏰ Lucky draw check timed out');
        if (window._luckyDrawCheckInterval) {
          clearInterval(window._luckyDrawCheckInterval);
          window._luckyDrawCheckInterval = null;
        }
        
        document.getElementById('luckyDrawPrizeLabel').innerText = '⚠️ Spin not completed';
        await showAlertModal('Timeout', 'The customer has not completed the spin. Please ask them to spin the wheel.');
      }
      
    } catch (err) {
      console.error('Polling error:', err);
    }
  }, 2000); // Check every 2 seconds
}

// Close Lucky Draw Modal
function closeLuckyDrawModal() {
  const modal = document.getElementById('luckyDrawModal');
  if (modal) {
    modal.style.display = 'none';
  }
}

// Close when clicking overlay
document.getElementById('luckyDrawModal').addEventListener('click', function(e) {
  if (e.target === this) {
    closeLuckyDrawModal();
  }
});

// Add close button to lucky draw modal if it doesn't have one
function addLuckyDrawCloseButton() {
  const luckyModal = document.getElementById('luckyDrawModal');
  const container = luckyModal?.querySelector('.modal-container');
  if (container && !container.querySelector('.close-modal')) {
    const closeBtn = document.createElement('span');
    closeBtn.className = 'close-modal';
    closeBtn.id = 'closeLuckyDrawModal';
    closeBtn.innerHTML = '×';
    closeBtn.style.cssText = 'position: absolute; top: 16px; right: 20px; font-size: 28px; font-weight: bold; cursor: pointer; color: #64748b; line-height: 1; z-index: 10;';
    container.prepend(closeBtn);
    closeBtn.addEventListener('click', closeLuckyDrawModal);
  }
}

// Call this after DOM is ready
setTimeout(addLuckyDrawCloseButton, 500);
async function getNextIRSInvoiceNumber() {
  try {
    console.log('📋 Getting next IRS invoice number...');
    
    // ✅ Get the single highest invoice number
    const { data, error } = await supabase
      .from('irs_reporting')
      .select('invoice_no')
      .ilike('invoice_no', 'INV-%')  // Only get regular invoices
      .not('invoice_no', 'ilike', 'REF-%')  // Exclude refund invoices
      .order('invoice_no', { ascending: false })
      .limit(1);
    
    if (error) {
      console.error('❌ Error getting invoice numbers:', error);
      return `INV-${Date.now()}`;
    }
    
    let highestNum = 0;
    
    if (data && data.length > 0 && data[0].invoice_no) {
      const match = data[0].invoice_no.match(/INV-(\d+)/);
      if (match) {
        highestNum = parseInt(match[1]);
        console.log(`📊 Highest invoice number: ${highestNum}`);
      }
    }
    
    const nextNum = highestNum + 1;
    const newInvoice = `INV-${nextNum}`;
    
    console.log(`📋 NEW invoice number: ${newInvoice}`);
    return newInvoice;
    
  } catch (err) {
    console.error('❌ getNextIRSInvoiceNumber error:', err);
    return `INV-${Date.now()}`;
  }
}
async function getNextTransactionNumber(store) {
  try {
    // Get prefix dynamically
    const prefix = await getStorePrefix(store);
    
    console.log(`🔍 Getting next transaction number for ${store} with prefix ${prefix}`);
    
    // Get ALL transactions with this prefix
    const { data, error } = await supabase
      .from('transactions')
      .select('transaction_id')
      .ilike('transaction_id', `${prefix}%`)
      .order('transaction_id', { ascending: false });
    
    if (error) {
      console.error('❌ Error fetching transactions:', error);
      throw error;
    }
    
    let highestNum = 0;
    
    if (data && data.length > 0) {
      console.log(`📋 Found ${data.length} transactions with prefix ${prefix}`);
      
      // Extract all numbers and find the highest
      for (const row of data) {
        const id = row.transaction_id;
        // Extract number from PREFIXXXXXX format
        const match = id.match(new RegExp(`${prefix}(\\d+)`));
        if (match) {
          const num = parseInt(match[1]);
          if (num > highestNum) {
            highestNum = num;
          }
        }
      }
      
      console.log(`📊 Highest number found: ${highestNum}`);
    } else {
      console.log(`📊 No existing transactions found for ${prefix}, starting at 1`);
    }
    
    // Start from 1 if no transactions found
    const nextNum = highestNum + 1;
    
    // Ensure we have 6 digits (pad with zeros)
    const paddedNum = String(nextNum).padStart(6, '0');
    const newId = `${prefix}${paddedNum}`;
    
    console.log(`✅ Generated new transaction ID: ${newId}`);
    return newId;
    
  } catch (err) {
    console.error('❌ Failed to get transaction number:', err);
    // Fallback: use timestamp
    const prefix = await getStorePrefix(store);
    const timestamp = Date.now().toString().slice(-6);
    const fallbackId = `${prefix}${timestamp}`;
    console.log(`⚠️ Using fallback ID: ${fallbackId}`);
    return fallbackId;
  }
}

// ==================== PRINTER FUNCTIONS (ESP32 WiFi Bridge) ====================

let wifiPrinterConnected = false;
let wifiPrinterMac = "";
let wifiPrinterName = "";   // ✅ NEW
let printerHealthCheckInterval = null;

// ============================================================
// CONNECT PRINTER - talks to ESP32 over WiFi
// ============================================================
async function connectPrinter() {
  const statusEl = document.getElementById('printerStatusModal');
  const connectBtn = document.getElementById('connectPrinterModalBtn');

  if (connectBtn) connectBtn.disabled = true;
  if (statusEl) {
    statusEl.innerText = '🔍 Checking ESP32 printer bridge...';
    statusEl.style.color = '#3b82f6';
  }

  try {
    if (isBlockedMixedContentEsp32Url(ESP32_PRINTER_URL)) {
      throw new Error(`Local WiFi printer (${ESP32_PRINTER_URL}) cannot be reached from an HTTPS page. Open the POS over HTTP on your local network or configure an HTTPS printer bridge URL.`);
    }

    // ============================================================
    // STEP 1: Get printer status (single clean attempt with timeout)
    // ============================================================
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    let statusRes;
    try {
      statusRes = await fetch(`${ESP32_PRINTER_URL}/status`, {
        signal: controller.signal,
        cache: 'no-store'
      });
    } finally {
      clearTimeout(timeoutId);
    }

    if (!statusRes.ok) {
      throw new Error(`ESP32 returned HTTP ${statusRes.status}`);
    }

    const status = await statusRes.json();

    // ============================================================
    // STEP 2: If ESP32 already has BT printer, we're done
    // ============================================================
    if (status.bt_connected === true) {
      wifiPrinterConnected = true;
      isPrinterConnected = true;
      wifiPrinterMac = status.mac || "";
      wifiPrinterName = status.name || "";

      window.printerAPI = {
        isConnected: true,
        printReceipt: printReceipt,
        openDrawer: openCashDrawer,
        printPrizeVoucher: printPrizeVoucher,
        printPromoVoucher: printPromoVoucher,
        printSettlementReport: printSettlementReport,
        isWifi: true,
        mac: wifiPrinterMac
      };

      updatePrinterStatusUI();
      startPrinterHealthCheck();

      if (statusEl) {
        statusEl.innerText = `✅ Ready (${wifiPrinterName || wifiPrinterMac || 'Printer'})`;
        statusEl.style.color = '#2c7a4b';
      }

      const modal = document.getElementById('printerModal');
      if (modal) modal.style.display = 'none';

      if (connectBtn) connectBtn.disabled = false;
      return true;
    }

    // ============================================================
    // STEP 3: Ask ESP32 to connect to BT printer
    // ============================================================
    if (statusEl) {
      statusEl.innerText = '🔗 ESP32 connecting to printer...';
      statusEl.style.color = '#f59e0b';
    }

    const connRes = await fetch(`${ESP32_PRINTER_URL}/bt/connect`, {
      method: 'POST',
      cache: 'no-store'
    });

    if (!connRes.ok) {
      throw new Error(`/bt/connect returned HTTP ${connRes.status}`);
    }

    const connData = await connRes.json();

    if (!connData.ok) {
      throw new Error(connData.error || 'ESP32 could not connect to BT printer');
    }

    // ============================================================
    // SUCCESS
    // ============================================================
    wifiPrinterConnected = true;
    isPrinterConnected = true;
    wifiPrinterMac = connData.mac || "";
    wifiPrinterName = connData.name || "";

    window.printerAPI = {
      isConnected: true,
      printReceipt: printReceipt,
      openDrawer: openCashDrawer,
      printPrizeVoucher: printPrizeVoucher,
      printPromoVoucher: printPromoVoucher,
      printSettlementReport: printSettlementReport,
      isWifi: true,
      mac: wifiPrinterMac
    };

    updatePrinterStatusUI();
    startPrinterHealthCheck();

    if (statusEl) {
      statusEl.innerText = `✅ Connected (${wifiPrinterName || wifiPrinterMac || 'Printer'})`;
      statusEl.style.color = '#2c7a4b';
    }

    const modal = document.getElementById('printerModal');
    if (modal) modal.style.display = 'none';

    if (connectBtn) connectBtn.disabled = false;
    return true;

  } catch (err) {
    const friendlyMsg = err?.name === 'AbortError'
      ? `Printer bridge timed out at ${ESP32_PRINTER_URL}`
      : (err?.message || 'Could not reach printer bridge');
    console.warn('⚠️ Printer unavailable:', friendlyMsg);

    if (statusEl) {
      statusEl.innerText = `⚠️ ${friendlyMsg}`;
      statusEl.style.color = '#ef4444';
    }

    if (connectBtn) connectBtn.disabled = false;
    throw new Error(friendlyMsg);
  }
}

// ============================================================
// DISCONNECT PRINTER
// ============================================================
async function disconnectPrinter() {
  stopPrinterHealthCheck();
  
  try {
    if (wifiPrinterConnected) {
      await fetch(`${ESP32_PRINTER_URL}/bt/disconnect`, {
        method: 'POST',
        cache: 'no-store'
      }).catch(() => {});
    }
  } catch (e) { /* ignore */ }
  
  wifiPrinterConnected = false;
  isPrinterConnected = false;
  wifiPrinterMac = "";
  wifiPrinterName = "";
  window.printerAPI = {
    isConnected: false,
    printReceipt: printReceipt,
    openDrawer: openCashDrawer,
    printPrizeVoucher: printPrizeVoucher,
    printPromoVoucher: printPromoVoucher,
    printSettlementReport: printSettlementReport
  };
  
  updatePrinterStatusUI();
}

// ============================================================
// PRINTER STATUS UI
// ============================================================
function updatePrinterStatusUI() {
  const statusEl = document.getElementById('printerStatusModal');
  if (!statusEl) return;
  
  if (isPrinterConnected && wifiPrinterConnected) {
    const label = wifiPrinterName || wifiPrinterMac || 'Printer';
    statusEl.innerText = `✅ Connected: ${label}`;
    statusEl.style.color = '#2c7a4b';
  } else {
    statusEl.innerText = '⚪ Not connected';
    statusEl.style.color = '#64748b';
  }
  
  const printerBtn = document.getElementById('printerIconBtn');
  if (printerBtn) {
    if (isPrinterConnected) {
      printerBtn.style.background = '#2c7a4b';
      printerBtn.title = 'Printer connected';
    } else {
      printerBtn.style.background = '#1e293b';
      printerBtn.title = 'Printer not connected';
    }
  }
  
  const connectBtn = document.getElementById('connectPrinterModalBtn');
  if (connectBtn) {
    connectBtn.innerText = isPrinterConnected ? 'Disconnect' : 'Connect Printer';
  }
}

// ============================================================
// HEALTH CHECK
// ============================================================
function startPrinterHealthCheck() {
  stopPrinterHealthCheck();
  
  printerHealthCheckInterval = setInterval(async () => {
    if (!wifiPrinterConnected) return;
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const res = await fetch(`${ESP32_PRINTER_URL}/status`, {
        signal: controller.signal,
        cache: 'no-store'
      });
      clearTimeout(timeoutId);
      
      const status = await res.json();
      
      if (!status.bt_connected) {
        console.warn('⚠️ Printer disconnected from ESP32');
        wifiPrinterConnected = false;
        isPrinterConnected = false;
        window.printerAPI.isConnected = false;
        updatePrinterStatusUI();
      }
      
      if (window._printerFailCount) window._printerFailCount = 0;
      
    } catch (err) {
      console.warn('⚠️ ESP32 health check failed:', err.message);
      
      if (!window._printerFailCount) window._printerFailCount = 0;
      window._printerFailCount++;
      
      if (window._printerFailCount >= 3) {
        wifiPrinterConnected = false;
        isPrinterConnected = false;
        window.printerAPI.isConnected = false;
        updatePrinterStatusUI();
        window._printerFailCount = 0;
      }
    }
  }, 15000);
}

function stopPrinterHealthCheck() {
  if (printerHealthCheckInterval) {
    clearInterval(printerHealthCheckInterval);
    printerHealthCheckInterval = null;
  }
  window._printerFailCount = 0;
}

// ============================================================
// SEND CHUNKED DATA - posts to ESP32 via HTTP
// ============================================================
async function sendChunkedData(data, chunkSize = 500) {
  // Convert Uint8Array → string → URL-encoded form body
  let raw = '';
  if (typeof data === 'string') {
    raw = data;
  } else if (data instanceof Uint8Array) {
    for (let i = 0; i < data.length; i++) {
      raw += String.fromCharCode(data[i]);
    }
  } else {
    raw = String(data);
  }

  const formBody = 'data=' + encodeURIComponent(raw);
  console.log(`Sending ${raw.length} raw → ${formBody.length} encoded bytes`);

  const doPrint = async () => {
    if (isBlockedMixedContentEsp32Url(ESP32_PRINTER_URL)) {
      throw new Error(`Local WiFi printer (${ESP32_PRINTER_URL}) cannot be reached from an HTTPS page.`);
    }
    return fetch(`${ESP32_PRINTER_URL}/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formBody,
      cache: 'no-store'
    });
  };

  try {
    let res = await doPrint();

    // If ESP32 says "not connected", auto-connect and retry once
    if (res.status === 503) {
      console.log('⚠️ ESP32 says not connected — trying /bt/connect...');
      try {
        const reconnectRes = await fetch(`${ESP32_PRINTER_URL}/bt/connect`, {
          method: 'POST'
        });
        const reconnectData = await reconnectRes.json();
        console.log('Reconnect result:', reconnectData);

        if (reconnectData.ok) {
          // Retry the print
          res = await doPrint();
        }
      } catch (reconnectErr) {
        console.warn('Reconnect failed:', reconnectErr);
      }
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const result = await res.json();
    console.log('ESP32 response:', result);

    if (!result.ok) {
      throw new Error(result.error || 'Print failed');
    }

    // Success — mark connected
    wifiPrinterConnected = true;
    isPrinterConnected = true;
    if (window.printerAPI) window.printerAPI.isConnected = true;

    console.log(`✅ Printed ${result.bytes} bytes via ESP32`);
    return true;

  } catch (err) {
    console.warn('⚠️ Print failed:', err?.message || err);
    throw err;
  }
}
// ============================================================
// OPEN CASH DRAWER
// ============================================================
async function openCashDrawer() {
  if (!wifiPrinterConnected) {
    await showAlertModal('Printer not connected', 'Please connect the WiFi printer first.');
    return false;
  }
  
  try {
    const drawerCommand = new Uint8Array([0x1B, 0x70, 0x00, 0x19, 0xFA]);
    await sendChunkedData(drawerCommand, 64);
    console.log('✅ Cash drawer opened');
    return true;
  } catch (err) {
    console.error('❌ Drawer error:', err);
    await showAlertModal('Drawer Error', 'Failed to open drawer. Check printer connection.');
    return false;
  }
}

// ============================================================
// VAR MIGRATION - Keep the old `printerCharacteristic` variable
// ============================================================
// The old code used `printerCharacteristic` in some checks - we keep it
// as a sentinel so those checks still work
let printerCharacteristic = { wifi: true };  // sentinel

// ============================================================
// KEEP printReceipt(), printPrizeVoucher(), printPromoVoucher(), 
// printSettlementReport(), printReceiptWithAnimation() UNCHANGED
// ============================================================
// ============================================================
// PRINT RECEIPT
// ============================================================
async function printReceipt(transaction, copies = 1) {
  if (!isPrinterConnected || !wifiPrinterConnected) {
    await showAlertModal('Printer required', 'Connect the WiFi printer first.');
    return false;
  }
  
  try {
    const paperSize = document.getElementById('paperSizeSelectModal').value;
    localStorage.setItem('printerPaperSize', paperSize);
    const encoder = new TextEncoder();
    const employeeName = transaction.employee_name || getEmployeeName(transaction.employee_id) || 'N/A';
    const storeLocation = transaction.store ? transaction.store.charAt(0).toUpperCase() + transaction.store.slice(1) : 'Queens';
    const maxChars = paperSize === '58' ? 32 : 48;

    function formatProductLine(name, price, qty, total, isNegative = false) {
      const nameLine = name;
      const sign = isNegative ? '-' : '';
      const qtyStr = `${qty} x RM ${price.toFixed(2)}`;
      const totalStr = `${sign} RM ${Math.abs(total).toFixed(2)}`;
      let spaceNeeded = maxChars - totalStr.length;
      let qtyLine = qtyStr;
      if (qtyLine.length > spaceNeeded) {
        qtyLine = qtyLine.substring(0, spaceNeeded - 3) + '...';
      } else {
        qtyLine = qtyLine.padEnd(spaceNeeded);
      }
      qtyLine += `\x1B\x45\x01${totalStr}\x1B\x45\x00`;
      return [nameLine, qtyLine];
    }

    const separator = '-'.repeat(maxChars);

    function buildReceiptContent(copyLabel) {
      const lines = [];
      lines.push(`STORE LOCATION : ${storeLocation}`);
      lines.push(`CASHIER ID : ${employeeName}`);
      lines.push(`SALES PERSON : ${transaction.sales_person_name || 'N/A'}`);
      lines.push(separator);

      if (transaction.total < 0) {
        lines.push(`\x1B\x45\x01********** REFUND **********\x1B\x45\x00`);
        lines.push(separator);
      }

      for (const item of transaction.items) {
        let paidQty = item.quantity - (item.free_quantity || 0);
        let freeQty = item.free_quantity || 0;
        const isRefund = transaction.total < 0;

        if (isRefund) {
          paidQty = Math.abs(paidQty);
          freeQty = 0;
        }

        if (paidQty > 0) {
          const itemTotal = paidQty * item.price;
          const [nameLine, qtyLine] = formatProductLine(item.name, item.price, paidQty, itemTotal, isRefund);
          if (isRefund) {
            lines.push(`[REFUND] ${nameLine}`);
          } else {
            lines.push(nameLine);
          }
          lines.push(qtyLine);
        }

        if (freeQty > 0 && !isRefund) {
          const itemTotal = 0;
          const [nameLine, qtyLine] = formatProductLine(item.name, 0, freeQty, itemTotal, false);
          lines.push(nameLine);
          lines.push(qtyLine);
        }
      }

      lines.push(separator);

      if (transaction.discount > 0) lines.push(`Lucky Draw Discount : -RM ${transaction.discount.toFixed(2)}`);
      if (transaction.buy2_free1_discount > 0) lines.push(`Car Aromatic Promo : -RM ${transaction.buy2_free1_discount.toFixed(2)}`);
      if (transaction.buy3_free1_discount > 0) lines.push(`15ml Perfume EDP Promo : -RM ${transaction.buy3_free1_discount.toFixed(2)}`);
      if (transaction.custom_discount > 0) lines.push(`Custom Discount     : -RM ${transaction.custom_discount.toFixed(2)}`);
      if (transaction.staff_discount > 0) lines.push(`Staff 10% Discount  : -RM ${transaction.staff_discount.toFixed(2)}`);

      const paymentLines = [];
      paymentLines.push(`PAYMENT METHOD : ${transaction.payment_method}`);
      if (transaction.cash_received && transaction.payment_method === 'Cash') {
        const change = transaction.cash_received - transaction.total;
        paymentLines.push(`CHANGE : RM ${change.toFixed(2)}`);
      }

      const footerLines = [
        'THANK YOU FOR YOUR PURCHASE',
        'ANY ENQUIRY PLEASE CONTACT',
        '+60134665841 ( MARCUS )',
        'GOODS SOLD ARE NOT REFUNDABLE'
      ];
      const centeredFooter = `\x1B\x61\x01${footerLines.join('\n')}\x1B\x61\x00`;

      const date = new Date(transaction.timestamp);
      const formattedDate = `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
      const txnLine = `TXN   : ${transaction.transaction_id}`;
      const dateLine = `DATE  : ${formattedDate}`;

      let text = '';
      text += `\x1B\x45\x01${copyLabel}\x1B\x45\x00\n`;
      text += lines.join('\n') + '\n';

      const totalAmount = transaction.total;
      const totalLine = `TOTAL : RM ${totalAmount.toFixed(2)}`;
      text += `\x1B\x45\x01\x1D\x21\x11${totalLine}\x1D\x21\x00\x1B\x45\x00\n`;

      text += paymentLines.join('\n') + '\n';
      text += separator + '\n';
      text += centeredFooter + '\n';
      text += txnLine + '\n' + dateLine + '\n\n';

      return text;
    }

    let allCommands = [];

    for (let i = 0; i < copies; i++) {
      const copyLabel = (copies === 2 && i === 0) ? "CUSTOMER COPY" : (copies === 2 && i === 1) ? "MERCHANT COPY" : "";
      const receiptText = buildReceiptContent(copyLabel);
      let commands = [];
      commands.push(0x1B, 0x40);
      commands.push(0x1B, 0x61, 0x01);
      commands.push(0x1B, 0x45, 0x01);
      commands.push(0x1D, 0x21, 0x11);
      const titleText = "UL PERFUMERIE";
      for (let c of titleText) commands.push(c.charCodeAt(0));
      commands.push(0x0A);
      commands.push(0x1B, 0x45, 0x00);
      commands.push(0x1D, 0x21, 0x00);
      const regText = "PG0492353-A";
      for (let c of regText) commands.push(c.charCodeAt(0));
      commands.push(0x0A);
      commands.push(0x1B, 0x61, 0x00);
      commands.push(0x0A);

      for (let c of receiptText) commands.push(c.charCodeAt(0));

      const barcodeData = encoder.encode(transaction.transaction_id);
      const barcodeLen = barcodeData.length;
      commands.push(0x1D, 0x68, 0x40);
      commands.push(0x1D, 0x77, 0x02);
      commands.push(0x1B, 0x61, 0x01);
      commands.push(0x1D, 0x6B, 0x49, barcodeLen);
      for (let j = 0; j < barcodeLen; j++) commands.push(barcodeData[j]);
      commands.push(0x0A, 0x0A);
      commands.push(0x1B, 0x61, 0x00);

      commands.push(0x1D, 0x56, 0x41, 0x00);

      if (i === 0 && transaction.payment_method === 'Cash') {
        const drawerCommand = [0x1B, 0x70, 0x00, 0x19, 0xFA];
        commands = commands.slice(0, -4).concat(drawerCommand, commands.slice(-4));
      }

          allCommands = allCommands.concat(commands);
    }

    // ✅ DEBUG — log what we're about to send
    console.log('📤 About to send', allCommands.length, 'bytes');
    console.log('📤 First 50 bytes:', allCommands.slice(0, 50).join(','));
    console.log('📤 Last 50 bytes:', allCommands.slice(-50).join(','));

    await sendChunkedData(new Uint8Array(allCommands), 500);
    return true;
  } catch (err) {
    console.error('printReceipt error:', err);
    return false;
  }
}

// ============================================================
// PRINT PRIZE VOUCHER
// ============================================================
async function printPrizeVoucher(prizeLabel, receiptNumber, spinDate = new Date()) {
  if (!isPrinterConnected || !wifiPrinterConnected) {
    await showAlertModal('Printer not connected', 'Please connect the WiFi printer first.');
    return false;
  }
  
  try {
    const encoder = new TextEncoder();
    
    function formatDate(date) {
      const d = date.getDate().toString().padStart(2, '0');
      const m = (date.getMonth() + 1).toString().padStart(2, '0');
      const y = date.getFullYear();
      return `${d}/${m}/${y}`;
    }
    
    const validFrom = new Date(spinDate.getFullYear(), spinDate.getMonth(), spinDate.getDate());
    const validTill = new Date(validFrom);
    validTill.setDate(validTill.getDate() + 30);

    const startsWithFree = prizeLabel.trim().toLowerCase().startsWith('free');

    const lines = [
      '',
      'LUCKY DRAW',
      'CONGRATULATIONS',
      'YOU ARE ENTITLED',
      '',
      prizeLabel,
    ];

    if (startsWithFree) {
      lines.push('WITH ANY PURCHASE');
      lines.push('(EXCEPT SPECIAL PROMOTION)');
    } else {
      lines.push('NO STACKING PROMO');
    }
    
    lines.push(
      '',
      `VALID FROM ${formatDate(validFrom)}`,
      `TILL ${formatDate(validTill)}`,
      `Receipt No: ${receiptNumber}`,
      '',
      'VOUCHER CANNOT BE STACKED',
      ''
    );

    const text = lines.join('\n');
    const commands = [];
    commands.push(0x1B, 0x40);
    commands.push(0x1B, 0x52, 0x00);
    commands.push(0x1B, 0x21, 0x00);
    commands.push(0x1B, 0x61, 0x01);
    for (let i = 0; i < text.length; i++) {
      commands.push(text.charCodeAt(i));
    }
    commands.push(0x0A);

    const barcodeData = encoder.encode(receiptNumber);
    const len = barcodeData.length;
    commands.push(0x1D, 0x68, 0x40);
    commands.push(0x1D, 0x77, 0x02);
    commands.push(0x1B, 0x61, 0x01);
    commands.push(0x1D, 0x6B, 0x49, len);
    for (let i = 0; i < len; i++) commands.push(barcodeData[i]);
    commands.push(0x0A, 0x0A);
    commands.push(0x1B, 0x64, 0x03);
    commands.push(0x1D, 0x56, 0x41, 0x00);

    await sendChunkedData(new Uint8Array(commands), 500);
    return true;
  } catch (err) {
    console.error('printPrizeVoucher error:', err);
    return false;
  }
}

// ============================================================
// PRINT PROMO VOUCHER
// ============================================================
async function printPromoVoucher(description, voucherId, validFrom, validTill) {
  if (!isPrinterConnected || !wifiPrinterConnected) return false;

  const encoder = new TextEncoder();
  const maxChars = document.getElementById('paperSizeSelectModal').value === '58' ? 32 : 48;
  const separator = '='.repeat(maxChars);
  const dash = '-'.repeat(maxChars);

  const lines = [
    '',
    'PROMOTIONAL VOUCHER',
    separator,
    `OFFER: ${description}`,
    `CODE: ${voucherId}`,
    dash,
    `VALID FROM: ${validFrom}`,
    `VALID TILL: ${validTill}`,
    separator,
    'TERMS & CONDITIONS',
    '- Present this QR code at checkout',
    '- Not combinable with other promotions',
    '- One time use only',
    separator,
    ''
  ];

  const text = lines.join('\n');

  const commands = [];
  commands.push(0x1B, 0x40);
  commands.push(0x1B, 0x61, 0x01);

  for (let ch of text) commands.push(ch.charCodeAt(0));

  const qrData = voucherId;
  const qrDataLen = qrData.length;

  commands.push(0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00);
  commands.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x43, 0x08);
  commands.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x45, 0x30);
  commands.push(0x1D, 0x28, 0x6B, 0x00, 0x00, 0x31, 0x50, 0x30);
  const qrDataCommand = [0x1D, 0x28, 0x6B, (qrDataLen + 3) & 0xFF, ((qrDataLen + 3) >> 8) & 0xFF, 0x31, 0x50, 0x30];
  for (let i = 0; i < qrDataLen; i++) qrDataCommand.push(qrData.charCodeAt(i));
  commands.push(...qrDataCommand);
  commands.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x51, 0x30);

  commands.push(0x0A, 0x0A);
  commands.push(0x1B, 0x64, 0x03);
  commands.push(0x1D, 0x56, 0x41, 0x00);

  return await sendChunkedData(new Uint8Array(commands), 500);
}

// ============================================================
// PRINT SETTLEMENT REPORT
// ============================================================
async function printSettlementReport(store, date, totals) {
  if (!isPrinterConnected || !wifiPrinterConnected) {
    await showAlertModal('Printer not connected', 'Settlement recorded but could not print report. Please connect printer.');
    return false;
  }

  try {
    const paperSize = document.getElementById('paperSizeSelectModal').value;
    const maxChars = paperSize === '58' ? 32 : 48;
    const encoder = new TextEncoder();

    const storeName = store.charAt(0).toUpperCase() + store.slice(1).replace('_', ' ');
    const separator = '='.repeat(maxChars);
    const dash = '-'.repeat(maxChars);

    const lines = [];
    lines.push('');
    lines.push('DAILY SETTLEMENT REPORT');
    lines.push(separator);
    lines.push(`Store     : ${storeName}`);
    lines.push(`Date      : ${date}`);
    lines.push(`Time      : ${new Date().toLocaleString()}`);
    lines.push(separator);
    lines.push('SYSTEM TOTALS');
    lines.push(dash);
    lines.push(`Cash      : RM ${(totals.cashSystem || 0).toFixed(2)}`);
    lines.push(`Card      : RM ${(totals.cardSystem || 0).toFixed(2)}`);
    lines.push(`QR Pay    : RM ${(totals.qrSystem || 0).toFixed(2)}`);
    lines.push(`Alipay    : RM ${(totals.alipaySystem || 0).toFixed(2)}`);
    lines.push(`Refunds   : RM ${(totals.refundSystem || 0).toFixed(2)}`);
    lines.push(separator);
    lines.push('ACTUAL COUNTS');
    lines.push(dash);
    lines.push(`Cash      : RM ${(totals.cashActual || 0).toFixed(2)}`);
    lines.push(`Card      : RM ${(totals.cardActual || 0).toFixed(2)}`);
    lines.push(`QR Pay    : RM ${(totals.qrActual || 0).toFixed(2)}`);
    lines.push(`Alipay    : RM ${(totals.alipayActual || 0).toFixed(2)}`);
    lines.push(separator);
    lines.push('DISCREPANCIES');
    lines.push(dash);
    const cashDiff = (totals.cashActual || 0) - (totals.cashSystem || 0);
    const cardDiff = (totals.cardActual || 0) - (totals.cardSystem || 0);
    const qrDiff = (totals.qrActual || 0) - (totals.qrSystem || 0);
    const alipayDiff = (totals.alipayActual || 0) - (totals.alipaySystem || 0);
    lines.push(`Cash   : ${cashDiff >= 0 ? '+' : ''}RM ${cashDiff.toFixed(2)}`);
    lines.push(`Card   : ${cardDiff >= 0 ? '+' : ''}RM ${cardDiff.toFixed(2)}`);
    lines.push(`QR Pay : ${qrDiff >= 0 ? '+' : ''}RM ${qrDiff.toFixed(2)}`);
    lines.push(`Alipay : ${alipayDiff >= 0 ? '+' : ''}RM ${alipayDiff.toFixed(2)}`);
    lines.push(separator);
    const pettyCashValue = parseFloat(totals.pettyCash) || 0;
    lines.push(`Petty Cash Float : RM ${pettyCashValue.toFixed(2)}`);
    lines.push(separator);
    lines.push('COLLECTED AMOUNT');
    lines.push(dash);
    const totalActual = (totals.cashActual || 0) + (totals.cardActual || 0) + (totals.qrActual || 0) + (totals.alipayActual || 0);
    lines.push(`TOTAL SALES : RM ${totalActual.toFixed(2)}`);
    lines.push(separator);
    lines.push('SIGNATURE');
    lines.push('_________________');
    lines.push('Cashier / Manager');
    lines.push('');
    lines.push('');

    const text = lines.join('\n');
    const commands = [];
    commands.push(0x1B, 0x40);
    commands.push(0x1B, 0x61, 0x01);
    for (let i = 0; i < text.length; i++) {
      commands.push(text.charCodeAt(i));
    }
    commands.push(0x0A);
    commands.push(0x1D, 0x56, 0x41, 0x00);

    await sendChunkedData(new Uint8Array(commands), 500);
    return true;
  } catch (err) {
    console.error('Settlement print error:', err);
    return false;
  }
}
// Those functions all call sendChunkedData() which now posts to ESP32.
// Just make sure they're still in your file AFTER this block.

// ============================================================
// AUTO-CONNECT ON PAGE LOAD (silent attempt)
// ============================================================
async function tryAutoConnectPrinter() {
  if (isBlockedMixedContentEsp32Url(ESP32_PRINTER_URL)) {
    return false;
  }
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${ESP32_PRINTER_URL}/status`, {
      signal: controller.signal,
      cache: 'no-store'
    });
    clearTimeout(timeoutId);
    
    const status = await res.json();
    
    if (status.bt_connected === true) {
      wifiPrinterConnected = true;
      isPrinterConnected = true;
      wifiPrinterMac = status.mac || "";
	  wifiPrinterName = status.name || "";   // ✅ NEW
      
      window.printerAPI = {
        isConnected: true,
        printReceipt: printReceipt,
        openDrawer: openCashDrawer,
        printPrizeVoucher: printPrizeVoucher,
        printPromoVoucher: printPromoVoucher,
        printSettlementReport: printSettlementReport,
        isWifi: true,
        mac: wifiPrinterMac
      };
      
      updatePrinterStatusUI();
      startPrinterHealthCheck();
      
      console.log('✅ WiFi printer auto-connected:', wifiPrinterMac);
      return true;
    } else {
      // ESP32 is reachable — ask it to connect
      const connRes = await fetch(`${ESP32_PRINTER_URL}/bt/connect`, {
        method: 'POST',
        cache: 'no-store'
      });
      const connData = await connRes.json();
      
      if (connData.ok) {
        wifiPrinterConnected = true;
        isPrinterConnected = true;
        wifiPrinterMac = connData.mac || "";
		wifiPrinterName = connData.name || "";   // ✅ NEW
        
        window.printerAPI = {
          isConnected: true,
          printReceipt: printReceipt,
          openDrawer: openCashDrawer,
          printPrizeVoucher: printPrizeVoucher,
          printPromoVoucher: printPromoVoucher,
          printSettlementReport: printSettlementReport,
          isWifi: true,
          mac: wifiPrinterMac
        };
        
        updatePrinterStatusUI();
        startPrinterHealthCheck();
        
        console.log('✅ WiFi printer auto-connected:', wifiPrinterMac);
        return true;
      }
    }
  } catch (err) {
    console.log('ℹ️ WiFi printer not available at startup:', err.message);
  }
  
  return false;
}

async function printReceiptWithAnimation(transaction, copies = 1) {
  return new Promise(async (resolve) => {
    if (!isPrinterConnected || !window.printerAPI?.isConnected) {
      resolve(false);
      return;
    }

    const printContainer = document.createElement('div');
    printContainer.className = 'receipt-print-container';
    printContainer.id = 'printAnimationContainer';
    
    const itemLines = (transaction.items || []).slice(0, 4).map(item => 
      `<span class="line">${escapeHtml(item.name || 'Item')} x${item.quantity || 1}   RM ${((item.price || 0) * (item.quantity || 1)).toFixed(2)}</span>`
    ).join('');
    
    const moreItems = (transaction.items || []).length > 4 
      ? `<span class="line">... and ${(transaction.items || []).length - 4} more items</span>` 
      : '';
    
    printContainer.innerHTML = `
      <div class="printer-icon" id="printAnimIcon">🖨️</div>
      <div class="printing-status" id="printAnimStatus">🖨️ Printing Receipt...</div>
      <div class="printing-subtitle" id="printAnimSubtitle">Please wait, paper is feeding out</div>
      <div class="paper-animation">
        <div class="paper-strip" id="printAnimPaper">
          <span class="line center bold">═══ ${escapeHtml(transaction.store || 'UL PERFUMERIE')} ═══</span>
          <span class="line center" id="txnLine">${escapeHtml(transaction.transaction_id || '')}</span>
          ${itemLines}
          ${moreItems}
          <span class="line total">TOTAL RM ${(transaction.total || 0).toFixed(2)}</span>
          <span class="line center">Thank you!</span>
        </div>
        <div class="paper-slot"></div>
      </div>
      <div class="progress-wrapper">
        <div class="progress-bar">
          <div class="progress-fill" id="printAnimProgress"></div>
        </div>
        <div class="progress-label">
          <span id="printAnimProgressText">0%</span>
          <span id="printAnimProgressStatus">⏳ Feeding paper...</span>
        </div>
      </div>
      <button class="cancel-print-btn" id="printAnimCancel">✕ Cancel</button>
    `;
    document.body.appendChild(printContainer);
    printContainer.style.display = 'flex';

    let cancelled = false;
    let progress = 0;

    document.getElementById('printAnimCancel')?.addEventListener('click', () => {
      cancelled = true;
      printContainer.style.display = 'none';
      printContainer.remove();
      resolve(false);
    });

    const paperStrip = document.getElementById('printAnimPaper');
    if (paperStrip) {
      paperStrip.classList.add('animating');
    }

    try {
      const progressInterval = setInterval(() => {
        if (cancelled) {
          clearInterval(progressInterval);
          return;
        }
        progress += Math.random() * 12 + 3;
        if (progress > 100) progress = 100;
        document.getElementById('printAnimProgress').style.width = progress + '%';
        document.getElementById('printAnimProgressText').textContent = Math.round(progress) + '%';

        const statusEl = document.getElementById('printAnimProgressStatus');
        if (statusEl) {
          if (progress < 30) statusEl.textContent = '⏳ Feeding paper...';
          else if (progress < 60) statusEl.textContent = '📝 Printing content...';
          else if (progress < 85) statusEl.textContent = '📄 Almost done...';
          else statusEl.textContent = '✂️ Cutting...';
        }

        if (progress >= 100) {
          clearInterval(progressInterval);
        }
      }, 150);

      const result = await window.printerAPI.printReceipt(transaction, copies);

      clearInterval(progressInterval);

      if (!cancelled) {
        document.getElementById('printAnimProgress').style.width = '100%';
        document.getElementById('printAnimProgressText').textContent = '100%';
        document.getElementById('printAnimProgressStatus').textContent = '✅ Done!';

        const statusEl = document.getElementById('printAnimStatus');
        if (statusEl) {
          statusEl.textContent = '✅ Receipt Printed!';
          statusEl.style.color = '#059669';
        }
        document.getElementById('printAnimSubtitle').textContent = 'Paper has been fully fed out';

        if (paperStrip) {
          paperStrip.style.height = '75px';
          paperStrip.style.opacity = '1';
        }

        await new Promise(resolve => setTimeout(resolve, 1500));

        printContainer.style.display = 'none';
        printContainer.remove();
        resolve(true);
      }
    } catch (err) {
      console.error('Print error:', err);
      const statusEl = document.getElementById('printAnimStatus');
      if (statusEl) {
        statusEl.textContent = '❌ Print Failed';
        statusEl.style.color = '#ef4444';
      }
      document.getElementById('printAnimSubtitle').textContent = 'Please check printer connection';

      await new Promise(resolve => setTimeout(resolve, 2000));
      printContainer.style.display = 'none';
      printContainer.remove();
      resolve(false);
    }
  });
}

// ==================== REPORTS ====================

let cachedReceipts = null;
let receiptPollingInterval = null;

async function fetchAndCacheReceipts() {
  try {
    console.log('🔄 Auto-refreshing receipts with current filters...');
    
    // ✅ Use current filters from global variable
    let store = currentReceiptFilters.store;
    let employeeId = currentReceiptFilters.employee;
    let from = currentReceiptFilters.from;
    let to = currentReceiptFilters.to;
    let search = currentReceiptFilters.search;
    
    // ✅ For non-admin, force to their specific store (override if needed)
    if (currentEmployee && !currentEmployee.isAdmin) {
      store = currentStore;
      employeeId = 'all';
      console.log('🔒 Non-admin auto-refresh for store:', store);
    }
    
    // ✅ If no filters set, use defaults
    if (!store || store === '' || store === undefined) {
      store = 'all';
      employeeId = 'all';
    }
    
    console.log('📋 Auto-refresh with filters:', { store, employeeId, from, to, search });
    
    let query = supabase
      .from('transactions')
      .select('*')
      .order('timestamp', { ascending: false });
    
    // ✅ Apply store filter (if not 'all') — include multi-store receipts containing this store
    if (store && store !== 'all') {
      query = query.or(`store.eq.${store},store_breakdown.not.is.null`);
      console.log('✅ Auto-refresh filtering by store:', store);
    } else {
      console.log('✅ Auto-refresh: Showing ALL stores');
    }
    
    // ✅ Apply employee filter (if not 'all')
    if (employeeId && employeeId !== 'all') {
      query = query.eq('employee_id', employeeId);
      console.log('✅ Auto-refresh filtering by employee:', employeeId);
    }
    
    // ✅ Apply date filters
    if (from) {
      const startISO = getLocalStartOfDayISO(from);
      if (startISO) query = query.gte('timestamp', startISO);
    }
    if (to) {
      const endISO = getLocalEndOfDayISO(to);
      if (endISO) query = query.lte('timestamp', endISO);
    }
    
    if (search) {
      query = query.or(`transaction_id.ilike.%${search}%`);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('❌ fetchAndCacheReceipts error:', error);
      cachedReceipts = [];
      return;
    }
    
    let filteredData = data || [];
    if (store && store !== 'all') {
      filteredData = filteredData.filter(rec => !!getReceiptForStore(rec, store));
    }

    cachedReceipts = filteredData;
    console.log(`✅ Auto-refresh loaded ${cachedReceipts.length} receipts with filters`);
    
    if (!cachedEmployees || cachedEmployees.length === 0) {
      await loadAndCacheEmployees();
    }

    const modal = document.getElementById('receiptsModal');
    if (modal && modal.style.display === 'flex') {
      renderReceiptsList(cachedReceipts);
    }
  } catch(e) { 
    console.error('fetchAndCacheReceipts error:', e);
    cachedReceipts = [];
  }
}

// ==================== RECEIPT FUNCTIONS ====================

async function fetchReceipts(store, employeeId, from, to, search) {
  try {
    console.log('📜 Fetching receipts with filters...');
    console.log('Store:', store);
    console.log('Employee:', employeeId);
    console.log('From:', from);
    console.log('To:', to);
    console.log('Search:', search);
    
    // ✅ SAVE FILTERS FOR AUTO-REFRESH (including admin selection)
    currentReceiptFilters = {
      store: store,
      employee: employeeId,
      from: from,
      to: to,
      search: search || ''
    };
    
    let query = supabase
      .from('transactions')
      .select('*')
      .order('timestamp', { ascending: false });
    
    if (store && store !== 'all') {
      query = query.or(`store.eq.${store},store_breakdown.not.is.null`);
      console.log('✅ Filtering by store:', store);
    }
    
    if (employeeId && employeeId !== 'all') {
      query = query.eq('employee_id', employeeId);
      console.log('✅ Filtering by employee:', employeeId);
    }
    
    if (from) {
      const fromISO = getLocalStartOfDayISO(from);
      query = query.gte('timestamp', fromISO);
      console.log('✅ From date:', fromISO);
    }
    if (to) {
      const toISO = getLocalEndOfDayISO(to);
      query = query.lte('timestamp', toISO);
      console.log('✅ To date:', toISO);
    }
    
    if (search) {
      query = query.or(`transaction_id.ilike.%${search}%`);
      console.log('✅ Search term:', search);
    }
    
    const { data, error } = await query;
    if (error) {
      console.error('❌ fetchReceipts error:', error);
      cachedReceipts = [];
      renderReceiptsList(cachedReceipts);
      return;
    }
    
    let filteredData = data || [];
    if (store && store !== 'all') {
      filteredData = filteredData.filter(rec => !!getReceiptForStore(rec, store));
    }

    console.log(`✅ Fetched receipts: ${filteredData.length}`);
    
    if (!cachedEmployees || cachedEmployees.length === 0) {
      await loadAndCacheEmployees();
    }

    cachedReceipts = filteredData;
    renderReceiptsList(cachedReceipts);
    
    const msg = document.getElementById('receiptsLoadingMsg');
    if (msg) msg.style.display = 'none';
    
  } catch (err) {
    console.error('❌ fetchReceipts error:', err);
    cachedReceipts = [];
    renderReceiptsList(cachedReceipts);
    await showAlertModal('Error', 'Failed to load receipts.');
  }
}

// In DOMContentLoaded or event listeners section:
document.getElementById('receiptsStoreSelect').addEventListener('change', function() {
  if (currentEmployee?.isAdmin) {
    // ✅ Update filters immediately when admin changes store
    const store = this.value;
    currentReceiptFilters.store = store;
    console.log('🔄 Admin changed store to:', store);
    updateReceipts();
  }
});

document.getElementById('receiptsEmployeeSelect').addEventListener('change', function() {
  if (currentEmployee?.isAdmin) {
    // ✅ Update filters immediately when admin changes employee
    const employee = this.value;
    currentReceiptFilters.employee = employee;
    console.log('🔄 Admin changed employee to:', employee);
    updateReceipts();
  }
});

function isEmployeeAdminByIdOrName(empId, empName) {
  const isAdminEmpRecord = (emp) => resolveEmployeeRole(emp) === 'super_admin';

  if (empId !== undefined && empId !== null && String(empId).trim() !== '') {
    const idStr = String(empId).trim();
    const emp = cachedEmployees.find(e => String(e.id) === idStr);
    if (emp) {
      return isAdminEmpRecord(emp);
    }
  }

  if (empName && typeof empName === 'string') {
    const trimmed = empName.trim().toLowerCase();
    if (trimmed && trimmed !== 'n/a') {
      if (trimmed.includes('admin')) return true;
      const empByName = cachedEmployees.find(
        e => e.name && e.name.trim().toLowerCase() === trimmed
      );
      if (empByName) {
        return isAdminEmpRecord(empByName);
      }
    }
  }

  return false;
}

function isReceiptByAdmin(rec) {
  if (!rec) return false;
  return (
    isEmployeeAdminByIdOrName(rec.employee_id, rec.employee_name) ||
    isEmployeeAdminByIdOrName(rec.sales_person_id, rec.sales_person_name)
  );
}

function isIrsPaymentMethod(method) {
  const m = String(method || '').trim().toLowerCase();
  return m === 'card' || m === 'credit_card' || m === 'credit card' || m === 'alipay';
}

function isAdminOnBehalfForIRS(transaction) {
  if (!transaction) return false;
  const spId = transaction.sales_person_id !== undefined && transaction.sales_person_id !== null
    ? String(transaction.sales_person_id).trim()
    : '';
  const hasSalesPerson = Boolean(spId && spId !== 'null' && spId !== 'undefined');
  const actorId = hasSalesPerson
    ? spId
    : (transaction.employee_id !== undefined && transaction.employee_id !== null
        ? String(transaction.employee_id).trim()
        : '');
  const actorName = hasSalesPerson
    ? (transaction.sales_person_name || '')
    : (transaction.employee_name || '');

  if (actorId && Array.isArray(cachedEmployees) && cachedEmployees.length > 0) {
    const emp = cachedEmployees.find(e => String(e.id).trim() === actorId);
    if (emp) return isEmployeeRecordAdmin(emp) || isMasterStoreMember(emp);
  }

  if (currentEmployee && actorId && String(currentEmployee.id).trim() === actorId) {
    return !!currentEmployee.isAdmin || isMasterStoreMember(currentEmployee);
  }

  if (actorId || actorName) {
    return isEmployeeAdminByIdOrName(actorId, actorName);
  }

  return !!(currentEmployee && (currentEmployee.isAdmin || isMasterStoreMember(currentEmployee)));
}

function getReceiptForStore(rec, targetStore) {
  if (!rec || !targetStore || targetStore === 'all') return rec;

  let breakdown = rec.store_breakdown;
  if (typeof breakdown === 'string') {
    try { breakdown = JSON.parse(breakdown); } catch (e) { breakdown = null; }
  }

  if (breakdown && typeof breakdown === 'object' && Object.keys(breakdown).length > 0) {
    const storeBucket = breakdown[targetStore];
    if (!storeBucket) {
      return null;
    }
    const storeItems = Array.isArray(storeBucket.items) ? storeBucket.items : [];
    const rawStoreTotal = parseFloat(storeBucket.total);
    let storeTotal = !isNaN(rawStoreTotal)
      ? rawStoreTotal
      : storeItems.reduce((sum, it) => {
          const itemTotal = parseFloat(it.total);
          if (!isNaN(itemTotal)) return sum + itemTotal;
          const price = parseFloat(it.price) || 0;
          const qty = parseInt(it.quantity) || 0;
          const freeQty = parseInt(it.free_quantity) || 0;
          return sum + Math.max(0, qty - freeQty) * price;
        }, 0);

    if (parseFloat(rec.total) < 0 && storeTotal > 0) {
      storeTotal = -storeTotal;
    }

    const isSplitMultiStore = Object.keys(breakdown).length > 1;
    return {
      ...rec,
      store: targetStore,
      items: storeItems,
      total: storeTotal,
      ...(isSplitMultiStore ? {
        discount: 0,
        buy2_free1_discount: 0,
        buy3_free1_discount: 0,
        custom_discount: 0,
        staff_discount: 0,
        cash_received: 0
      } : {}),
      _isStoreScopedView: isSplitMultiStore,
      _originalStore: rec.store
    };
  }

  const rawItems = Array.isArray(rec.items) ? rec.items : [];
  const hasPerItemStore = rawItems.some(it => it && (it.store_id || it.storeId));
  if (hasPerItemStore) {
    const filteredItems = rawItems.filter(it => {
      const itemStore = it?.store_id || it?.storeId || rec.store;
      return itemStore === targetStore;
    });
    if (filteredItems.length === 0) return null;
    if (filteredItems.length < rawItems.length) {
      let storeTotal = filteredItems.reduce((sum, it) => {
        const itemTotal = parseFloat(it.total);
        if (!isNaN(itemTotal)) return sum + itemTotal;
        const price = parseFloat(it.price) || 0;
        const qty = parseInt(it.quantity) || 0;
        const freeQty = parseInt(it.free_quantity) || 0;
        return sum + Math.max(0, qty - freeQty) * price;
      }, 0);
      if (parseFloat(rec.total) < 0 && storeTotal > 0) {
        storeTotal = -storeTotal;
      }
      return {
        ...rec,
        store: targetStore,
        items: filteredItems,
        total: storeTotal,
        discount: 0,
        buy2_free1_discount: 0,
        buy3_free1_discount: 0,
        custom_discount: 0,
        staff_discount: 0,
        cash_received: 0,
        _isStoreScopedView: true,
        _originalStore: rec.store
      };
    }
    return rec;
  }

  if (rec.store === targetStore) {
    return rec;
  }

  return null;
}

function renderReceiptsList(receipts) {
  const container = document.getElementById('receiptsList');
  if (!container) return;

  const isNonAdminUser = !currentEmployee || !currentEmployee.isAdmin;
  const nonAdminStore = isNonAdminUser ? (currentEmployee?.store || currentStore) : null;
  const displayReceipts = (receipts || [])
    .map(rec => (isNonAdminUser && nonAdminStore) ? getReceiptForStore(rec, nonAdminStore) : rec)
    .filter(Boolean);
  
  if (displayReceipts.length === 0) {
    container.innerHTML = '<div style="text-align:center; padding:30px;">No receipts found.</div>';
    return;
  }

  const grouped = {};
  displayReceipts.forEach(rec => {
    const ts = rec.timestamp;
    if (!ts) return;
    const dateObj = new Date(ts);
    if (isNaN(dateObj.getTime())) return;
    const dateKey = getLocalDateString(dateObj);
    if (!grouped[dateKey]) grouped[dateKey] = [];
    grouped[dateKey].push(rec);
  });

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  if (sortedDates.length === 0) {
    container.innerHTML = '<div style="text-align:center; padding:30px;">No valid receipts found.</div>';
    return;
  }

  let html = '';
  for (const dateKey of sortedDates) {
    const dayReceipts = grouped[dateKey];
    const sampleDate = new Date(dayReceipts[0].timestamp);
    const formattedDate = sampleDate.toLocaleDateString(undefined, {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });

    html += `
      <div style="margin: 20px 0 12px 0; position: relative;">
        <div style="background: #e2e8f0; height: 2px; margin: 0 10px;"></div>
        <div style="text-align: center; margin-top: -12px;">
          <span style="background: white; padding: 0 16px; font-weight: 600; font-size: 1rem; color: #475569;">📅 ${formattedDate}</span>
        </div>
      </div>
    `;

    for (const rec of dayReceipts) {
      const date = new Date(rec.timestamp).toLocaleString();
      
      let employeeName = rec.employee_name;
      if (!employeeName && rec.employee_id) {
        const emp = cachedEmployees.find(e => String(e.id) === String(rec.employee_id));
        if (emp) employeeName = emp.name;
      }
      if (!employeeName) employeeName = rec.employee_id || 'Unknown';
      
      // ✅ Check if this is a refund
      const isRefund = rec.total < 0 || rec.refunded === true || rec.transaction_id?.startsWith('REF-');
      const refundClass = isRefund ? 'refund-receipt' : '';
      
      // ✅ Refund badge
      const refundBadge = isRefund ? '<span class="refund-badge">🔄 REFUND</span>' : '';
      
      // ✅ Receipt ID with refund indicator
      const receiptIdHtml = isRefund
        ? `<span class="receipt-id">🔴 [REFUND] ${rec.transaction_id} ${refundBadge}</span>`
        : `<span class="receipt-id">${rec.transaction_id}</span>`;

      let itemsHtml = '<div class="receipt-items-list">';
      const items = Array.isArray(rec.items) ? rec.items : [];
      
      if (items.length === 0) {
        itemsHtml += '<div style="color:#94a3b8; font-size:0.85rem;">No items in this receipt</div>';
      } else {
        for (const item of items) {
          const price = parseFloat(item.price) || 0;
          const quantity = parseInt(item.quantity) || 0;
          const freeQuantity = parseInt(item.free_quantity) || 0;
          const paidQty = quantity - freeQuantity;

          if (freeQuantity > 0) {
            itemsHtml += `
              <div class="receipt-item-row" style="color:#10b981; font-style:italic;">
                <span class="receipt-item-name">🎁 ${escapeHtml(item.name || 'Unknown')} (Free)</span>
                <span class="receipt-item-detail">RM 0.00</span>
              </div>
            `;
          }

          if (paidQty > 0) {
            const itemTotal = paidQty * price;
            const isRefundItem = isRefund || rec.total < 0;
            const itemColor = isRefundItem ? '#dc2626' : 'inherit';
            itemsHtml += `
              <div class="receipt-item-row" style="${isRefundItem ? 'color:#dc2626;' : ''}">
                <span class="receipt-item-name">${isRefundItem ? '🔄 ' : ''}${escapeHtml(item.name || 'Unknown')}</span>
                <span class="receipt-item-detail">${paidQty} x RM ${price.toFixed(2)}</span>
                <span class="receipt-item-detail" style="color:${itemColor};">RM ${itemTotal.toFixed(2)}</span>
              </div>
            `;
          }
        }
      }
      itemsHtml += '</div>';

      let discountsHtml = '';
      if (!rec._isStoreScopedView) {
        const discount = parseFloat(rec.discount) || 0;
        const buy2Free1 = parseFloat(rec.buy2_free1_discount) || 0;
        const buy3Free1 = parseFloat(rec.buy3_free1_discount) || 0;
        const customDisc = parseFloat(rec.custom_discount) || 0;
        const staffDisc = parseFloat(rec.staff_discount) || 0;

        if (discount > 0) discountsHtml += `<div class="receipt-discount-row"><span>🎲 Lucky Draw Discount</span><span>-RM ${discount.toFixed(2)}</span></div>`;
        if (buy2Free1 > 0) discountsHtml += `<div class="receipt-discount-row"><span>🚗 Car Aromatic Promo</span><span>-RM ${buy2Free1.toFixed(2)}</span></div>`;
        if (buy3Free1 > 0) discountsHtml += `<div class="receipt-discount-row"><span>🌸 15ml Perfume EDP Promo</span><span>-RM ${buy3Free1.toFixed(2)}</span></div>`;
        if (customDisc > 0) discountsHtml += `<div class="receipt-discount-row"><span>💰 Custom Discount</span><span>-RM ${customDisc.toFixed(2)}</span></div>`;
        if (staffDisc > 0) discountsHtml += `<div class="receipt-discount-row"><span>👥 Staff 10% Discount</span><span>-RM ${staffDisc.toFixed(2)}</span></div>`;
      }

      // ✅ FIX: Use a different variable name - 'receiptTotal' instead of 'total'
      const receiptTotal = parseFloat(rec.total) || 0;
      const totalColor = isRefund ? '#dc2626' : '#2c7a4b';
      const totalPrefix = isRefund ? 'REFUND: ' : '';

      const hideRefundForAdminBill = (!currentEmployee || !currentEmployee.isAdmin) && isReceiptByAdmin(rec);
      const canRefundThis = hasPermission('refund') && !isRefund && !rec.refunded && !hideRefundForAdminBill;

      const actionsHtml = `
        <div class="receipt-actions">
          <button class="reprint-btn" data-txid="${rec.transaction_id}">🖨️ Reprint</button>
          ${canRefundThis ? `<button class="refund-btn" data-txid="${rec.transaction_id}" data-store="${rec.store}">💰 Refund</button>` : ''}
        </div>
      `;

      html += `
        <div class="receipt-item ${refundClass}" data-txid="${rec.transaction_id}" style="${isRefund ? 'background: #fee2e2; border-left: 5px solid #dc2626;' : ''}">
          <div class="receipt-header" style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; ${isRefund ? 'border-bottom-color: #fecaca;' : ''}">
            <div style="display: flex; gap: 12px; align-items: baseline; flex-wrap: wrap;">
              ${receiptIdHtml}
              <strong style="${isRefund ? 'color: #dc2626;' : ''}">Payment: ${rec.payment_method || 'N/A'}</strong>
              <span class="receipt-total" style="color: ${totalColor};">${totalPrefix}RM ${Math.abs(receiptTotal).toFixed(2)}</span>
            </div>
            <div>
              <span class="receipt-date">${date}</span>
            </div>
          </div>
          <div class="receipt-details" style="${isRefund ? 'color: #991b1b;' : ''}">
            <div>Store: ${rec.store || 'N/A'}</div>
            <div>Cashier ID: ${escapeHtml(employeeName)}</div>
            <div>Sales Person: ${rec.sales_person_name || 'N/A'}</div>
            ${isRefund ? `<div style="color: #dc2626; font-weight: 600; margin-top: 4px;">🔄 This is a refund transaction</div>` : ''}
          </div>
          ${itemsHtml}
          ${discountsHtml ? `<div class="receipt-items-list" style="margin-top:4px;">${discountsHtml}</div>` : ''}
          <div class="receipt-item-row total-row" style="margin-top:8px; padding-top:6px; border-top:1px dashed ${isRefund ? '#fecaca' : '#cbd5e1'};">
            <strong style="${isRefund ? 'color: #dc2626;' : ''}">${isRefund ? 'REFUND TOTAL' : 'TOTAL'}</strong>
            <strong style="color: ${totalColor};">RM ${Math.abs(receiptTotal).toFixed(2)}</strong>
          </div>
          ${actionsHtml}
        </div>
      `;
    }
  }

  container.innerHTML = html;

  // Re-attach event listeners
  document.querySelectorAll('.reprint-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const txId = btn.dataset.txid;
      const scopeStore = isNonAdminUser && nonAdminStore ? nonAdminStore : null;
      let receipt = displayReceipts.find(r => r.transaction_id === txId)
        || (cachedReceipts ? cachedReceipts.find(r => r.transaction_id === txId) : null);
      if (!receipt) {
        const receiptElement = btn.closest('.receipt-item');
        if (receiptElement) {
          const txIdSpan = receiptElement.querySelector('.receipt-id');
          if (txIdSpan) {
            fetchReceiptById(txId).then(r => {
              if (!r) return;
              const finalReceipt = scopeStore ? getReceiptForStore(r, scopeStore) : r;
              if (finalReceipt) reprintReceipt(finalReceipt);
            });
            return;
          }
        }
        showAlertModal('Error', 'Receipt data not found. Please refresh.');
        return;
      }
      const finalReceipt = scopeStore && !receipt._isStoreScopedView ? (getReceiptForStore(receipt, scopeStore) || receipt) : receipt;
      reprintReceipt(finalReceipt);
      e.stopPropagation();
    });
  });

  document.querySelectorAll('.lucky-reprint-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const txId = btn.dataset.txid;
      e.stopPropagation();
      await reprintLuckyDraw(txId);
    });
  });

  document.querySelectorAll('.refund-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const transactionId = btn.dataset.txid;
      const store = btn.dataset.store;
      e.stopPropagation();
      const confirm = await showConfirmModal('Refund Transaction', `Are you sure you want to refund transaction ${transactionId}? This will reverse the sale and restore stock.`);
      if (confirm) {
        await processRefund(transactionId, store);
      }
    });
  });
}

async function processRefund(transactionId, store) {
  if (!hasPermission('refund')) {
    await showAlertModal('Access Denied', 'You do not have permission to process refunds.');
    return;
  }
  showLoading('Processing refund...');
  try {
    const { data: transaction, error: fetchError } = await supabase
      .from('transactions')
      .select('*')
      .eq('transaction_id', transactionId)
      .single();
    
    if (fetchError || !transaction) {
      await showAlertModal('Error', 'Transaction not found.');
      hideLoading();
      return;
    }

    if (transaction.refunded === true) {
      await showAlertModal('Error', 'This transaction has already been refunded.');
      hideLoading();
      return;
    }

    if (!currentEmployee || !currentEmployee.isAdmin) {
      if (!cachedEmployees || cachedEmployees.length === 0) {
        await loadAndCacheEmployees();
      }
      if (isReceiptByAdmin(transaction)) {
        hideLoading();
        await showAlertModal('Restricted', 'Refund is not available for bills handled by an admin.');
        return;
      }
    }

    const refundId = `REF-${transactionId}-${Date.now()}`;
    const refundItems = transaction.items.map(item => ({
      ...item,
      quantity: -Math.abs(item.quantity || 0),
      total: -Math.abs(item.total || 0)
    }));
    const refundTotal = -Math.abs(transaction.total || 0);

    const refundData = {
      transaction_id: refundId,
      store: store,
      employee_id: currentEmployee.id,
      employee_name: currentEmployee.name,
      total: refundTotal,
      payment_method: transaction.payment_method || 'Cash',
      items: refundItems,
      timestamp: new Date().toISOString(),
      refund_of: transactionId,
      discount: -(transaction.discount || 0),
      buy2_free1_discount: -(transaction.buy2_free1_discount || 0),
      buy3_free1_discount: -(transaction.buy3_free1_discount || 0),
      custom_discount: -(transaction.custom_discount || 0),
      staff_discount: -(transaction.staff_discount || 0),
      settled: false,
      refunded: false,
      customer_id: transaction.customer_id || null,
      customer_phone: transaction.customer_phone || null
    };

    // Save refund to transactions
    const { error } = await supabase
      .from('transactions')
      .insert([refundData]);
    
    if (error) {
      console.error('Insert refund error:', error);
      await showAlertModal('Error', 'Failed to create refund: ' + error.message);
      hideLoading();
      return;
    }

    // Mark original as refunded
    await supabase
      .from('transactions')
      .update({ refunded: true })
      .eq('transaction_id', transactionId);

    // ✅ ============================================================
    // ✅ VOID/DELETE LUCKY DRAW PRIZE
    // ✅ ============================================================
    
    console.log('🎲 Checking for lucky draw prize to void...');
    
    try {
      // Check if there's a lucky draw entry for this transaction
      const { data: luckyDrawData, error: luckyDrawError } = await supabase
        .from('lucky_draw_prizes')
        .select('*')
        .eq('receipt', transactionId)
        .maybeSingle();
      
      if (luckyDrawError) {
        console.error('❌ Error checking lucky draw:', luckyDrawError);
      } else if (luckyDrawData) {
        console.log('🎲 Lucky draw entry found for transaction:', transactionId);
        console.log('🎲 Prize:', luckyDrawData.prize_label);
        console.log('🎲 Status:', luckyDrawData.claimed ? 'Claimed' : 'Not Claimed');
        
        // ✅ Option 1: Delete the lucky draw entry permanently
        const { error: deleteError } = await supabase
          .from('lucky_draw_prizes')
          .delete()
          .eq('receipt', transactionId);
        
        if (deleteError) {
          console.error('❌ Error deleting lucky draw:', deleteError);
          
          // ✅ Option 2: If delete fails, try marking as voided (if column exists)
          // If you have a 'voided' or 'refunded' column in lucky_draw_prizes:
          /*
          const { error: updateError } = await supabase
            .from('lucky_draw_prizes')
            .update({ 
              voided: true, 
              voided_at: new Date().toISOString(),
              voided_by: currentEmployee.name,
              voided_reason: 'Transaction refunded'
            })
            .eq('receipt', transactionId);
          
          if (updateError) {
            console.error('❌ Error voiding lucky draw:', updateError);
          } else {
            console.log('✅ Lucky draw prize voided successfully');
          }
          */
        } else {
          console.log('✅ Lucky draw prize deleted successfully for transaction:', transactionId);
          
          // Send notification
          if (telegramAccounts) {
            const message = `🎲 LUCKY DRAW VOIDED\n` +
                           `Transaction: ${transactionId}\n` +
                           `Prize: ${luckyDrawData.prize_label || 'Unknown'}\n` +
                           `Reason: Refunded\n` +
                           `By: ${currentEmployee?.name || 'Unknown'}\n` +
                           `Time: ${new Date().toLocaleString()}`;
            sendTelegramMessage(message);
          }
        }
      } else {
        console.log('ℹ️ No lucky draw entry found for transaction:', transactionId);
      }
    } catch (err) {
      console.error('❌ Lucky draw void error:', err);
      await showAlertModal('⚠️ Lucky Draw Void Warning',
        `Refund processed but lucky draw could not be voided.\n\n` +
        `Error: ${err.message}\n` +
        `Please manually void the lucky draw entry for receipt: ${transactionId}`
      );
    }

    // ✅ ============================================================
    // ✅ DEDUCT CUSTOMER POINTS DURING REFUND
    // ✅ ============================================================
    
    const customerPhone = transaction.customer_phone;
    const customerId = transaction.customer_id;
    
    console.log('🔍 Checking for customer points deduction:', { customerPhone, customerId });
    
    if (customerPhone || customerId) {
      try {
        let query = supabase.from('customers').select('id, points, name, phone');
        
        if (customerPhone) {
          query = query.eq('phone', customerPhone);
        } else if (customerId) {
          query = query.eq('id', customerId);
        }
        
        const { data: customerData, error: customerError } = await query.maybeSingle();
        
        if (customerError) {
          console.error('❌ Error finding customer:', customerError);
        } else if (customerData) {
          const originalAmount = Math.abs(transaction.total);
          const pointsToDeduct = Math.floor(originalAmount);
          const currentPoints = customerData.points || 0;
          const newPoints = Math.max(0, currentPoints - pointsToDeduct);
          
          console.log('========================================');
          console.log('⭐ CUSTOMER POINTS DEDUCTION START');
          console.log('👤 Customer:', customerData.name);
          console.log('📱 Phone:', customerData.phone);
          console.log('💰 Refund Amount:', originalAmount.toFixed(2));
          console.log('⭐ Points to Deduct:', pointsToDeduct);
          console.log('📊 Current points:', currentPoints);
          console.log('📊 New points:', newPoints);
          
          const { error: updateError } = await supabase
            .from('customers')
            .update({ points: newPoints })
            .eq('id', customerData.id);
          
          if (updateError) {
            console.error('❌ Error deducting points:', updateError);
            await showAlertModal('⚠️ Points Deduction Failed',
              `Refund processed but points could not be deducted.\n\n` +
              `Error: ${updateError.message}\n` +
              `Please manually adjust customer points.`
            );
          } else {
            console.log('✅ Points deducted successfully!');
            console.log(`⭐ New total points: ${newPoints}`);
            console.log('========================================');
            
            if (selectedCustomer && selectedCustomer.id === customerData.id) {
              selectedCustomer.points = newPoints;
              try {
                sessionStorage.setItem('selectedCustomer', JSON.stringify(selectedCustomer));
              } catch(e) {}
              updateCustomerDisplay();
            }
          }
        } else {
          console.log('ℹ️ No customer found for this transaction, skipping points deduction');
        }
      } catch (err) {
        console.error('❌ Points deduction error:', err);
        await showAlertModal('⚠️ Points Deduction Warning',
          `Refund processed but points deduction failed.\n\n` +
          `Error: ${err.message}\n` +
          `Please manually adjust customer points if needed.`
        );
      }
    } else {
      console.log('ℹ️ No customer associated with this transaction, skipping points deduction');
    }

    // ✅ IRS Reporting for refunds (Card and Alipay) — only if original sale is in IRS (Admin On-Behalf)
    if (isIrsPaymentMethod(transaction.payment_method)) {
      let shouldReportRefundToIrs = false;
      try {
        const { data: existingIrsRows, error: irsLookupErr } = await supabase
          .from('irs_reporting')
          .select('transaction_id')
          .eq('transaction_id', transactionId)
          .limit(1);
        if (!irsLookupErr && Array.isArray(existingIrsRows) && existingIrsRows.length > 0) {
          shouldReportRefundToIrs = true;
        } else if (irsLookupErr) {
          console.warn('⚠️ IRS lookup failed on refund, falling back to actor check:', irsLookupErr);
          shouldReportRefundToIrs = isAdminOnBehalfForIRS(transaction);
        }
      } catch (lookupErr) {
        console.warn('⚠️ IRS lookup exception on refund, falling back to actor check:', lookupErr);
        shouldReportRefundToIrs = isAdminOnBehalfForIRS(transaction);
      }

      if (shouldReportRefundToIrs) {
        console.log(`📋 Saving refund to IRS report for ${transaction.payment_method}`);
        
        let retryCount = 0;
        const maxRetries = 3;
        let saved = false;
        
        while (!saved && retryCount < maxRetries) {
          try {
            const invoiceNo = await getNextIRSInvoiceNumber();
            const refundInvoiceNo = `REF-${invoiceNo}`;
            
            const { error: irsError } = await supabase
              .from('irs_reporting')
              .insert([{
                invoice_no: refundInvoiceNo,
                transaction_id: refundId,
                timestamp: new Date().toISOString(),
                items: JSON.stringify(refundItems),
                total: refundTotal,
                store: store,
                employee_id: currentEmployee.id,
                employee_name: currentEmployee.name
              }]);
            
            if (irsError) {
              if (irsError.code === '23505') {
                console.warn(`⚠️ Duplicate refund invoice number, retrying... (${retryCount + 1}/${maxRetries})`);
                retryCount++;
                await new Promise(resolve => setTimeout(resolve, 200));
                continue;
              }
              console.error('❌ IRS refund report error:', irsError);
              break;
            } else {
              console.log(`✅ IRS refund report saved: ${refundInvoiceNo}`);
              saved = true;
              break;
            }
          } catch (irsErr) {
            console.error('❌ IRS refund reporting failed:', irsErr);
            retryCount++;
            await new Promise(resolve => setTimeout(resolve, 200));
          }
        }
      } else {
        console.log(`ℹ️ Skipping IRS refund report for non-IRS transaction: ${transactionId}`);
      }
    }

    // ✅ RESTORE STOCK - USING NORMALIZED store_inventory TABLE
    console.log(`🔄 Restoring stock for refund @ ${store}...`);
    
    const updatedProducts = [];
    
    for (const item of transaction.items) {
      if (item.quantity > 0) {
        const localProduct = products.find(p => p.id == item.id);
        let itemStore = item.store_id || store;
        if (localProduct && localProduct.assigned_store && localProduct.assigned_store !== itemStore && !isProductAvailableAtStore(localProduct, itemStore)) {
          itemStore = localProduct.assigned_store;
        }
        const { data: invRow, error: invError } = await supabase
          .from('store_inventory')
          .select('stock,is_available')
          .eq('store_id', itemStore)
          .eq('product_id', String(item.id))
          .maybeSingle();
        
        if (!invError) {
          const isHomeStore = !localProduct || !localProduct.assigned_store || localProduct.assigned_store === itemStore;
          const isEnabledAtStore = invRow ? (invRow.is_available === true) : isHomeStore;
          const currentStock = invRow ? (parseInt(invRow.stock, 10) || 0) : 0;
          const newStock = currentStock + item.quantity;
          
          const { error: updateError } = await upsertStoreInventoryRows([
            { store_id: itemStore, product_id: String(item.id), stock: newStock, is_available: isEnabledAtStore }
          ]);
          
          if (updateError) {
            console.error(`❌ Error restoring stock for ${item.name}:`, updateError);
          } else {
            console.log(`✅ Stock restored for ${item.name} @ ${itemStore}: ${currentStock} → ${newStock}`);
            updatedProducts.push({ id: item.id, name: item.name, newStock: newStock });
          }
          
          if (localProduct) {
            setProductStoreInventoryLocal(localProduct, itemStore, newStock, isEnabledAtStore);
          }
        } else {
          console.warn(`⚠️ Could not read store_inventory for product ${item.id} @ ${itemStore}:`, invError);
        }
      }
    }

    // ✅ Force sync after refund
    if (updatedProducts.length > 0) {
      console.log('🔄 Syncing after refund...');
      try {
        await backgroundSync(true);
        console.log('✅ Background sync completed after refund');
      } catch (syncErr) {
        console.warn('⚠️ Background sync failed after refund:', syncErr);
      }
    }

    await showAlertModal('Refund Successful', 
      `Refund ID: ${refundId}\n` +
      `Stock restored for ${updatedProducts.length} item(s).`
    );

    // Print refund receipt if printer is connected
    if (window.printerAPI?.isConnected) {
      try {
        const refundReceipt = {
          ...refundData,
          employee_name: currentEmployee.name,
          store: store
        };
        await window.printerAPI.printReceipt(refundReceipt);
      } catch (printErr) {
        console.warn('Print refund receipt failed:', printErr);
      }
    }

    // Update local data
    updateReceipts();
    localStorage.removeItem(`products_${store}`);
    await fetchProductsFromSheet();
    invalidateAllReportCaches();

    if (cachedReceipts) {
      const originalReceipt = cachedReceipts.find(r => r.transaction_id === transactionId);
      if (originalReceipt) {
        originalReceipt.refunded = true;
      }
      cachedReceipts.unshift(refundData);
      const receiptsModal = document.getElementById('receiptsModal');
      if (receiptsModal && receiptsModal.style.display === 'flex') {
        renderReceiptsList(cachedReceipts);
      }
    }
    
    const reportModal = document.getElementById('adminReportModal');
    if (reportModal && reportModal.style.display === 'flex') {
      await updateAdminReport(true);
    }
    
    renderProductGrid();
    
  } catch (err) {
    console.error('Refund error:', err);
    await showAlertModal('Refund Failed', err.message || 'Connection error while processing refund.');
  } finally {
    hideLoading();
  }
}
async function viewIRSReports(store = null, fromDate = null, toDate = null) {
  try {
    let query = supabase
      .from('irs_reporting')
      .select('*')
      .order('timestamp', { ascending: false });
    
    if (store && store !== 'all') query = query.eq('store', store);
    if (fromDate) {
      const from = new Date(fromDate + 'T00:00:00+08:00');
      query = query.gte('timestamp', from.toISOString());
    }
    if (toDate) {
      const to = new Date(toDate + 'T23:59:59+08:00');
      query = query.lte('timestamp', to.toISOString());
    }
    
    const { data, error } = await query;
    if (error) throw error;
    
    console.log(`📋 IRS Reports (${data?.length || 0}):`, data);
    return data;
  } catch (err) {
    console.error('viewIRSReports error:', err);
    return [];
  }
}
async function reprintReceipt(receipt) {
  if (!isPrinterConnected) {
    const connectNow = await showConfirmModal(
      '🖨️ Printer Not Connected',
      'Would you like to connect a printer to reprint the receipt?'
    );
    if (!connectNow) {
      await showAlertModal('Cancelled', 'You can reprint later from Receipts.');
      return;
    }
    
    showLoading('Opening Bluetooth selection...');
    try {
      await connectPrinter();
      hideLoading();
    } catch (err) {
      hideLoading();
      await showAlertModal('Connection Failed', 'Could not connect to printer. Please try again.');
      return;
    }
  }

  if (!window.printerAPI || !window.printerAPI.printReceipt) {
    await showAlertModal('Printer Error', 'Printer not connected or print function unavailable.');
    return;
  }
  
  const success = await printReceiptWithAnimation(receipt, 1);
  if (!success) {
    await showAlertModal('Error', 'Failed to reprint. Check printer connection.');
  }
}

async function reprintLuckyDraw(txId) {
  console.log('🔄 Reprint Lucky Draw called for:', txId);
  
  try {
    // ✅ First, check if the lucky draw entry exists
    const { data, error } = await supabase
      .from('lucky_draw_prizes')
      .select('*')
      .eq('receipt', txId)
      .maybeSingle();
    
    if (error) {
      console.error('Error checking lucky draw:', error);
      await showAlertModal('Error', 'Failed to check lucky draw status.');
      return;
    }
    
    // ✅ If entry exists, print the voucher
    if (data) {
      console.log('✅ Lucky draw entry found:', data);
      
      if (data.claimed === true) {
        await showAlertModal('Already Claimed', 'This lucky draw prize has already been claimed and cannot be reprinted.');
        return;
      }
      
      // Check printer connection
      if (!isPrinterConnected) {
        showLoading('Printer not connected. Opening Bluetooth selection...');
        try {
          await connectPrinter();
          hideLoading();
        } catch (err) {
          hideLoading();
          await showAlertModal('Connection Failed', 'Could not connect to printer. Please try again.');
          return;
        }
      }
      
      const prizeLabel = data.prize_label || 'RM 38 FREE GIFT';
      const success = await printPrizeVoucher(prizeLabel, txId);
      
      if (success) {
        await showAlertModal('Success', 'Lucky Draw voucher reprinted successfully!');
      } else {
        await showAlertModal('Print Failed', 'Could not print voucher. Check printer connection.');
      }
      return;
    }
    
    // ✅ No entry found - redirect to Lucky Draw page
    console.log('ℹ️ No lucky draw entry found - redirecting to spin page');
    
    // Store the transaction ID globally
    window._luckyDrawTransactionId = txId;
    
    // Show the print modal with waiting status
    document.getElementById('luckyDrawReceiptNumber').innerText = txId;
    document.getElementById('luckyDrawPrizeLabel').innerText = 'Waiting for spin result...';
    document.getElementById('luckyDrawPrintModal').style.display = 'flex';
    
    // Open the Lucky Draw page in a new tab
    window.open(`https://teohmarcus584.github.io/salesanalysis/?receipt=${txId}`, '_blank');
    
    // Show info message
    await showAlertModal('🎲 Lucky Draw', 
      `The customer needs to spin the wheel on the Lucky Draw page.\n\n` +
      `Once they win, the voucher will be ready to print.\n` +
      `The print modal will update automatically.`
    );
    
    // Start checking for the lucky draw result
    checkForLuckyDrawResult(txId);
    
  } catch (err) {
    console.error('Reprint Lucky Draw error:', err);
    await showAlertModal('Error', 'Failed to process Lucky Draw: ' + err.message);
  }
}

async function fetchReceiptById(txId) {
  try {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('transaction_id', txId)
      .single();
    
    if (error) throw error;
    return data;
  } catch (err) {
    console.error(err);
    return null;
  }
}

function updateReceipts() {
  let store;
  let employeeId = 'all';
  
  // ✅ For admin: Get selected store from dropdown
  if (currentEmployee?.isAdmin) {
    const receiptsStore = document.getElementById('receiptsStoreSelect');
    store = receiptsStore ? receiptsStore.value : 'all';
    
    const receiptsEmpSelect = document.getElementById('receiptsEmployeeSelect');
    employeeId = receiptsEmpSelect ? receiptsEmpSelect.value : 'all';
    
    // ✅ SAVE ADMIN'S SELECTED STORE FOR AUTO-REFRESH
    currentReceiptFilters.store = store;
    currentReceiptFilters.employee = employeeId;
  } else {
    // Non-admin: force to their specific store
    store = currentStore;
    employeeId = 'all';
  }

  const rangeSelect = document.getElementById('receiptsDateRangeSelect');
  const range = rangeSelect ? rangeSelect.value : 'all';
  const search = document.getElementById('receiptsSearch').value;

  let from = null, to = null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (range === 'all') {
    from = '2000-01-01';
    to = '2100-01-01';
  } else if (range === 'today') {
    from = getLocalDateString(today);
    to = from;
  } else if (range === 'week') {
    const start = new Date(today);
    const dayOfWeek = today.getDay();
    const diffToMonday = (dayOfWeek === 0 ? 6 : dayOfWeek - 1);
    start.setDate(today.getDate() - diffToMonday);
    from = getLocalDateString(start);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    to = getLocalDateString(end);
  } else if (range === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    from = getLocalDateString(start);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    to = getLocalDateString(end);
  } else if (range === 'year') {
    const start = new Date(today.getFullYear(), 0, 1);
    from = getLocalDateString(start);
    const end = new Date(today.getFullYear(), 11, 31);
    to = getLocalDateString(end);
  } else if (range === 'custom') {
    from = document.getElementById('receiptsFromDate')?.value;
    to = document.getElementById('receiptsToDate')?.value;
    if (!from || !to) return;
  }

  // ✅ SAVE CURRENT FILTERS FOR AUTO-REFRESH (including admin selection)
  currentReceiptFilters = {
    store: store,
    employee: employeeId,
    from: from,
    to: to,
    search: search,
    range: range
  };
  
  console.log('✅ Receipt filters saved for auto-refresh:', currentReceiptFilters);

  // ✅ Pass the correct store and employee filters
  fetchReceipts(store, employeeId, from, to, search);
}
// ==================== SETTLEMENT ====================

let currentSettlementTotals = null;

async function checkSettlementStatus(store, date) {
  try {
    console.log(`🔍 Checking settlement for store: ${store}, date: ${date}`);
    
    // ✅ FIRST: Check if there are ANY unsettled transactions for this date
    const startDate = new Date(date + 'T00:00:00+08:00');
    const endDate = new Date(date + 'T23:59:59+08:00');
    
    const { data: txData, error: txError } = await supabase
      .from('transactions')
      .select('settled')
      .eq('store', store)
      .gte('timestamp', startDate.toISOString())
      .lte('timestamp', endDate.toISOString())
      .eq('settled', false);
    
    if (txError) {
      console.error('❌ Error checking unsettled transactions:', txError);
      return { exists: false, isCollected: false, settlement: null, hasUnsettled: false };
    }
    
    const hasUnsettled = txData && txData.length > 0;
    console.log(`📊 Has unsettled transactions: ${hasUnsettled} (${txData?.length || 0} found)`);
    
    // ✅ If NO unsettled transactions, treat as fully settled - hide everything
    if (!hasUnsettled) {
      console.log('✅ All transactions for this date are settled - no settlement needed');
      
      // ✅ Check if a settlement record exists (for display purposes)
      const { data: settlementData, error: settlementError } = await supabase
        .from('settlements')
        .select('*')
        .eq('store', store)
        .eq('date', date)
        .maybeSingle();
      
      return {
        exists: true,
        isCollected: true,  // Treat as collected/complete
        hasUnsettled: false,
        settlement: settlementData || { collected: true, collected_by: 'System', collected_at: new Date().toISOString() }
      };
    }
    
    // ✅ If there ARE unsettled transactions, check if settlement record exists
    const { data: settlementData, error: settlementError } = await supabase
      .from('settlements')
      .select('*')
      .eq('store', store)
      .eq('date', date)
      .maybeSingle();
    
    if (settlementError) {
      console.error('❌ Settlement check error:', settlementError);
      return { exists: false, isCollected: false, settlement: null, hasUnsettled: true };
    }
    
    if (!settlementData) {
      console.log('ℹ️ No settlement found for this date but has unsettled transactions');
      return { exists: false, isCollected: false, settlement: null, hasUnsettled: true };
    }
    
    // ✅ Check if collected
    const isCollected = settlementData.collected === true || settlementData.status === 'collected';
    console.log(`📊 Settlement found: collected = ${isCollected}`);
    
    return {
      exists: true,
      isCollected: isCollected,
      hasUnsettled: true,
      settlement: settlementData
    };
    
  } catch (err) {
    console.error('❌ checkSettlementStatus error:', err);
    return { exists: false, isCollected: false, settlement: null, error: err.message, hasUnsettled: false };
  }
}

async function refreshSettlementTotals(store, silent = false) {
  const todayStr = getLocalDateString(new Date());
  console.log(`Refreshing settlement totals for ${store} on ${todayStr}`);
  
  // ✅ Check settlement status (now returns hasUnsettled flag)
  const settlementStatus = await checkSettlementStatus(store, todayStr);
  
  // ✅ If NO unsettled transactions OR already collected - show zero and disable everything
  if (!settlementStatus.hasUnsettled || settlementStatus.isCollected) {
    console.log('ℹ️ No unsettled transactions or already settled - showing zero totals');
    
    if (!silent) {
      // Set all totals to ZERO
      const sysCash = document.getElementById('sysCash');
      if (sysCash) sysCash.innerText = 'RM 0.00';
      const sysCard = document.getElementById('sysCard');
      if (sysCard) sysCard.innerText = 'RM 0.00';
      const sysQR = document.getElementById('sysQR');
      if (sysQR) sysQR.innerText = 'RM 0.00';
      const sysAlipay = document.getElementById('sysAlipay');
      if (sysAlipay) sysAlipay.innerText = 'RM 0.00';
      const sysRefund = document.getElementById('sysRefund');
      if (sysRefund) sysRefund.innerText = 'RM 0.00';
      const sysNetTotal = document.getElementById('sysNetTotal');
      if (sysNetTotal) sysNetTotal.innerText = 'RM 0.00';
      
      // Disable all fields
      const allFields = ['actualCash', 'actualCard', 'actualQR', 'actualAlipay', 'pettyCashFloat'];
      allFields.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.disabled = true;
          el.value = '';
          if (settlementStatus.isCollected) {
            el.placeholder = 'Settlement already collected';
          } else {
            el.placeholder = 'All transactions are settled';
          }
        }
      });
      
      // Hide buttons
      const checkBtn = document.getElementById('checkSettlementBtn');
      if (checkBtn) {
        checkBtn.style.display = 'none';
        checkBtn.disabled = true;
      }
      const recordBtn = document.getElementById('recordSettlementBtn');
      if (recordBtn) recordBtn.style.display = 'none';
      
      // Show message
      const settlementError = document.getElementById('settlementError');
      if (settlementError) {
        let message = '✅ ';
        if (settlementStatus.isCollected) {
          message += 'This store has already been settled for today.';
          if (settlementStatus.settlement) {
            message += `<br><span style="font-size: 0.85rem; color: #64748b;">
              Collected on: ${new Date(settlementStatus.settlement.collected_at).toLocaleString()}<br>
              Collected by: ${settlementStatus.settlement.collected_by || 'Unknown'}
            </span>`;
          }
        } else {
          message += 'All transactions are settled. No settlement needed.';
        }
        settlementError.innerHTML = message;
        settlementError.style.display = 'block';
        settlementError.style.color = '#2c7a4b';
      }
    }
    
    return { settled: true, totals: null };
  }
  
  // ✅ If NOT settled and there ARE unsettled transactions, fetch totals
  console.log('ℹ️ Has unsettled transactions - showing actual totals');
  
  const report = await fetchSalesReport(store, 'all', todayStr, todayStr, false, silent);
  
  console.log('Report from fetchSalesReport:', report);
  
  if (report) {
    const cash = report.cashTotal || 0;
    const card = report.cardTotal || 0;
    const qr = report.otherTotal || 0;
    const alipay = report.alipayTotal || 0;
    const refund = report.refundTotal || 0;
    const netTotal = report.netTotal || (cash + card + qr + alipay + refund);

    currentSettlementTotals = { cash, card, qr, alipay, refund, netTotal };

    if (!silent) {
      console.log(`💰 Updating UI with totals - Cash: ${cash}, Card: ${card}, QR: ${qr}, Alipay: ${alipay}, Net: ${netTotal}`);
      
      // Update system totals display
      const sysCash = document.getElementById('sysCash');
      if (sysCash) sysCash.innerText = `RM ${cash.toFixed(2)}`;
      const sysCard = document.getElementById('sysCard');
      if (sysCard) sysCard.innerText = `RM ${card.toFixed(2)}`;
      const sysQR = document.getElementById('sysQR');
      if (sysQR) sysQR.innerText = `RM ${qr.toFixed(2)}`;
      const sysAlipay = document.getElementById('sysAlipay');
      if (sysAlipay) sysAlipay.innerText = `RM ${alipay.toFixed(2)}`;
      const sysRefund = document.getElementById('sysRefund');
      if (sysRefund) sysRefund.innerText = `RM ${refund.toFixed(2)}`;

      const sysNetTotal = document.getElementById('sysNetTotal');
      if (sysNetTotal) sysNetTotal.innerText = `RM ${netTotal.toFixed(2)}`;

      // Enable settlement fields
      setSettlementFieldsEnabled(true);
      
      const settlementError = document.getElementById('settlementError');
      if (settlementError) settlementError.style.display = 'none';
      
      const checkBtn = document.getElementById('checkSettlementBtn');
      if (checkBtn) {
        checkBtn.style.display = 'block';
        checkBtn.disabled = false;
      }
      const recordBtn = document.getElementById('recordSettlementBtn');
      if (recordBtn) recordBtn.style.display = 'none';
      
      const errorFields = ['actualCash', 'actualCard', 'actualQR', 'actualAlipay'];
      errorFields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.remove('error-field');
      });
      
      // Clear all input fields with clean placeholders
      document.getElementById('actualCash').value = '';
      document.getElementById('actualCard').value = '';
      document.getElementById('actualQR').value = '';
      document.getElementById('actualAlipay').value = '';
      
      document.getElementById('actualCash').placeholder = 'Enter cash amount';
      document.getElementById('actualCard').placeholder = 'Enter card amount';
      document.getElementById('actualQR').placeholder = 'Enter QR amount';
      document.getElementById('actualAlipay').placeholder = 'Enter Alipay amount';
    }
    
    return { settled: false, totals: currentSettlementTotals };
  } else {
    console.error('❌ Report is null, settlement totals not updated');
    if (!silent) {
      await showAlertModal('Error', 'Failed to load settlement data. Please check network and try again.');
    }
    return { settled: false, totals: null };
  }
}

async function getUnsettledTransactionCount(store, date) {
  try {
    console.log(`🔍 Checking unsettled transactions for ${store} on ${date}`);
    
    // ✅ FIX: Use timestamp range instead of date column
    const startDate = new Date(date + 'T00:00:00+08:00');
    const endDate = new Date(date + 'T23:59:59+08:00');
    
    // Get all transactions for this store and date range
    const { data, error } = await supabase
      .from('transactions')
      .select('settled')
      .eq('store', store)
      .gte('timestamp', startDate.toISOString())
      .lte('timestamp', endDate.toISOString());
    
    if (error) {
      console.error('Error checking unsettled transactions:', error);
      return 0;
    }
    
    if (!data || data.length === 0) {
      console.log('No transactions found for this date');
      return 0;
    }
    
    // Count unsettled transactions (settled = false or null)
    const unsettledCount = data.filter(tx => tx.settled !== true).length;
    console.log(`📊 Found ${unsettledCount} unsettled transactions out of ${data.length} total`);
    
    return unsettledCount;
  } catch (err) {
    console.error('getUnsettledTransactionCount error:', err);
    return 0;
  }
}
function setSettlementFieldsEnabled(enabled) {
  const fields = ['settlementStoreSelect', 'pettyCashFloat', 'actualCash', 'actualCard', 'actualQR', 'actualAlipay'];
  const isNonAdmin = !currentEmployee?.isAdmin;
  fields.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      if (id === 'settlementStoreSelect' && isNonAdmin) {
        el.disabled = true;
      } else {
        el.disabled = !enabled;
      }
    }
  });
  const checkBtn = document.getElementById('checkSettlementBtn');
  if (checkBtn) checkBtn.disabled = !enabled;
}
// ==================== EMPLOYEE MANAGEMENT ====================

// Open Employee Management Modal
function openEmployeeManagementModal() {
  if (!currentEmployee || (!currentEmployee.isAdmin && (!currentEmployee.store || !hasPermission('manage_staff')))) {
    showAlertModal('Access Denied', 'You do not have permission to manage staff.');
    return;
  }
  const isAdminUser = !!currentEmployee.isAdmin;
  const titleEl = document.getElementById('employeeManagementTitle');
  const addBtnEl = document.getElementById('openAddEmployeeBtn');
  const headingEl = document.getElementById('employeeListHeading');
  const storeName = currentEmployee.store ? getStoreName(currentEmployee.store) : '';

  if (titleEl) {
    titleEl.textContent = isAdminUser
      ? '👥 Employee & Role Management'
      : `👥 Staff & Permissions · ${storeName}`;
  }
  if (addBtnEl) {
    addBtnEl.innerHTML = isAdminUser
      ? '<span style="font-size: 1.5rem;">➕</span> Add New Employee / Admin'
      : `<span style="font-size: 1.5rem;">➕</span> Add Staff (${escapeHtml(storeName)})`;
  }
  if (headingEl) {
    headingEl.textContent = isAdminUser
      ? '📋 Current Employees & Admins'
      : `📋 Staff Locked to ${storeName}`;
  }

  document.getElementById('employeeManagementModal').style.display = 'flex';
  renderEmployeeList();
}

// Close Employee Management Modal
function closeEmployeeManagementModal() {
  document.getElementById('employeeManagementModal').style.display = 'none';
}

// Render Employee List
async function renderEmployeeList() {
  const container = document.getElementById('employeeListContainer');
  if (!container) return;
  
  container.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8;">🔄 Loading employees...</div>';
  
  try {
    const employees = await loadAndCacheEmployees(true);
    
    if (!employees || employees.length === 0) {
      container.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8;">No employees found.</div>';
      return;
    }
    
    const isAdminViewer = !!currentEmployee?.isAdmin;
    const viewerStore = String(currentEmployee?.store || '').trim();
    const visibleEmployees = isAdminViewer
      ? employees
      : employees.filter(emp => resolveEmployeeRole(emp) === 'staff' && String(emp.store || '').trim() === viewerStore);

    if (!visibleEmployees || visibleEmployees.length === 0) {
      container.innerHTML = `<div style="text-align:center; padding:20px; color:#94a3b8;">${isAdminViewer ? 'No employees found.' : 'No staff assigned to your store yet.'}</div>`;
      return;
    }
    
    // Sort by name
    const sorted = [...visibleEmployees].sort((a, b) => a.name.localeCompare(b.name));
    
    let html = '';
    for (const emp of sorted) {
      const empRole = resolveEmployeeRole(emp);
      const isSuperAdminEmp = empRole === 'super_admin';
      const isStoreAdminEmp = empRole === 'store_admin';
      const storeName = emp.store ? getStoreName(emp.store) : 'All Stores';
      const storeEmoji = emp.store ? getStoreEmoji(emp.store) : '🌍';
      const isCurrent = currentEmployee && currentEmployee.id === emp.id;

      const roleBadge = isSuperAdminEmp
        ? '<span style="background: #7c3aed; color: white; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 700;">👑 SUPER ADMIN</span>'
        : isStoreAdminEmp
          ? '<span style="background: #0284c7; color: white; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 700;">🛡️ STORE ADMIN</span>'
          : '<span style="background: #e2e8f0; color: #334155; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 600;">👤 STAFF</span>';

      let accessBadge = '';
      if (isSuperAdminEmp) {
        accessBadge = `
          <div style="font-size: 0.78rem; color: #6d28d9; margin-top: 6px;">
            <span style="background: #ede9fe; color: #6d28d9; padding: 2px 10px; border-radius: 12px; font-weight: 600;">
              🌍 Full Control · All Stores &amp; Features
            </span>
          </div>
        `;
      } else {
        const empPerms = normalizeEmployeePermissions(emp.permissions, empRole);
        const visibleDefs = PERMISSION_DEFS;
        const enabledDefs = visibleDefs.filter(d => empPerms[d.key]);
        const restrictedDefs = visibleDefs.filter(d => !empPerms[d.key]);
        const chips = enabledDefs.map(d =>
          `<span style="background:#dcfce7; color:#166534; padding:2px 8px; border-radius:10px; font-size:0.68rem; font-weight:600;">${escapeHtml(d.label.replace(/^[^\s]+\s/, ''))}</span>`
        ).join('');
        const restrictedNote = restrictedDefs.length > 0
          ? `<span style="font-size:0.72rem; color:#b91c1c; font-weight:600;"> · ${restrictedDefs.length} restricted</span>`
          : `<span style="font-size:0.72rem; color:#047857; font-weight:600;"> · All store features</span>`;
        const masterNote = isMasterStoreMember(emp)
          ? `<div style="margin-top:4px;"><span style="background:#f5f3ff; color:#6d28d9; border:1px solid #d8b4fe; padding:2px 8px; border-radius:10px; font-size:0.68rem; font-weight:700;">👑 Master Store · All Products &amp; IRS Reporting</span></div>`
          : '';
        accessBadge = `
          <div style="margin-top: 6px;">
            ${masterNote}
            <div style="font-size: 0.75rem; color: #475569; margin-bottom: 4px; margin-top: ${masterNote ? '4px' : '0'};">
              <strong>Access (${enabledDefs.length}/${visibleDefs.length})</strong>${restrictedNote}
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:4px;">${chips || '<span style="font-size:0.72rem; color:#94a3b8;">POS checkout only</span>'}</div>
          </div>
        `;
      }
      
      html += `
        <div style="background: white; border-radius: 12px; padding: 16px; margin-bottom: 12px; border: 1px solid ${isCurrent ? '#3b82f6' : '#e2e8f0'}; ${isCurrent ? 'border-left: 4px solid #3b82f6;' : ''}">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 8px;">
            <div style="flex: 1; min-width: 150px;">
              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                <strong style="font-size: 1.1rem;">${escapeHtml(emp.name)}</strong>
                ${roleBadge}
                ${isCurrent ? '<span style="background: #3b82f6; color: white; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 600;">CURRENT</span>' : ''}
              </div>
              <div style="font-size: 0.85rem; color: #64748b; margin-top: 4px;">
                🆔 ID: ${emp.id} | 🔑 PIN: ${emp.pin}
              </div>
              <div style="font-size: 0.85rem; color: #64748b; margin-top: 2px;">
                ${storeEmoji} ${escapeHtml(storeName)}
              </div>
              ${accessBadge}
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              ${(isAdminViewer && !isCurrent) ? `<button class="switch-employee-btn" data-id="${emp.id}" style="background: #3b82f6; color: white; border: none; border-radius: 20px; padding: 6px 14px; font-size: 0.8rem; cursor: pointer; transition: all 0.2s;">🔄 Switch</button>` : ''}
              <button class="edit-employee-btn" data-id="${emp.id}" style="background: #f1f5f9; border: none; border-radius: 20px; padding: 6px 14px; font-size: 0.8rem; cursor: pointer; transition: all 0.2s;">✏️ Edit</button>
              ${!isCurrent && !isSuperAdminEmp ? `<button class="delete-employee-btn" data-id="${emp.id}" style="background: #fee2e2; color: #dc2626; border: none; border-radius: 20px; padding: 6px 14px; font-size: 0.8rem; cursor: pointer; transition: all 0.2s;">🗑️ Delete</button>` : ''}
            </div>
          </div>
        </div>
      `;
    }
    
    container.innerHTML = html;
    
    // Event listeners for buttons
    document.querySelectorAll('.switch-employee-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!currentEmployee?.isAdmin) return;
        const empId = parseInt(btn.dataset.id);
        const employee = cachedEmployees.find(e => e.id === empId);
        if (employee) {
          await switchToEmployee(employee);
          renderEmployeeList();
          closeEmployeeManagementModal();
        }
      });
    });
    
    document.querySelectorAll('.edit-employee-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const empId = parseInt(btn.dataset.id);
        const employee = cachedEmployees.find(e => e.id === empId);
        if (employee) {
          if (!currentEmployee?.isAdmin && (resolveEmployeeRole(employee) !== 'staff' || String(employee.store || '').trim() !== viewerStore)) {
            showAlertModal('Access Denied', 'You can only edit staff assigned to your store.');
            return;
          }
          openEmployeeFormModal(employee);
        }
      });
    });
    
    document.querySelectorAll('.delete-employee-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const empId = parseInt(btn.dataset.id);
        const employee = cachedEmployees.find(e => e.id === empId);
        if (employee) {
          if (!currentEmployee?.isAdmin && (resolveEmployeeRole(employee) !== 'staff' || String(employee.store || '').trim() !== viewerStore)) {
            showAlertModal('Access Denied', 'You can only delete staff assigned to your store.');
            return;
          }
          const confirmed = await showConfirmModal('Delete Staff', `Are you sure you want to delete "${employee.name}"? This action cannot be undone.`);
          if (confirmed) {
            await deleteEmployee(empId);
          }
        }
      });
    });
    
  } catch (err) {
    console.error('Error rendering employees:', err);
    container.innerHTML = '<div style="text-align:center; padding:20px; color:#ef4444;">❌ Failed to load employees.</div>';
  }
}

async function populateCategoryCheckboxes(selectedCategories = []) {
  const container = document.getElementById('categoryCheckboxes');
  if (!container) return;
  
  // Get all unique categories from products
  let allCategories = [...new Set(products.map(p => p.category))].sort();
  
  // ✅ FALLBACK: If products is empty, fetch categories directly from Supabase
  if (allCategories.length === 0) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('category');
      
      if (!error && data) {
        allCategories = [...new Set(data.map(p => p.category).filter(Boolean))].sort();
      }
    } catch (err) {
      console.warn('Could not fetch categories from Supabase:', err);
    }
  }
  
  if (allCategories.length === 0) {
    container.innerHTML = '<div style="color:#94a3b8; font-size:0.85rem;">No categories available</div>';
    return;
  }
  
  const hasRestrictions = selectedCategories && selectedCategories.length > 0;
  
  let html = '';
  allCategories.forEach(cat => {
    // If no restrictions set, show all as checked (meaning "all allowed")
    const isChecked = !hasRestrictions || selectedCategories.includes(cat);
    
    html += `
      <label style="
        display: flex; 
        align-items: center; 
        gap: 6px; 
        padding: 6px 12px; 
        background: ${isChecked ? '#f0fdf4' : '#fef2f2'}; 
        border-radius: 20px; 
        border: 1px solid ${isChecked ? '#10b981' : '#fecaca'};
        cursor: pointer;
        font-size: 0.85rem;
        transition: all 0.2s;
      ">
        <input type="checkbox" 
               class="category-access-checkbox" 
               value="${escapeHtml(cat)}" 
               ${isChecked ? 'checked' : ''}
               style="width: 16px; height: 16px; cursor: pointer; accent-color: #10b981;">
        <span>${escapeHtml(cat)}</span>
      </label>
    `;
  });
  
  container.innerHTML = html;
  
  // Attach change listeners to update visual state
  container.querySelectorAll('.category-access-checkbox').forEach(cb => {
    cb.addEventListener('change', function() {
      const label = this.closest('label');
      if (this.checked) {
        label.style.background = '#f0fdf4';
        label.style.borderColor = '#10b981';
      } else {
        label.style.background = '#fef2f2';
        label.style.borderColor = '#fecaca';
      }
    });
  });
}


// Close Employee Form Modal
function closeEmployeeFormModal() {
  document.getElementById('employeeFormModal').style.display = 'none';
}

// Populate Store Dropdown in Employee Form
function populateEmployeeStoreSelect() {
  const select = document.getElementById('employeeStoreSelect');
  if (!select) return;

  const isAdminUser = !!currentEmployee?.isAdmin;
  if (!isAdminUser) {
    const lockedStore = String(currentEmployee?.store || '').trim();
    select.innerHTML = '';
    const opt = document.createElement('option');
    opt.value = lockedStore;
    opt.textContent = lockedStore ? `🔒 ${getStoreName(lockedStore)}` : 'No Store Assigned';
    select.appendChild(opt);
    select.value = lockedStore;
    select.disabled = true;
    return;
  }

  select.disabled = false;
  const currentValue = select.value;
  select.innerHTML = '<option value="">-- Select Store --</option>';
  
  const activeStores = sortStoresWithMasterFirst(stores.filter(s => s.is_active !== false));
  activeStores.forEach(store => {
    const option = document.createElement('option');
    option.value = store.store_id;
    option.textContent = store.name;
    select.appendChild(option);
  });
  
  // Restore previous selection if still valid
  if (currentValue && Array.from(select.options).some(opt => opt.value === currentValue)) {
    select.value = currentValue;
  }
}

// Open Employee Form Modal (Add or Edit)
function openEmployeeFormModal(employee = null) {
  const modal = document.getElementById('employeeFormModal');
  const title = document.getElementById('employeeFormTitle');
  const nameInput = document.getElementById('employeeNameInput');
  const pinInput = document.getElementById('employeePinInput');
  const storeSelect = document.getElementById('employeeStoreSelect');
  const storeHint = document.getElementById('employeeStoreHint');
  const roleGroup = document.getElementById('employeeRoleGroup');
  const roleSelect = document.getElementById('employeeRoleSelect');
  const adminCheck = document.getElementById('employeeAdminCheck');
  const saveBtn = document.getElementById('saveEmployeeBtn');
  const errorDiv = document.getElementById('employeeFormError');
  const categoryGroup = document.getElementById('categoryAccessGroup');
  
  if (!modal || !currentEmployee) return;

  const isSuperAdminViewer = !!currentEmployee.isAdmin;
  const lockedStore = String(currentEmployee.store || '').trim();
  if (!isSuperAdminViewer && (!lockedStore || !hasPermission('manage_staff'))) {
    showAlertModal('Access Denied', 'You do not have permission to manage staff.');
    return;
  }
  if (!isSuperAdminViewer && employee && (resolveEmployeeRole(employee) !== 'staff' || String(employee.store || '').trim() !== lockedStore)) {
    showAlertModal('Access Denied', 'You can only edit staff assigned to your store.');
    return;
  }
  
  errorDiv.style.display = 'none';
  errorDiv.innerText = '';
  
  if (typeof pinVisible !== 'undefined' && pinVisible) {
    togglePinVisibility();
  }
  if (typeof pinHideTimeout !== 'undefined' && pinHideTimeout) {
    clearTimeout(pinHideTimeout);
  }
  
  populateEmployeeStoreSelect();

  const applyRoleFormState = (selectedRole, existingPerms = null) => {
    const storeGroup = document.getElementById('employeeStoreGroup');
    if (adminCheck) adminCheck.checked = (selectedRole === 'super_admin');
    if (storeGroup) {
      storeGroup.style.display = (isSuperAdminViewer && selectedRole === 'super_admin') ? 'none' : 'block';
    }
    if (storeSelect) {
      if (!isSuperAdminViewer) {
        storeSelect.value = lockedStore;
        storeSelect.disabled = true;
      } else if (selectedRole === 'super_admin') {
        storeSelect.value = '';
        storeSelect.disabled = true;
      } else {
        storeSelect.disabled = false;
      }
    }
    if (storeHint) {
      if (!isSuperAdminViewer) {
        storeHint.textContent = `Locked to your store (${getStoreName(lockedStore)})`;
      } else if (selectedRole === 'super_admin') {
        storeHint.textContent = 'Super Admin has access to all stores';
      } else if (selectedRole === 'store_admin') {
        storeHint.textContent = 'Required — Store Admin is locked to this store only';
      } else {
        storeHint.textContent = 'Required — Staff member is locked to this store';
      }
    }
    renderPermissionCheckboxes(selectedRole, existingPerms, isSuperAdminViewer);
    if (categoryGroup) {
      categoryGroup.style.display = (isSuperAdminViewer && selectedRole === 'staff') ? 'block' : 'none';
    }
  };

  if (roleGroup) {
    roleGroup.style.display = isSuperAdminViewer ? 'block' : 'none';
  }
  if (roleSelect) {
    roleSelect.disabled = !isSuperAdminViewer;
  }
  
  if (employee) {
    const empRole = isSuperAdminViewer ? resolveEmployeeRole(employee) : 'staff';
    title.innerText = isSuperAdminViewer ? '✏️ Edit Employee / Role' : '✏️ Edit Staff Permissions';
    saveBtn.innerText = isSuperAdminViewer ? '💾 Update Employee' : '💾 Update Staff';
    nameInput.value = employee.name || '';
    pinInput.value = employee.pin || '';
    storeSelect.value = isSuperAdminViewer ? (employee.store || '') : lockedStore;
    if (roleSelect) roleSelect.value = empRole;
    if (isSuperAdminViewer) populateCategoryCheckboxes(employee.allowed_categories || []);
    applyRoleFormState(empRole, employee.permissions);
    saveBtn.dataset.employeeId = employee.id;
  } else {
    title.innerText = isSuperAdminViewer ? '➕ Add Employee / Store Admin' : '➕ Add Staff Member';
    saveBtn.innerText = isSuperAdminViewer ? '💾 Save Employee' : '💾 Save Staff';
    nameInput.value = '';
    pinInput.value = '';
    storeSelect.value = isSuperAdminViewer ? '' : lockedStore;
    if (roleSelect) roleSelect.value = 'staff';
    if (isSuperAdminViewer) populateCategoryCheckboxes([]);
    applyRoleFormState('staff', STAFF_DEFAULT_PERMISSIONS);
    delete saveBtn.dataset.employeeId;
  }

  if (roleSelect) {
    roleSelect.onchange = function() {
      const nextRole = isSuperAdminViewer ? this.value : 'staff';
      applyRoleFormState(nextRole, getDefaultPermissionsForRole(nextRole));
    };
  }

  const selectAllPermsBtn = document.getElementById('selectAllPermsBtn');
  const clearAllPermsBtn = document.getElementById('clearAllPermsBtn');
  const resetDefaultPermsBtn = document.getElementById('resetDefaultPermsBtn');
  if (selectAllPermsBtn) {
    selectAllPermsBtn.onclick = () => {
      document.querySelectorAll('#employeePermissionCheckboxes .emp-perm-checkbox').forEach(cb => {
        cb.checked = true;
      });
    };
  }
  if (clearAllPermsBtn) {
    clearAllPermsBtn.onclick = () => {
      document.querySelectorAll('#employeePermissionCheckboxes .emp-perm-checkbox').forEach(cb => { cb.checked = false; });
    };
  }
  if (resetDefaultPermsBtn) {
    resetDefaultPermsBtn.onclick = () => {
      const r = isSuperAdminViewer && roleSelect ? roleSelect.value : 'staff';
      renderPermissionCheckboxes(r, getDefaultPermissionsForRole(r), isSuperAdminViewer);
    };
  }
  
  modal.style.display = 'flex';
  setTimeout(() => nameInput.focus(), 300);
}

// Save Employee (Add or Update)
async function saveEmployee() {
  const nameInput = document.getElementById('employeeNameInput');
  const pinInput = document.getElementById('employeePinInput');
  const storeSelect = document.getElementById('employeeStoreSelect');
  const roleSelect = document.getElementById('employeeRoleSelect');
  const saveBtn = document.getElementById('saveEmployeeBtn');
  const errorDiv = document.getElementById('employeeFormError');

  if (!currentEmployee) return;
  const isSuperAdminViewer = !!currentEmployee.isAdmin;
  const lockedStore = String(currentEmployee.store || '').trim();
  
  const name = nameInput.value.trim();
  const pin = pinInput.value.trim();
  const role = isSuperAdminViewer && roleSelect ? (roleSelect.value || 'staff') : 'staff';
  const store = role === 'super_admin'
    ? null
    : (isSuperAdminViewer ? (storeSelect.value || null) : lockedStore);
  const isAdminDbFlag = (role === 'super_admin' || role === 'store_admin');
  const employeeId = saveBtn.dataset.employeeId ? parseInt(saveBtn.dataset.employeeId) : null;
  const existingTargetEmp = employeeId ? cachedEmployees.find(e => e.id === employeeId) : null;
  const permissions = role === 'super_admin'
    ? null
    : readPermissionCheckboxes(role, existingTargetEmp ? existingTargetEmp.permissions : null);

  if (!isSuperAdminViewer && (!lockedStore || !hasPermission('manage_staff'))) {
    errorDiv.innerText = '❌ You do not have permission to manage staff.';
    errorDiv.style.display = 'block';
    return;
  }
  if (!isSuperAdminViewer && employeeId) {
    const targetEmp = cachedEmployees.find(e => e.id === employeeId);
    if (!targetEmp || resolveEmployeeRole(targetEmp) !== 'staff' || String(targetEmp.store || '').trim() !== lockedStore) {
      errorDiv.innerText = '❌ You can only edit staff assigned to your store.';
      errorDiv.style.display = 'block';
      return;
    }
  }
  if (!name) {
    errorDiv.innerText = `❌ ${isSuperAdminViewer ? 'Employee' : 'Staff'} name is required.`;
    errorDiv.style.display = 'block';
    nameInput.focus();
    nameInput.style.borderColor = '#ef4444';
    return;
  }
  if (!pin || pin.length !== 4 || !/^\d{4}$/.test(pin)) {
    errorDiv.innerText = '❌ Please enter a valid 4-digit numeric PIN.';
    errorDiv.style.display = 'block';
    pinInput.focus();
    pinInput.style.borderColor = '#ef4444';
    return;
  }
  if (role !== 'super_admin' && !store) {
    errorDiv.innerText = '❌ Please assign a store for Store Admin and Staff accounts.';
    errorDiv.style.display = 'block';
    storeSelect.focus();
    return;
  }

  await loadAndCacheEmployees(true);
  
  const existingEmployee = cachedEmployees.find(e => String(e.pin) === pin && e.id !== employeeId);
  if (existingEmployee) {
    const sameStoreOrAdmin = isSuperAdminViewer || String(existingEmployee.store || '').trim() === lockedStore;
    errorDiv.innerText = sameStoreOrAdmin
      ? `❌ PIN "${pin}" is already assigned to ${existingEmployee.name}.`
      : `❌ PIN "${pin}" is already in use. Please choose another 4-digit PIN.`;
    errorDiv.style.display = 'block';
    pinInput.focus();
    pinInput.style.borderColor = '#ef4444';
    return;
  }
  
  const existingName = cachedEmployees.find(e => e.name.toLowerCase() === name.toLowerCase() && e.id !== employeeId);
  if (existingName) {
    const sameStoreOrAdmin = isSuperAdminViewer || String(existingName.store || '').trim() === lockedStore;
    errorDiv.innerText = sameStoreOrAdmin
      ? `❌ "${name}" already exists.`
      : `❌ Name "${name}" is already in use. Please add an initial or different name.`;
    errorDiv.style.display = 'block';
    nameInput.focus();
    nameInput.style.borderColor = '#ef4444';
    return;
  }
  
  nameInput.style.borderColor = '#e2e8f0';
  pinInput.style.borderColor = '#e2e8f0';
  errorDiv.style.display = 'none';
  
  showLoading(employeeId ? 'Updating...' : (isSuperAdminViewer ? 'Saving account...' : 'Adding staff...'));
  
  try {
    const baseEmployeeData = {
      name: name,
      pin: pin,
      store: store,
      is_admin: isAdminDbFlag,
      allowed_categories: null
    };
    const fullEmployeeData = {
      ...baseEmployeeData,
      role: role,
      permissions: permissions
    };
    let roleColsMissing = false;
    
    if (employeeId) {
      let updateQuery = supabase.from('employees').update(fullEmployeeData).eq('id', employeeId);
      if (!isSuperAdminViewer) updateQuery = updateQuery.eq('store', lockedStore);
      let { error } = await updateQuery.select();
      if (error && isMissingEmployeeRoleColumnError(error)) {
        roleColsMissing = true;
        let retryQuery = supabase.from('employees').update(baseEmployeeData).eq('id', employeeId);
        if (!isSuperAdminViewer) retryQuery = retryQuery.eq('store', lockedStore);
        const retry = await retryQuery.select();
        error = retry.error;
      }
      if (error) throw error;
      
      if (currentEmployee && currentEmployee.id === employeeId) {
        currentEmployee.name = name;
        currentEmployee.pin = pin;
        currentEmployee.role = role;
        currentEmployee.isSuperAdmin = role === 'super_admin';
        currentEmployee.isStoreAdmin = role === 'store_admin';
        currentEmployee.isAdmin = role === 'super_admin';
        currentEmployee.permissions = normalizeEmployeePermissions(permissions, role);
        currentEmployee.store = store;
        currentEmployee.allowed_categories = baseEmployeeData.allowed_categories;
        document.getElementById('employeeNameHeader').innerText = `👤 ${currentEmployee.name}`;
        applyRoleBasedUI();
      }
      
      const missingNote = roleColsMissing
        ? '\n\n⚠️ To save checkbox permissions in Supabase, run:\nALTER TABLE employees ADD COLUMN IF NOT EXISTS role TEXT;\nALTER TABLE employees ADD COLUMN IF NOT EXISTS permissions JSONB;'
        : '';
      await showAlertModal(
        isSuperAdminViewer ? '✅ Employee Updated' : '✅ Staff Updated',
        `"${name}" has been updated successfully.${missingNote}`
      );
    } else {
      let { error } = await supabase.from('employees').insert([fullEmployeeData]).select();
      if (error && isMissingEmployeeRoleColumnError(error)) {
        roleColsMissing = true;
        const retry = await supabase.from('employees').insert([baseEmployeeData]).select();
        error = retry.error;
      }
      if (error) throw error;
      
      const roleLabel = role === 'super_admin' ? 'Super Admin' : role === 'store_admin' ? 'Store Admin' : 'Staff';
      const missingNote = roleColsMissing
        ? '\n\n⚠️ To save checkbox permissions in Supabase, run:\nALTER TABLE employees ADD COLUMN IF NOT EXISTS role TEXT;\nALTER TABLE employees ADD COLUMN IF NOT EXISTS permissions JSONB;'
        : '';
      await showAlertModal(
        isSuperAdminViewer ? `✅ ${roleLabel} Added` : '✅ Staff Added',
        isSuperAdminViewer
          ? `${roleLabel} "${name}" has been added successfully.${missingNote}`
          : `Staff "${name}" has been added and locked to ${getStoreName(lockedStore)}.${missingNote}`
      );
    }
    
    const refreshed = await loadAndCacheEmployees(true);
    populateSoldBySelect(refreshed);
    renderEmployeeList();
    closeEmployeeFormModal();
    if (isSuperAdminViewer && !roleColsMissing) {
      closeEmployeeManagementModal();
    }
    
  } catch (err) {
    console.error('Error saving employee:', err);
    errorDiv.innerText = `❌ Failed to ${employeeId ? 'update' : 'add'}: ${err.message}`;
    errorDiv.style.display = 'block';
  } finally {
    hideLoading();
  }
}

// Delete Employee
async function deleteEmployee(employeeId) {
  if (!currentEmployee) return;
  const isSuperAdminViewer = !!currentEmployee.isAdmin;
  const lockedStore = String(currentEmployee.store || '').trim();
  const targetEmp = cachedEmployees.find(e => e.id === employeeId);

  if (employeeId === currentEmployee.id) {
    await showAlertModal('Access Denied', 'You cannot delete the currently logged-in account.');
    return;
  }
  if (!isSuperAdminViewer && (!lockedStore || !hasPermission('manage_staff'))) {
    await showAlertModal('Access Denied', 'You do not have permission to delete staff.');
    return;
  }
  if (!isSuperAdminViewer && (!targetEmp || resolveEmployeeRole(targetEmp) !== 'staff' || String(targetEmp.store || '').trim() !== lockedStore)) {
    await showAlertModal('Access Denied', 'You can only delete staff assigned to your store.');
    return;
  }

  showLoading(isSuperAdminViewer ? 'Deleting employee...' : 'Deleting staff...');
  
  try {
    let deleteQuery = supabase
      .from('employees')
      .delete()
      .eq('id', employeeId);
    if (!isSuperAdminViewer) {
      deleteQuery = deleteQuery.eq('store', lockedStore);
    }
    const { error } = await deleteQuery;
    
    if (error) throw error;
    
    // Refresh employee cache and Sold By dropdown
    const refreshed = await loadAndCacheEmployees(true);
    populateSoldBySelect(refreshed);
    renderEmployeeList();
    
    await showAlertModal(
      isSuperAdminViewer ? '✅ Employee Deleted' : '✅ Staff Deleted',
      `${isSuperAdminViewer ? 'Employee' : 'Staff'} has been deleted successfully.`
    );
    
  } catch (err) {
    console.error('Error deleting employee:', err);
    await showAlertModal('❌ Error', `Failed to delete: ${err.message}`);
  } finally {
    hideLoading();
  }
}
async function openSettlementModal() {
  if (!hasPermission('settlement')) {
    await showAlertModal('Access Denied', 'You do not have permission to access Settlement.');
    return;
  }
  const modal = document.getElementById('settlementModal');
  modal.style.display = 'flex';

  document.getElementById('recordSettlementBtn').style.display = 'none';
  document.getElementById('checkSettlementBtn').style.display = 'block';
  document.getElementById('settlementError').style.display = 'none';
  document.getElementById('settlementError').innerHTML = '';
  
  // Clear all input fields
  document.getElementById('actualCash').value = '';
  document.getElementById('actualCard').value = '';
  document.getElementById('actualQR').value = '';
  document.getElementById('actualAlipay').value = '';
  document.getElementById('pettyCashFloat').value = '0.00';
  
  // Set clean placeholders
  document.getElementById('actualCash').placeholder = 'Enter cash amount';
  document.getElementById('actualCard').placeholder = 'Enter card amount';
  document.getElementById('actualQR').placeholder = 'Enter QR amount';
  document.getElementById('actualAlipay').placeholder = 'Enter Alipay amount';
  
  document.getElementById('actualCash').classList.remove('error-field');
  document.getElementById('actualCard').classList.remove('error-field');
  document.getElementById('actualQR').classList.remove('error-field');
  document.getElementById('actualAlipay').classList.remove('error-field');

  // Disable fields initially
  const fieldsToDisable = ['actualCash', 'actualCard', 'actualQR', 'actualAlipay'];
  fieldsToDisable.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = true;
  });
  const checkBtn = document.getElementById('checkSettlementBtn');
  if (checkBtn) checkBtn.disabled = true;

  const totalsContainer = document.getElementById('systemTotalsDisplay');
  if (totalsContainer) totalsContainer.style.display = 'none';

  let loadingMsg = document.getElementById('settlementLoadingMsg');
  if (!loadingMsg) {
    loadingMsg = document.createElement('div');
    loadingMsg.id = 'settlementLoadingMsg';
    loadingMsg.style.textAlign = 'center';
    loadingMsg.style.padding = '20px';
    loadingMsg.style.background = '#f8fafc';
    loadingMsg.style.borderRadius = '12px';
    loadingMsg.style.margin = '10px 0';
    loadingMsg.innerHTML = `
      <div class="settlement-loading-spinner"></div>
      <span style="vertical-align: middle;">Loading settlement data...</span>
    `;
    if (totalsContainer) totalsContainer.insertAdjacentElement('afterend', loadingMsg);
  }
  loadingMsg.style.display = 'block';

  try {
    let store;
    if (!currentEmployee.isAdmin) {
      store = initialStore;
      document.getElementById('settlementStoreSelect').value = store;
      document.getElementById('settlementStoreSelect').disabled = true;
      if (totalsContainer) totalsContainer.style.display = 'block';
      const breakdownIds = ['sysCash', 'sysCard', 'sysQR', 'sysAlipay', 'sysRefund'];
      breakdownIds.forEach(id => {
        const row = document.getElementById(id)?.parentElement;
        if (row) row.style.display = 'none';
      });
    } else {
      store = document.getElementById('settlementStoreSelect').value;
      document.getElementById('settlementStoreSelect').disabled = false;
      if (totalsContainer) totalsContainer.style.display = 'block';
      const allRows = ['sysCash', 'sysCard', 'sysQR', 'sysAlipay', 'sysRefund', 'sysNetTotal'];
      allRows.forEach(id => {
        const row = document.getElementById(id)?.parentElement;
        if (row) row.style.display = 'block';
      });
    }

    // ✅ Use the updated refreshSettlementTotals which checks settlement status
    const result = await refreshSettlementTotals(store);
    loadingMsg.style.display = 'none';
    
    if (!currentEmployee.isAdmin) {
      const netTotalRow = document.getElementById('sysNetTotal')?.parentElement;
      if (netTotalRow) netTotalRow.style.display = 'block';
    }
    
    // ✅ If already settled, fields remain disabled
    if (result && result.settled) {
      // Everything is already handled by refreshSettlementTotals
      console.log('✅ Settlement already collected - UI updated');
    } else {
      // ✅ Enable fields (they were disabled above)
      const enableFields = ['actualCash', 'actualCard', 'actualQR', 'actualAlipay'];
      enableFields.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.disabled = false;
          el.placeholder = id === 'actualCash' ? 'Enter cash amount' : 
                          id === 'actualCard' ? 'Enter card amount' :
                          id === 'actualQR' ? 'Enter QR amount' : 'Enter Alipay amount';
        }
      });
      document.getElementById('checkSettlementBtn').disabled = false;
    }
    
  } catch (err) {
    console.error(err);
    loadingMsg.style.display = 'none';
    if (totalsContainer) totalsContainer.style.display = 'block';
    await showAlertModal('Error', 'Failed to load settlement data.');
    modal.style.display = 'none';
  }
}

async function printSettlementReport(store, date, totals) {
  if (!isPrinterConnected || !printerCharacteristic) {
    await showAlertModal('Printer not connected', 'Settlement recorded but could not print report. Please connect printer.');
    return false;
  }

  try {
    const paperSize = document.getElementById('paperSizeSelectModal').value;
    const maxChars = paperSize === '58' ? 32 : 48;
    const encoder = new TextEncoder();

    const storeName = store.charAt(0).toUpperCase() + store.slice(1).replace('_', ' ');
    const separator = '='.repeat(maxChars);
    const dash = '-'.repeat(maxChars);

    const lines = [];
    lines.push('');
    lines.push('DAILY SETTLEMENT REPORT');
    lines.push(separator);
    lines.push(`Store     : ${storeName}`);
    lines.push(`Date      : ${date}`);
    lines.push(`Time      : ${new Date().toLocaleString()}`);
    lines.push(separator);
    lines.push('SYSTEM TOTALS');
    lines.push(dash);
    lines.push(`Cash      : RM ${(totals.cashSystem || 0).toFixed(2)}`);
    lines.push(`Card      : RM ${(totals.cardSystem || 0).toFixed(2)}`);
    lines.push(`QR Pay    : RM ${(totals.qrSystem || 0).toFixed(2)}`);
    lines.push(`Alipay    : RM ${(totals.alipaySystem || 0).toFixed(2)}`);
    lines.push(`Refunds   : RM ${(totals.refundSystem || 0).toFixed(2)}`);
    lines.push(separator);
    lines.push('ACTUAL COUNTS');
    lines.push(dash);
    lines.push(`Cash      : RM ${(totals.cashActual || 0).toFixed(2)}`);
    lines.push(`Card      : RM ${(totals.cardActual || 0).toFixed(2)}`);
    lines.push(`QR Pay    : RM ${(totals.qrActual || 0).toFixed(2)}`);
    lines.push(`Alipay    : RM ${(totals.alipayActual || 0).toFixed(2)}`);
    lines.push(separator);
    lines.push('DISCREPANCIES');
    lines.push(dash);
    const cashDiff = (totals.cashActual || 0) - (totals.cashSystem || 0);
    const cardDiff = (totals.cardActual || 0) - (totals.cardSystem || 0);
    const qrDiff = (totals.qrActual || 0) - (totals.qrSystem || 0);
    const alipayDiff = (totals.alipayActual || 0) - (totals.alipaySystem || 0);
    lines.push(`Cash   : ${cashDiff >= 0 ? '+' : ''}RM ${cashDiff.toFixed(2)}`);
    lines.push(`Card   : ${cardDiff >= 0 ? '+' : ''}RM ${cardDiff.toFixed(2)}`);
    lines.push(`QR Pay : ${qrDiff >= 0 ? '+' : ''}RM ${qrDiff.toFixed(2)}`);
    lines.push(`Alipay : ${alipayDiff >= 0 ? '+' : ''}RM ${alipayDiff.toFixed(2)}`);
    lines.push(separator);
    const pettyCashValue = parseFloat(totals.pettyCash) || 0;
    lines.push(`Petty Cash Float : RM ${pettyCashValue.toFixed(2)}`);
    lines.push(separator);
    lines.push('COLLECTED AMOUNT');
    lines.push(dash);
    const totalActual = (totals.cashActual || 0) + (totals.cardActual || 0) + (totals.qrActual || 0) + (totals.alipayActual || 0);
    lines.push(`TOTAL SALES : RM ${totalActual.toFixed(2)}`);
    lines.push(separator);
    lines.push('SIGNATURE');
    lines.push('_________________');
    lines.push('Cashier / Manager');
    lines.push('');
    lines.push('');

    const text = lines.join('\n');
    const commands = [];
    commands.push(0x1B, 0x40);
    commands.push(0x1B, 0x61, 0x01);
    for (let i = 0; i < text.length; i++) {
      commands.push(text.charCodeAt(i));
    }
    commands.push(0x0A);
    commands.push(0x1D, 0x56, 0x41, 0x00);

    await sendChunkedData(new Uint8Array(commands), 500);
    return true;
  } catch (err) {
    console.error('Settlement print error:', err);
    return false;
  }
}

// ==================== REPRINT SETTLEMENT FUNCTIONS ====================

async function fetchSettlementsForStore(store) {
  try {
    console.log(`🔍 Fetching settlements for store: "${store}"`);
    
    // ✅ Validate store parameter
    if (!store || store === '' || store === 'all') {
      console.warn('⚠️ fetchSettlementsForStore called with invalid store:', store);
      return [];
    }
    
    // ✅ Get ALL settlements for THIS SPECIFIC STORE ONLY
    const { data, error } = await supabase
      .from('settlements')
      .select('*')
      .eq('store', store)       // ✅ FILTER BY SPECIFIC STORE
      .order('date', { ascending: false })
      .limit(100);
    
    if (error) {
      console.error('❌ fetchSettlementsForStore error:', error);
      throw error;
    }
    
    console.log(`✅ Found ${data?.length || 0} settlements for store "${store}"`);
    return data || [];
  } catch (err) {
    console.error('❌ fetchSettlementsForStore error:', err);
    return [];
  }
}

async function showReprintSettlementModal() {
  const modal = document.getElementById('reprintSettlementModal');
  const select = document.getElementById('settlementDateSelect');
  const errorDiv = document.getElementById('reprintSettlementError');
  
  // ✅ FIX: Determine store reliably
  let store = currentStore;
  
  // For non-admin, always use their assigned store
  if (!currentEmployee?.isAdmin) {
    store = initialStore || currentStore;
  }
  
  // ✅ FALLBACK: If store is still empty, use the store dropdown value
  if (!store || store === '') {
    const storeSelect = document.getElementById('storeSelect');
    if (storeSelect && storeSelect.value) {
      store = storeSelect.value;
    }
  }
  
  // ✅ FINAL FALLBACK: Use initialStore
  if (!store || store === '') {
    store = initialStore;
  }
  
  console.log(`📋 Opening settlement history for store: ${store}`);
  console.log(`   currentStore: ${currentStore}`);
  console.log(`   initialStore: ${initialStore}`);
  console.log(`   isAdmin: ${currentEmployee?.isAdmin}`);
  
  // If STILL no store, show error
  if (!store || store === '') {
    select.innerHTML = '<option value="">❌ Store not determined</option>';
    errorDiv.innerText = 'Could not determine which store to load. Please refresh and try again.';
    errorDiv.style.display = 'block';
    modal.style.display = 'flex';
    return;
  }
  
  // ✅ Update the modal title to show which store
  const storeObj = stores.find(s => s.store_id === store);
  const storeName = storeObj ? storeObj.name : store;
  const titleEl = modal.querySelector('.modal-title');
  if (titleEl) {
    titleEl.innerHTML = `📋 Settlement History <span style="font-size: 0.9rem; color: #64748b; font-weight: 400;">(${storeName})</span>`;
  }
  
  // Show loading state
  select.innerHTML = '<option value="">🔄 Loading settlements...</option>';
  errorDiv.style.display = 'none';
  modal.style.display = 'flex';
  
  try {
    // ✅ Fetch BOTH existing settlements AND unsettled transaction dates FOR THIS STORE
    const [settlements, unsettledDates] = await Promise.all([
      fetchSettlementsForStore(store),
      fetchUnsettledTransactionDates(store)
    ]);
    
    console.log(`📊 Store "${store}": ${settlements.length} settlements, ${unsettledDates.length} pending dates`);
    
    // Build a map of existing settlements by date
    const settlementByDate = {};
    settlements.forEach(s => {
      if (s.date) {
        settlementByDate[s.date] = s;
      }
    });
    
    // Build options
    let options = '';
    let hasAnyRecords = false;
    
    // ✅ 1. Add unsettled dates first (highlighted in red/pending)
    if (unsettledDates && unsettledDates.length > 0) {
      options += `<optgroup label="⚠️ PENDING SETTLEMENT (${unsettledDates.length} dates)">`;
      
      unsettledDates.forEach(dateInfo => {
        hasAnyRecords = true;
        const displayDate = new Date(dateInfo.date + 'T00:00:00').toLocaleDateString('en-MY', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        
        const existingSettlement = settlementByDate[dateInfo.date];
        const status = existingSettlement 
          ? (existingSettlement.collected ? '✅ Collected' : '⏳ Recorded')
          : '🔴 Not Settled';
        
        const totalAmount = (dateInfo.cashTotal || 0) + (dateInfo.cardTotal || 0) + 
                           (dateInfo.qrTotal || 0) + (dateInfo.alipayTotal || 0);
        
        const pendingData = existingSettlement || {
          id: null,
          date: dateInfo.date,
          store: store,
          _isPending: true,
          _unsettledCount: dateInfo.transactionCount,
          _cashTotal: dateInfo.cashTotal,
          _cardTotal: dateInfo.cardTotal,
          _qrTotal: dateInfo.qrTotal,
          _alipayTotal: dateInfo.alipayTotal
        };
        
        const settlementJson = JSON.stringify(pendingData).replace(/"/g, '&quot;');
        
        options += `<option value="${existingSettlement ? existingSettlement.id : 'pending_' + dateInfo.date}" 
                    data-settlement='${settlementJson}'
                    data-is-pending="${!existingSettlement}"
                    style="color: #dc2626; font-weight: 600;">
          🔴 ${displayDate} - ${dateInfo.transactionCount} txns (RM ${totalAmount.toFixed(2)}) - NOT SETTLED
        </option>`;
      });
      
      options += `</optgroup>`;
    }
    
    // ✅ 2. Add existing settlements (excluding dates already shown as pending)
    const settledDates = settlements.filter(s => {
      if (!s.date) return false;
      return !unsettledDates.some(u => u.date === s.date);
    });
    
    if (settledDates.length > 0) {
      options += `<optgroup label="📋 SETTLED (${settledDates.length} records)">`;
      
      settledDates.forEach(s => {
        hasAnyRecords = true;
        const displayDate = new Date(s.date + 'T00:00:00').toLocaleDateString('en-MY', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        
        const employee = s.employee_name ? ` by ${s.employee_name}` : '';
        const cashTotal = parseFloat(s.cash_actual) || 0;
        const cardTotal = parseFloat(s.card_actual) || 0;
        const qrTotal = parseFloat(s.qr_actual) || 0;
        const alipayTotal = parseFloat(s.alipay_actual) || 0;
        const total = cashTotal + cardTotal + qrTotal + alipayTotal;
        
        const status = s.collected === true ? '✅ Collected' : '⏳ Recorded';
        
        const settlementJson = JSON.stringify(s).replace(/"/g, '&quot;');
        
        options += `<option value="${s.id}" data-settlement='${settlementJson}' data-is-pending="false">
          ${displayDate}${employee} - RM ${total.toFixed(2)} (${status})
        </option>`;
      });
      
      options += `</optgroup>`;
    }
    
    if (!hasAnyRecords) {
      select.innerHTML = `<option value="">📭 No settlements or pending transactions found for ${storeName}</option>`;
      updateSettlementActionButton();
      return;
    }
    
    select.innerHTML = options;
    console.log(`✅ Populated ${select.options.length} options for ${store}`);
    
    // Auto-select the first one
    if (select.options.length > 0) {
      select.selectedIndex = 0;
    }
    
    // ✅ Remove old listener to prevent duplicates
    select.removeEventListener('change', updateSettlementActionButton);
    
    // ✅ Add listener for future changes
    select.addEventListener('change', updateSettlementActionButton);
    
    // ✅ Update button text immediately
    updateSettlementActionButton();
    
  } catch (err) {
    console.error('❌ Error loading settlements:', err);
    select.innerHTML = '<option value="">❌ Error loading settlements</option>';
    errorDiv.innerText = 'Failed to load settlement history. Please try again.';
    errorDiv.style.display = 'block';
  }
}

function updateSettlementActionButton() {
  const select = document.getElementById('settlementDateSelect');
  const actionBtn = document.getElementById('confirmReprintSettlementBtn');
  const errorDiv = document.getElementById('reprintSettlementError');
  
  if (!select || !actionBtn) return;
  
  const selectedOption = select.options[select.selectedIndex];
  
  // No valid selection
  if (!selectedOption || !selectedOption.value || selectedOption.value === '') {
    actionBtn.innerHTML = '🖨️ Reprint';
    actionBtn.style.background = '#2c7a4b';
    actionBtn.style.color = 'white';
    if (errorDiv) errorDiv.style.display = 'none';
    return;
  }
  
  const isPending = selectedOption.dataset.isPending === 'true';
  
  if (isPending) {
    // ✅ Pending settlement → show "Settle Now" button
    actionBtn.innerHTML = '✅ Settle Now';
    actionBtn.style.background = '#2c7a4b';  // Green
    actionBtn.style.color = 'white';
    
    // Show hint message
    if (errorDiv) {
      errorDiv.innerHTML = '⚠️ This date has <strong>unsettled transactions</strong>. Click <strong>"Settle Now"</strong> to open the settlement form for this date.';
      errorDiv.style.display = 'block';
      errorDiv.style.color = '#92400e';
      errorDiv.style.background = '#fffbeb';
      errorDiv.style.padding = '10px 14px';
      errorDiv.style.borderRadius = '10px';
      errorDiv.style.borderLeft = '4px solid #f59e0b';
      errorDiv.style.fontSize = '0.9rem';
    }
  } else {
    // ✅ Existing settlement → show "Reprint" button
    actionBtn.innerHTML = '🖨️ Reprint';
    actionBtn.style.background = '#2c7a4b';  // Green
    actionBtn.style.color = 'white';
    
    // Hide hint
    if (errorDiv) {
      errorDiv.style.display = 'none';
    }
  }
}

async function fetchUnsettledTransactionDates(store) {
  try {
    console.log(`🔍 Fetching unsettled transaction dates for store: "${store}"`);
    
    // ✅ CRITICAL: Validate store parameter
    if (!store || store === '' || store === 'all') {
      console.warn('⚠️ fetchUnsettledTransactionDates called with invalid store:', store);
      return [];
    }
    
    // ✅ Get TODAY's date string in MYT timezone (UTC+8)
    const now = new Date();
    const mytNow = new Date(now.getTime() + (8 * 60 * 60 * 1000));
    const todayStr = mytNow.toISOString().split('T')[0];
    
    console.log(`   Today (MYT): ${todayStr} (will be EXCLUDED from pending list)`);
    
    // ✅ Compute END of YESTERDAY in MYT (23:59:59 yesterday)
    // We only want transactions BEFORE today
    const todayStartMYT = new Date(todayStr + 'T00:00:00+08:00');
    const yesterdayEndISO = new Date(todayStartMYT.getTime() - 1).toISOString();
    
    console.log(`   Fetching unsettled transactions BEFORE: ${yesterdayEndISO}`);
    
    // Get ALL unsettled transactions for THIS SPECIFIC STORE, EXCLUDING today
    const { data, error } = await supabase
      .from('transactions')
      .select('timestamp, total, payment_method, settled, refunded, store')
      .eq('store', store)                          // ✅ FILTER BY SPECIFIC STORE
      .eq('settled', false)                        // ✅ Only unsettled
      .eq('refunded', false)                       // ✅ Exclude refunds
      .lte('timestamp', yesterdayEndISO)           // ✅ EXCLUDE TODAY (only past dates)
      .order('timestamp', { ascending: false });
    
    if (error) {
      console.error('❌ fetchUnsettledTransactionDates error:', error);
      return [];
    }
    
    if (!data || data.length === 0) {
      console.log(`✅ No past unsettled transactions found for store "${store}"`);
      return [];
    }
    
    console.log(`📊 Found ${data.length} past unsettled transactions for store "${store}"`);
    
    // ✅ SAFETY: Double-check that all returned transactions belong to this store
    const wrongStore = data.filter(tx => tx.store !== store);
    if (wrongStore.length > 0) {
      console.error(`❌ DATA LEAK DETECTED: ${wrongStore.length} transactions from other stores!`);
      console.error('Wrong store transactions:', wrongStore.map(t => t.store));
    }
    
    // Filter to only correct store
    const validData = data.filter(tx => tx.store === store);
    
    // Group by date (using MYT timezone)
    const dateGroups = {};
    
    validData.forEach(tx => {
      const txDate = new Date(tx.timestamp);
      // Convert to MYT (UTC+8) date string
      const mytDate = new Date(txDate.getTime() + (8 * 60 * 60 * 1000));
      const dateKey = mytDate.toISOString().split('T')[0];
      
      // ✅ SKIP today (extra safety check)
      if (dateKey === todayStr) {
        console.log(`   ⏭️ Skipping today's date: ${dateKey}`);
        return;
      }
      
      if (!dateGroups[dateKey]) {
        dateGroups[dateKey] = {
          date: dateKey,
          transactionCount: 0,
          cashTotal: 0,
          cardTotal: 0,
          qrTotal: 0,
          alipayTotal: 0,
          total: 0
        };
      }
      
      const total = parseFloat(tx.total) || 0;
      dateGroups[dateKey].transactionCount++;
      dateGroups[dateKey].total += total;
      
      const payment = (tx.payment_method || '').toLowerCase();
      if (payment === 'cash') {
        dateGroups[dateKey].cashTotal += total;
      } else if (payment === 'card') {
        dateGroups[dateKey].cardTotal += total;
      } else if (payment === 'qr pay' || payment === 'qr') {
        dateGroups[dateKey].qrTotal += total;
      } else if (payment === 'alipay') {
        dateGroups[dateKey].alipayTotal += total;
      }
    });
    
    // Convert to array, sorted by date descending
    const result = Object.values(dateGroups).sort((a, b) => b.date.localeCompare(a.date));
    
    console.log(`✅ Store "${store}" has ${result.length} past unsettled date(s):`, result.map(r => r.date));
    return result;
    
  } catch (err) {
    console.error('❌ fetchUnsettledTransactionDates error:', err);
    return [];
  }
}

async function reprintSelectedSettlement() {
  const select = document.getElementById('settlementDateSelect');
  const selectedOption = select.options[select.selectedIndex];
  const errorDiv = document.getElementById('reprintSettlementError');
  
  // Validate selection
  if (!selectedOption || !selectedOption.value || selectedOption.value === '') {
    errorDiv.innerText = '❌ Please select a settlement to reprint.';
    errorDiv.style.display = 'block';
    return;
  }
  
  // Parse the settlement data from the option
  let settlementData;
  try {
    const dataAttr = selectedOption.dataset.settlement;
    if (!dataAttr) {
      throw new Error('No settlement data found');
    }
    settlementData = JSON.parse(dataAttr);
  } catch (err) {
    console.error('❌ Error parsing settlement data:', err);
    errorDiv.innerText = '❌ Failed to parse settlement data. Please try again.';
    errorDiv.style.display = 'block';
    return;
  }
  
  const isPending = selectedOption.dataset.isPending === 'true';
  const store = currentStore || initialStore || settlementData.store;
  
  console.log('📋 Selected:', { isPending, settlementData });
  
  // ============================================================
  // ✅ PENDING DATE → Open settlement modal for that specific date
  // ============================================================
  if (isPending) {
    console.log(`📝 Opening settlement for pending date: ${settlementData.date}`);
    
    // Show confirmation dialog
    const confirmed = await showConfirmModal(
      '💰 Settle Now',
      `<div style="text-align: center;">
        <div style="font-size: 2.5rem; margin-bottom: 12px;">📅</div>
        <div style="font-size: 1.1rem; font-weight: 600; margin-bottom: 8px;">
          Settle for ${settlementData.date}?
        </div>
        <div style="color: #64748b; font-size: 0.9rem;">
          This will open the Daily Settlement form pre-filled with the system totals for this date.
        </div>
      </div>`
    );
    
    if (!confirmed) return;
    
    // Close the reprint modal
    document.getElementById('reprintSettlementModal').style.display = 'none';
    
    // Open the settlement modal for this specific date
    await openSettlementForDate(store, settlementData.date);
    return;
  }
  
  // ============================================================
  // ✅ EXISTING SETTLEMENT → Reprint it
  // ============================================================
  const date = settlementData.date;
  
  // Build totals object for printing
  const totals = {
    cashSystem: settlementData.cash_system || 0,
    cardSystem: settlementData.card_system || 0,
    qrSystem: settlementData.qr_system || 0,
    alipaySystem: settlementData.alipay_system || 0,
    refundSystem: settlementData.refund_system || 0,
    cashActual: settlementData.cash_actual || 0,
    cardActual: settlementData.card_actual || 0,
    qrActual: settlementData.qr_actual || 0,
    alipayActual: settlementData.alipay_actual || 0,
    pettyCash: settlementData.petty_cash_float || 0
  };
  
  console.log('📋 Totals for printing:', totals);
  
  // Check printer connection
  if (!isPrinterConnected) {
    const connectNow = await showConfirmModal(
      '🖨️ Printer Not Connected',
      'Would you like to connect a printer to print the settlement report?'
    );
    if (connectNow) {
      showLoading('Opening Bluetooth selection...');
      try {
        await connectPrinter();
        hideLoading();
      } catch (err) {
        hideLoading();
        await showAlertModal('Connection Failed', 'Could not connect to printer. Please try again.');
        return;
      }
    } else {
      await showAlertModal('Cancelled', 'You can reprint later when a printer is connected.');
      return;
    }
  }
  
  // Print the settlement
  showLoading('Printing settlement...');
  try {
    const printed = await printSettlementReportWithAnimation(store, date, totals);
    hideLoading();
    
    if (printed) {
      await showAlertModal('✅ Success', 'Settlement report printed successfully!');
      document.getElementById('reprintSettlementModal').style.display = 'none';
    } else {
      await showAlertModal('❌ Print Failed', 'Failed to print settlement. Please check printer connection.');
    }
  } catch (err) {
    hideLoading();
    console.error('❌ Reprint error:', err);
    await showAlertModal('Error', 'Failed to reprint settlement: ' + err.message);
  }
}

async function openSettlementForDate(store, date) {
  console.log(`📝 Opening settlement modal for store: "${store}", date: ${date}`);
  
  // ============================================================
  // ✅ STEP 1: VALIDATE STORE PARAMETER
  // ============================================================
  if (!store || store === '' || store === 'all') {
    console.error('❌ Invalid store passed to openSettlementForDate:', store);
    await showAlertModal('Error', 'Invalid store. Please refresh and try again.');
    return;
  }
  
  // ============================================================
  // ✅ STEP 2: VALIDATE DATE PARAMETER
  // ============================================================
  if (!date || date === '') {
    console.error('❌ Invalid date passed to openSettlementForDate:', date);
    await showAlertModal('Error', 'Invalid date. Please try again.');
    return;
  }
  
  // ============================================================
  // ✅ STEP 3: VERIFY STORE EXISTS
  // ============================================================
  const storeObj = stores.find(s => s.store_id === store);
  const storeName = storeObj ? storeObj.name : store;
  console.log(`   Store name: ${storeName}`);
  
  // ============================================================
  // ✅ STEP 4: SHOW MODAL + RESET UI
  // ============================================================
  const modal = document.getElementById('settlementModal');
  modal.style.display = 'flex';
  
  // Set the store dropdown
  const storeSelect = document.getElementById('settlementStoreSelect');
  if (storeSelect) {
    storeSelect.value = store;
    if (!currentEmployee?.isAdmin) {
      storeSelect.disabled = true;
    }
  }
  
  // Reset buttons
  document.getElementById('recordSettlementBtn').style.display = 'none';
  document.getElementById('checkSettlementBtn').style.display = 'block';
  document.getElementById('settlementError').style.display = 'none';
  document.getElementById('settlementError').innerHTML = '';
  
  // Clear input fields
  document.getElementById('actualCash').value = '';
  document.getElementById('actualCard').value = '';
  document.getElementById('actualQR').value = '';
  document.getElementById('actualAlipay').value = '';
  document.getElementById('pettyCashFloat').value = '0.00';
  
  // Clean placeholders
  document.getElementById('actualCash').placeholder = 'Enter cash amount';
  document.getElementById('actualCard').placeholder = 'Enter card amount';
  document.getElementById('actualQR').placeholder = 'Enter QR amount';
  document.getElementById('actualAlipay').placeholder = 'Enter Alipay amount';
  
  // Clear error field styling
  ['actualCash', 'actualCard', 'actualQR', 'actualAlipay'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('error-field');
  });
  
  // ============================================================
  // ✅ STEP 5: SHOW LOADING MESSAGE
  // ============================================================
  let loadingMsg = document.getElementById('settlementLoadingMsg');
  if (!loadingMsg) {
    loadingMsg = document.createElement('div');
    loadingMsg.id = 'settlementLoadingMsg';
    loadingMsg.style.textAlign = 'center';
    loadingMsg.style.padding = '20px';
    loadingMsg.style.background = '#f8fafc';
    loadingMsg.style.borderRadius = '12px';
    loadingMsg.style.margin = '10px 0';
    const totalsContainer = document.getElementById('systemTotalsDisplay');
    if (totalsContainer) totalsContainer.insertAdjacentElement('afterend', loadingMsg);
  }
  loadingMsg.innerHTML = `
    <div class="settlement-loading-spinner"></div>
    <span style="vertical-align: middle;">Loading settlement for ${date}...</span>
  `;
  loadingMsg.style.display = 'block';
  
  // ============================================================
  // ✅ STEP 6: FETCH UNSETTLED TRANSACTIONS FOR THIS STORE + DATE
  // ============================================================
  try {
    // Build date range (MYT timezone UTC+8)
    const startDate = new Date(date + 'T00:00:00+08:00');
    const endDate = new Date(date + 'T23:59:59+08:00');
    
    console.log(`🔍 Fetching transactions for store "${store}" on ${date}`);
    console.log(`   Range: ${startDate.toISOString()} → ${endDate.toISOString()}`);
    
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('store', store)
      .eq('settled', false)
      .eq('refunded', false)
      .gt('total', 0)
      .gte('timestamp', startDate.toISOString())
      .lte('timestamp', endDate.toISOString());
    
    if (error) throw error;
    
    // Safety: Verify all transactions belong to correct store
    const validTransactions = (data || []).filter(tx => tx.store === store);
    
    console.log(`✅ Found ${validTransactions.length} unsettled transactions for "${store}" on ${date}`);
    
    // ============================================================
    // ✅ STEP 7: CALCULATE TOTALS BY PAYMENT METHOD
    // ============================================================
    let cashTotal = 0;
    let cardTotal = 0;
    let qrTotal = 0;
    let alipayTotal = 0;
    let totalItems = 0;
    
    validTransactions.forEach(tx => {
      const total = parseFloat(tx.total) || 0;
      const payment = (tx.payment_method || '').toLowerCase();
      
      if (payment === 'cash') cashTotal += total;
      else if (payment === 'card') cardTotal += total;
      else if (payment === 'qr pay' || payment === 'qr') qrTotal += total;
      else if (payment === 'alipay') alipayTotal += total;
      
      if (tx.items && Array.isArray(tx.items)) {
        tx.items.forEach(item => {
          totalItems += parseInt(item.quantity) || 0;
        });
      }
    });
    
    const netTotal = cashTotal + cardTotal + qrTotal + alipayTotal;
    
    console.log(`💰 Totals for "${store}" on ${date}:`, {
      cash: cashTotal,
      card: cardTotal,
      qr: qrTotal,
      alipay: alipayTotal,
      net: netTotal,
      transactions: validTransactions.length,
      items: totalItems
    });
    
    // ============================================================
    // ✅ STEP 8: UPDATE UI WITH SYSTEM TOTALS (for reference)
    // ============================================================
    document.getElementById('sysCash').innerText = `RM ${cashTotal.toFixed(2)}`;
    document.getElementById('sysCard').innerText = `RM ${cardTotal.toFixed(2)}`;
    document.getElementById('sysQR').innerText = `RM ${qrTotal.toFixed(2)}`;
    document.getElementById('sysAlipay').innerText = `RM ${alipayTotal.toFixed(2)}`;
    document.getElementById('sysRefund').innerText = `RM 0.00`;
    document.getElementById('sysNetTotal').innerText = `RM ${netTotal.toFixed(2)}`;
    
    // ============================================================
    // ✅ STEP 9: DO NOT PRE-FILL — Leave actual fields EMPTY
    // ============================================================
    document.getElementById('actualCash').value = '';
    document.getElementById('actualCard').value = '';
    document.getElementById('actualQR').value = '';
    document.getElementById('actualAlipay').value = '';
    
    // Clean placeholders
    document.getElementById('actualCash').placeholder = 'Enter actual cash amount';
    document.getElementById('actualCard').placeholder = 'Enter actual card amount';
    document.getElementById('actualQR').placeholder = 'Enter actual QR amount';
    document.getElementById('actualAlipay').placeholder = 'Enter actual Alipay amount';
    
    // Enable fields
    ['actualCash', 'actualCard', 'actualQR', 'actualAlipay'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.disabled = false;
    });
    
    document.getElementById('checkSettlementBtn').disabled = false;
    document.getElementById('recordSettlementBtn').style.display = 'block';
    document.getElementById('checkSettlementBtn').style.display = 'none';
    
    // ============================================================
    // ✅ STEP 10: STORE DATA FOR RECORDING (system values only)
    // ============================================================
    window._settlementData = {
      store: store,
      date: date,
      pettyCashFloat: 0,
      cashSystem: cashTotal,
      cardSystem: cardTotal,
      qrSystem: qrTotal,
      alipaySystem: alipayTotal,
      refundSystem: 0,
      cashActual: 0,      // ← Will be filled when user enters
      cardActual: 0,      // ← Will be filled when user enters
      qrActual: 0,        // ← Will be filled when user enters
      alipayActual: 0     // ← Will be filled when user enters
    };
    
    console.log('✅ Settlement data prepared (actual values empty):', window._settlementData);
    
    // ============================================================
    // ✅ STEP 11: HIDE LOADING + SHOW INFO MESSAGE
    // ============================================================
    loadingMsg.style.display = 'none';
    
    const errorDiv = document.getElementById('settlementError');
    
    if (validTransactions.length === 0) {
      errorDiv.innerHTML = `
        ⚠️ <strong>No unsettled transactions found</strong> for <strong>${storeName}</strong> on <strong>${date}</strong>.<br>
        <span style="font-size: 0.85rem;">This date may have already been settled or has no sales.</span>
      `;
      errorDiv.style.display = 'block';
      errorDiv.style.color = '#92400e';
      errorDiv.style.background = '#fffbeb';
      errorDiv.style.padding = '12px';
      errorDiv.style.borderRadius = '12px';
      errorDiv.style.borderLeft = '4px solid #f59e0b';
      
      document.getElementById('recordSettlementBtn').style.display = 'none';
      document.getElementById('checkSettlementBtn').style.display = 'none';
    } else {
      errorDiv.innerHTML = `
        ⚠️ <strong>Settling for ${date}</strong> — Store: <strong>${storeName}</strong><br>
        <span style="font-size: 0.85rem;">${validTransactions.length} unsettled transaction(s) • ${totalItems} items • Net: RM ${netTotal.toFixed(2)}</span><br>
        <span style="font-size: 0.85rem; color: #64748b;">Please enter the <strong>actual counted amounts</strong> for each payment method.</span>
      `;
      errorDiv.style.display = 'block';
      errorDiv.style.color = '#92400e';
      errorDiv.style.background = '#fffbeb';
      errorDiv.style.padding = '12px';
      errorDiv.style.borderRadius = '12px';
      errorDiv.style.borderLeft = '4px solid #f59e0b';
    }
    
  } catch (err) {
    console.error('❌ Error loading settlement for date:', err);
    loadingMsg.style.display = 'none';
    await showAlertModal('Error', 'Failed to load settlement data for this date: ' + err.message);
  }
}
// ==================== EVENT LISTENERS ====================

// Reprint Settlement button
document.getElementById('reprintSettlementBtn').addEventListener('click', function() {
  // Close the settlement modal first
  const settlementModal = document.getElementById('settlementModal');
  if (settlementModal) settlementModal.style.display = 'none';
  
  // Open the reprint modal
  showReprintSettlementModal();
});

// Close reprint modal
document.getElementById('closeReprintModal').addEventListener('click', function() {
  document.getElementById('reprintSettlementModal').style.display = 'none';
  // Re-open settlement modal if needed
  openSettlementModal();
});

document.getElementById('cancelReprintSettlementBtn').addEventListener('click', function() {
  document.getElementById('reprintSettlementModal').style.display = 'none';
  openSettlementModal();
});

// Confirm reprint
document.getElementById('confirmReprintSettlementBtn').addEventListener('click', reprintSelectedSettlement);

// Also handle the modal overlay click to close
document.getElementById('reprintSettlementModal').addEventListener('click', function(e) {
  if (e.target === this) {
    this.style.display = 'none';
    openSettlementModal();
  }
});

// ==================== COLLECTION ====================

let allUnsettledCash = [];

async function openCollectionModal() {
  const modal = document.getElementById('collectionModal');
  modal.style.display = 'flex';
  let loadingMsg = document.getElementById('collectionLoadingMsg');
  if (!loadingMsg) {
    loadingMsg = document.createElement('div');
    loadingMsg.id = 'collectionLoadingMsg';
    loadingMsg.style.textAlign = 'center';
    loadingMsg.style.padding = '20px';
    loadingMsg.style.background = '#f8fafc';
    loadingMsg.style.borderRadius = '12px';
    loadingMsg.style.margin = '10px 0';
    loadingMsg.innerText = 'Loading unsettled cash...';
    const container = document.querySelector('#collectionModal .modal-container');
    const storeSummary = document.getElementById('storeCashSummary');
    if (container && storeSummary) container.insertBefore(loadingMsg, storeSummary);
  }
  loadingMsg.style.display = 'block';
  await loadAllUnsettledCash();
  loadingMsg.style.display = 'none';
  await loadCollectionHistory();
}

async function loadAllUnsettledCash() {
  showLoading('Loading unsettled cash...');
  try {
    const { data, error } = await supabase
      .from('settlements')
      .select('*')
      .eq('collected', false)
      .order('date', { ascending: false });
    
    if (error) throw error;
    
    allUnsettledCash = (data || []).filter(rec => !String(rec.store || '').startsWith('vp_'));
    
    console.log(`💰 Found ${allUnsettledCash.length} unsettled settlements`);
    
    // Update all displays
    updateStoreCashSummary();
    updateTotalOutstanding();
    filterCollectionTable();
    
  } catch (err) {
    console.error(err);
    await showAlertModal('Error', 'Connection error while loading unsettled cash.');
  } finally {
    hideLoading();
  }
}

function updateStoreCashSummary() {
   const storeTotals = {};
  stores.forEach(store => {
    storeTotals[store.store_id] = 0;
  });
  
  for (const rec of allUnsettledCash) {
    if (rec.collected === true) continue;
    const amount = parseFloat(rec.cash_actual);
    if (!isNaN(amount) && amount > 0) {
      if (storeTotals.hasOwnProperty(rec.store)) {
        storeTotals[rec.store] += amount;
      }
    }
  }
  
  for (const [store, total] of Object.entries(storeTotals)) {
    const card = document.querySelector(`.store-cash-card[data-store="${store}"]`);
    if (card) {
      const amountSpan = card.querySelector('.store-cash-amount');
      if (amountSpan) {
        amountSpan.innerText = `RM ${total.toFixed(2)}`;
      }
    }
  }
  attachCashCardClickListeners();
}

function updateTotalOutstanding() {
  let total = 0;
  for (const rec of allUnsettledCash) {
    const amount = parseFloat(rec.cash_actual);
    if (!isNaN(amount) && amount > 0 && rec.collected !== true) {
      total += amount;
    }
  }
  const totalSpan = document.getElementById('totalOutstandingCash');
  if (totalSpan) {
    totalSpan.innerText = `RM ${total.toFixed(2)}`;
    console.log(`✅ Total outstanding updated: RM ${total.toFixed(2)}`);
  }
}

function filterCollectionTable() {
  const selectedStore = document.getElementById('collectionStoreSelect').value;
  
  let filtered = allUnsettledCash.filter(rec => {
    if (rec.collected === true) return false;
    const amount = parseFloat(rec.cash_actual);
    if (isNaN(amount) || amount <= 0) return false;
    return true;
  });
  
  if (selectedStore !== 'all') {
    filtered = filtered.filter(rec => rec.store === selectedStore);
  }
  
  renderCollectionTable(filtered);
}

function renderCollectionTable(records) {
  const tbody = document.getElementById('collectionTableBody');
  if (!records || records.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No unsettled cash records found.</td></tr>';
    return;
  }
  
  let html = '';
  for (const rec of records) {
    const amount = parseFloat(rec.cash_actual);
    if (isNaN(amount) || amount <= 0) continue;
    
    const date = new Date(rec.date).toLocaleDateString();
    const employeeName = rec.employee_name || 'Unknown';
    
    html += `<tr data-id="${rec.id}">
      <td><input type="checkbox" class="collection-checkbox" value="${rec.id}"></td>
      <td>${date}</td>
      <td>${escapeHtml(employeeName)}</td>
      <td style="text-align: right;">RM ${amount.toFixed(2)}</td>
    </tr>`;
  }
  
  if (html === '') {
    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No unsettled cash records with valid amounts.</td></tr>';
  } else {
    tbody.innerHTML = html;
    document.querySelectorAll('.collection-checkbox').forEach(cb => cb.addEventListener('change', updateCollectionButtonState));
  }
  
  const selectAll = document.getElementById('selectAllCheckbox');
  if (selectAll) selectAll.checked = false;
  updateCollectionButtonState();
}

function updateCollectionButtonState() {
  const anyChecked = document.querySelectorAll('.collection-checkbox:checked').length > 0;
  const collectBtn = document.getElementById('collectSelectedBtn');
  if (collectBtn) collectBtn.disabled = !anyChecked;
}

function attachCashCardClickListeners() {
  const cards = document.querySelectorAll('.store-cash-card');
  cards.forEach(card => {
    card.style.cursor = 'pointer';
    card.addEventListener('click', () => {
      const store = card.getAttribute('data-store');
      if (store) {
        const storeSelect = document.getElementById('collectionStoreSelect');
        if (storeSelect) {
          storeSelect.value = store;
          const event = new Event('change', { bubbles: true });
          storeSelect.dispatchEvent(event);
        }
      }
    });
  });
}

async function loadCollectionHistory(fromDate = null, toDate = null) {
  const historyContainer = document.getElementById('collectionHistoryList');
  if (!historyContainer) return;

  historyContainer.innerHTML = '<div style="text-align: center; color: #94a3b8;">Loading history...</div>';

  try {
    let query = supabase
      .from('settlements')
      .select('*')
      .eq('collected', true)
      .order('collected_at', { ascending: false });
    
    if (fromDate) {
      const from = new Date(fromDate + 'T00:00:00+08:00');
      query = query.gte('collected_at', from.toISOString());
    }
    if (toDate) {
      const to = new Date(toDate + 'T23:59:59+08:00');
      query = query.lte('collected_at', to.toISOString());
    }
    
    const { data: rawData, error } = await query;
    if (error) throw error;
    const data = (rawData || []).filter(rec => !String(rec.store || '').startsWith('vp_'));
    
    if (data && data.length > 0) {
      // Group by collector
      const collectorTotals = {};
      data.forEach(rec => {
        const name = rec.collected_by || 'Unknown';
        // ✅ Ensure amount is a valid number
        const amount = parseFloat(rec.cash_actual) || 0;
        collectorTotals[name] = (collectorTotals[name] || 0) + amount;
      });

      let summaryHtml = '<div style="margin-bottom: 16px; padding: 12px; background: #f1f5f9; border-radius: 16px;">';
      summaryHtml += '<strong>📊 Totals by collector:</strong><div style="margin-top: 8px;">';
      for (const [name, total] of Object.entries(collectorTotals)) {
        summaryHtml += `<span style="display: inline-block; margin-right: 20px; margin-bottom: 8px;">${escapeHtml(name)}: <strong style="color:#2c7a4b;">RM ${total.toFixed(2)}</strong></span>`;
      }
      summaryHtml += '</div></div>';

      let detailsHtml = '<div style="max-height: 300px; overflow-y: auto;">';
      for (const rec of data) {
        const collectionDate = rec.collected_at || rec.timestamp;
        const formattedDate = new Date(collectionDate).toLocaleString();
        const collector = rec.collected_by || 'Unknown';
        // ✅ Ensure amount is a valid number
        const amount = parseFloat(rec.cash_actual) || 0;
        const storeName = rec.store ? rec.store.charAt(0).toUpperCase() + rec.store.slice(1).replace('_', ' ') : 'Unknown Store';
        const settlementDate = new Date(rec.date).toLocaleDateString();
        
        detailsHtml += `
          <div class="collection-history-item" style="display: flex; justify-content: space-between; align-items: center; padding: 12px; border-bottom: 1px solid #e2e8f0;">
            <div style="flex: 3;">
              <div><strong>🏪 ${escapeHtml(storeName)}</strong></div>
              <div><span class="collector-name">👤 Collected by: ${escapeHtml(collector)}</span></div>
              <div style="font-size: 0.75rem; color: #64748b;">
                Settlement Date: ${settlementDate} | Collected: ${formattedDate}
              </div>
            </div>
            <div class="collector-total" style="font-weight: 700; color: #2c7a4b;">RM ${amount.toFixed(2)}</div>
          </div>
        `;
      }
      detailsHtml += '</div>';

      historyContainer.innerHTML = summaryHtml + detailsHtml;
    } else {
      historyContainer.innerHTML = '<div style="text-align: center; color: #94a3b8;">No collection history found for selected period.</div>';
    }
  } catch (err) {
    console.error('Failed to load collection history:', err);
    historyContainer.innerHTML = '<div style="text-align: center; color: #ef4444;">Failed to load history.</div>';
  }
}
// ==================== PIN VISIBILITY TOGGLE ====================

let pinVisible = false;

function togglePinVisibility() {
  const pinInput = document.getElementById('employeePinInput');
  const toggleBtn = document.getElementById('togglePinVisibilityBtn');
  
  if (!pinInput || !toggleBtn) return;
  
  pinVisible = !pinVisible;
  
  if (pinVisible) {
    pinInput.type = 'text';
    toggleBtn.innerHTML = '🙈';
    toggleBtn.style.color = '#3b82f6';
    toggleBtn.style.background = 'rgba(59, 130, 246, 0.1)';
  } else {
    pinInput.type = 'password';
    toggleBtn.innerHTML = '👁️';
    toggleBtn.style.color = '#94a3b8';
    toggleBtn.style.background = 'transparent';
  }
  
  // Keep focus on the input
  pinInput.focus();
}

// Auto-hide PIN after 5 seconds of inactivity
let pinHideTimeout = null;

function resetPinHideTimer() {
  if (pinHideTimeout) {
    clearTimeout(pinHideTimeout);
  }
  if (pinVisible) {
    pinHideTimeout = setTimeout(() => {
      if (pinVisible) {
        togglePinVisibility();
      }
    }, 5000); // Hide after 5 seconds
  }
}
// ==================== CUSTOMER FUNCTIONS ====================

async function fetchCustomerByPhone(phone) {
  try {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('phone', phone)
      .maybeSingle();
    
    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Error fetching customer:', err);
    return null;
  }
}

async function saveCustomer(customerData) {
  try {
    // ✅ Ensure points is a number
    const points = parseInt(customerData.points) || 0;
    
    console.log('💾 Saving customer:', {
      phone: customerData.phone,
      name: customerData.name,
      points: points
    });
    
    const { data, error } = await supabase
      .from('customers')
      .upsert([{
        phone: customerData.phone,
        name: customerData.name || '',
        email: customerData.email || '',
        birthday: customerData.birthday || null,
        points: points
      }], { onConflict: 'phone' })
      .select()
      .single();
    
    if (error) {
      console.error('❌ Error saving customer:', error);
      throw error;
    }
    
    console.log('✅ Customer saved:', data);
    return data;
  } catch (err) {
    console.error('Error saving customer:', err);
    return null;
  }
}

function updateCustomerDisplay() {
  const display = document.getElementById('customerInfoDisplay');
  if (!display) return;
  
  if (selectedCustomer) {
    display.innerHTML = `
      <div class="customer-info">
        <div class="customer-name">👤 ${escapeHtml(selectedCustomer.name || 'Customer')} (${escapeHtml(selectedCustomer.phone)})</div>
        <div class="customer-points">⭐ Points: ${selectedCustomer.points || 0}</div>
        <button id="removeCustomerBtn" class="cart-header-btn" style="font-size:0.7rem; padding:2px 10px;">Remove</button>
      </div>
    `;
    display.style.display = 'block';
    
    const removeBtn = document.getElementById('removeCustomerBtn');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        selectedCustomer = null;
        window.selectedCustomer = null;
        try {
          sessionStorage.removeItem('selectedCustomer');
        } catch(e) {}
        updateCustomerDisplay();
        console.log('👤 Customer removed');
      });
    }
  } else {
    display.style.display = 'none';
  }
}

function showCustomerModal() {
  document.getElementById('customerStep1').style.display = 'block';
  document.getElementById('customerStep2').style.display = 'none';
  document.getElementById('customerPhone').value = '';
  document.getElementById('customerPhone2').value = '';
  document.getElementById('customerName').value = '';
  document.getElementById('customerEmail').value = '';
  document.getElementById('customerBirthday').value = '';
  document.getElementById('customerPoints').value = '';
  document.getElementById('customerError').style.display = 'none';
  document.getElementById('customerModal').style.display = 'flex';
}

function formatPhoneNumber(raw) {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('60')) {
    digits = '+' + digits;
  } else if (digits.startsWith('0')) {
    digits = '+60' + digits.substring(1);
  } else if (!digits.startsWith('+')) {
    digits = '+60' + digits;
  }
  return digits;
}

async function findCustomer() {
  let phone = document.getElementById('customerPhone').value.trim();
  if (!phone) {
    showCustomerError('Please enter a phone number');
    return;
  }
  phone = formatPhoneNumber(phone);
  showLoading('Searching customer...');
  const customer = await fetchCustomerByPhone(phone);
  hideLoading();
  if (customer) {
    // ✅ Ensure points is a number
    customer.points = parseInt(customer.points) || 0;
    
    console.log('✅ Customer found:', {
      id: customer.id,
      name: customer.name,
      phone: customer.phone,
      points: customer.points
    });
    
    // ✅ Set BOTH the global and local variables
    window.selectedCustomer = customer;
    selectedCustomer = customer;
    
    // ✅ Also store in sessionStorage for persistence
    try {
      sessionStorage.setItem('selectedCustomer', JSON.stringify(customer));
    } catch(e) {
      console.warn('Could not save to sessionStorage:', e);
    }
    
    document.getElementById('customerStep1').style.display = 'none';
    document.getElementById('customerStep2').style.display = 'block';
    document.getElementById('customerPhone2').value = customer.phone;
    document.getElementById('customerName').value = customer.name || '';
    document.getElementById('customerEmail').value = customer.email || '';
    let birthdayValue = '';
    if (customer.birthday) {
      if (customer.birthday.includes('T')) birthdayValue = customer.birthday.split('T')[0];
      else birthdayValue = customer.birthday;
    }
    document.getElementById('customerBirthday').value = birthdayValue;
    document.getElementById('customerPoints').value = customer.points || 0;
    updateCustomerDisplay();
    
    console.log('✅ selectedCustomer set to:', selectedCustomer);
    console.log('✅ window.selectedCustomer set to:', window.selectedCustomer);
    
    await showAlertModal('Customer Found', `Customer ${customer.name || 'found'} with ${customer.points || 0} points.`);
  } else {
    document.getElementById('customerStep1').style.display = 'none';
    document.getElementById('customerStep2').style.display = 'block';
    document.getElementById('customerPhone2').value = phone;
    document.getElementById('customerPoints').value = '0';
    selectedCustomer = null;
    window.selectedCustomer = null;
    try {
      sessionStorage.removeItem('selectedCustomer');
    } catch(e) {}
    showCustomerError('Customer not found. Fill in details and click Save to create new customer.');
  }
}

async function saveCustomerFromModal() {
  const phone = document.getElementById('customerPhone2').value.trim();
  if (!phone) {
    showCustomerError('Phone number is required');
    return;
  }
  const name = document.getElementById('customerName').value.trim();
  const email = document.getElementById('customerEmail').value.trim();
  const birthday = document.getElementById('customerBirthday').value;
  const points = parseInt(document.getElementById('customerPoints').value) || 0;
  showLoading('Saving customer...');
  const customer = await saveCustomer({ phone, name, email, birthday, points });
  hideLoading();
  if (customer) {
    // ✅ Set BOTH the global and local variables
    window.selectedCustomer = customer;
    selectedCustomer = customer;
    
    // ✅ Store in sessionStorage for persistence
    try {
      sessionStorage.setItem('selectedCustomer', JSON.stringify(customer));
    } catch(e) {
      console.warn('Could not save to sessionStorage:', e);
    }
    
    updateCustomerDisplay();
    document.getElementById('customerModal').style.display = 'none';
    console.log('✅ Customer saved and selected:', selectedCustomer);
    await showAlertModal('Success', `Customer ${customer.name || 'saved'} successfully.`);
  } else {
    showCustomerError('Failed to save customer. Check connection.');
  }
}
// ==================== RESTORE CUSTOMER FROM SESSION ====================

function restoreCustomerFromSession() {
  try {
    const saved = sessionStorage.getItem('selectedCustomer');
    if (saved) {
      const customer = JSON.parse(saved);
      console.log('🔄 Restored customer from session:', customer);
      window.selectedCustomer = customer;
      selectedCustomer = customer;
      updateCustomerDisplay();
      return true;
    }
  } catch(e) {
    console.warn('Could not restore customer from session:', e);
  }
  return false;
}

// ✅ Call it immediately after defining the function
restoreCustomerFromSession();
function showCustomerError(msg) {
  const errorDiv = document.getElementById('customerError');
  errorDiv.innerText = msg;
  errorDiv.style.display = 'block';
}

// ==================== PROMO FUNCTIONS ====================

function showSpecialPromoModal() {
  document.getElementById('specialPromoModal').style.display = 'flex';
  document.getElementById('promoMessage').style.display = 'none';
  const pctInput = document.getElementById('customPercentPromoValue');
  if (pctInput) pctInput.value = customPercentDiscount > 0 ? String(customPercentDiscount) : '';
  const rmInput = document.getElementById('customPromoValue');
  if (rmInput) rmInput.value = customDiscount > 0 ? String(customDiscount) : '';
}

function applyCustomPercentDiscount() {
  const promoMsg = document.getElementById('promoMessage');
  const pctInput = document.getElementById('customPercentPromoValue');
  const raw = String(pctInput ? pctInput.value : '').trim();
  const value = parseFloat(raw);
  if (isNaN(value) || value < 0 || value > 100) {
    if (promoMsg) {
      promoMsg.innerText = 'Please enter a valid percentage between 0 and 100.';
      promoMsg.style.display = 'block';
    }
    return;
  }
  if (value > 0 && cart.length === 0) {
    if (promoMsg) {
      promoMsg.innerText = 'Please add items to cart before applying a percentage discount.';
      promoMsg.style.display = 'block';
    }
    return;
  }
  customPercentDiscount = Math.round(value * 100) / 100;
  updateCartUI();
  document.getElementById('specialPromoModal').style.display = 'none';
}

function applyCustomDiscount() {
  const promoMsg = document.getElementById('promoMessage');
  const value = parseFloat(document.getElementById('customPromoValue').value);
  if (isNaN(value) || value < 0) {
    if (promoMsg) {
      promoMsg.innerText = 'Please enter a valid discount amount.';
      promoMsg.style.display = 'block';
    }
    return;
  }
  customDiscount = value;
  updateCartUI();
  document.getElementById('specialPromoModal').style.display = 'none';
}

function applyStaffDiscount() {
  if (cart.length === 0) {
    showAlertModal('Empty Cart', 'No items to apply staff discount.');
    return;
  }
  staffDiscountActive = true;
  updateCartUI();
  document.getElementById('specialPromoModal').style.display = 'none';
}

function showClaimPrizeModal() {
  document.getElementById('claimStep1').style.display = 'block';
  document.getElementById('claimStep2').style.display = 'none';
  document.getElementById('claimError').style.display = 'none';
  document.getElementById('claimReceiptInput').value = '';
  document.getElementById('claimPrizeModal').style.display = 'flex';
}

function showClaimError(msg, isHtml = false) {
  const errorDiv = document.getElementById('claimError');
  if (isHtml) {
    errorDiv.innerHTML = msg;
  } else {
    errorDiv.innerText = msg;
  }
  errorDiv.style.display = 'block';
}

async function checkReceiptForClaim() {
  const receipt = document.getElementById('claimReceiptInput').value.trim();
  if (!receipt) {
    showClaimError('Please enter a receipt number.');
    return;
  }
  
  console.log('🔍 Checking receipt for claim:', receipt);
  
  try {
    const { data, error } = await supabase
      .from('lucky_draw_prizes')
      .select('*')
      .eq('receipt', receipt)
      .maybeSingle();
    
    if (error) {
      console.error('Error checking receipt:', error);
      showClaimError('Error checking receipt. Please try again.');
      return;
    }
    
    if (!data) {
      showClaimError('Receipt not found in lucky draw.');
      return;
    }
    
    console.log('📋 Found lucky draw entry:', data);
    
    // ✅ Check if already claimed - ONE TIME USE
    if (data.claimed === true) {
      showClaimError('❌ This prize has already been claimed and cannot be used again.');
      return;
    }
    
    // ✅ Check if expired (30 days)
    const createdDate = new Date(data.created_at);
    const today = new Date();
    const diffDays = Math.floor((today - createdDate) / (1000 * 60 * 60 * 24));
    
    if (diffDays > 30) {
      showClaimError(`❌ This prize has expired (${diffDays} days ago). Valid for 30 days only.`);
      return;
    }
    
    // Store the receipt data for later use
    window.pendingClaimReceipt = data;
    window.pendingPrizeValue = parseFloat(data.discount_value) || 38;
    window.pendingPrizeLabel = data.prize_label || 'RM 38 FREE GIFT';
    
    console.log('✅ Prize ready to claim:', {
      receipt: receipt,
      value: window.pendingPrizeValue,
      label: window.pendingPrizeLabel
    });
    
    document.getElementById('claimStep1').style.display = 'none';
    document.getElementById('claimStep2').style.display = 'block';
    document.getElementById('validReceiptId').innerText = receipt;
    
    const prizeSelect = document.getElementById('prizeSelect');
    prizeSelect.innerHTML = `<option value="${window.pendingPrizeValue}">${window.pendingPrizeLabel} - RM ${window.pendingPrizeValue}</option>`;
    
  } catch (err) {
    console.error('Connection error:', err);
    showClaimError('Connection error. Please try again.');
  }
}
async function isPrizeAlreadyClaimed(receiptNumber) {
  try {
    const { data, error } = await supabase
      .from('lucky_draw_prizes')
      .select('claimed, claimed_at')
      .eq('receipt', receiptNumber)
      .maybeSingle();
    
    if (error) {
      console.error('Error checking prize status:', error);
      return false;
    }
    
    return data ? data.claimed === true : false;
  } catch (err) {
    console.error('Error checking prize status:', err);
    return false;
  }
}
function applyPrizeToCart() {
  if (!window.pendingClaimReceipt) {
    console.error('❌ No pending claim receipt found');
    showClaimError('No prize to claim. Please try again.');
    return;
  }
  
  const prizeValue = window.pendingPrizeValue || 38;
  const prizeText = window.pendingPrizeLabel || `RM ${prizeValue} FREE GIFT`;
  const receiptNumber = window.pendingClaimReceipt.receipt;

  console.log('🎁 Applying prize to cart:', {
    receipt: receiptNumber,
    prizeValue: prizeValue,
    prizeText: prizeText
  });

  // ✅ Store the prize info - will be claimed after checkout
  pendingPrize = { 
    receipt: receiptNumber, 
    value: prizeValue, 
    name: prizeText,
    claimed: false  // Will be marked after successful checkout
  };
  
  // ✅ Store in global variable for completeCheckout
  window._pendingPrize = pendingPrize;
  
  discountAmount = prizeValue;
  claimedReceiptInfo = pendingPrize;
  updateCartUI();

  showAlertModal('Prize Applied', `✅ Discount of RM ${prizeValue.toFixed(2)} has been applied to this sale.\n\nThe prize will be claimed after checkout.`);
  document.getElementById('claimPrizeModal').style.display = 'none';
}

async function claimPrizeAfterSale(receipt, prizeValue, finalTotal) {
  console.log('========================================');
  console.log('🎯 CLAIM PRIZE FUNCTION CALLED!');
  console.log('📋 Receipt to claim:', receipt);
  console.log('📋 Prize Value:', prizeValue);
  console.log('📋 Final Total:', finalTotal);
  console.log('========================================');
  
  // ✅ Check if the receipt exists
  const { data: existing, error: checkError } = await supabase
    .from('lucky_draw_prizes')
    .select('*')
    .eq('receipt', receipt)
    .maybeSingle();
  
  if (checkError) {
    console.error('❌ Error checking prize:', checkError);
    return false;
  }
  
  if (!existing) {
    console.error('❌ NO PRIZE FOUND for receipt:', receipt);
    console.log('🔍 Receipt from pendingPrize:', receipt);
    console.log('🔍 Tip: Check if the receipt number matches exactly');
    return false;
  }
  
  console.log('📋 Found prize:', {
    id: existing.id,
    receipt: existing.receipt,
    prize: existing.prize_label,
    store: existing.store,
    claimed: existing.claimed
  });
  
  // ✅ If already claimed, return true
  if (existing.claimed === true) {
    console.log('⚠️ Prize already claimed!');
    return true;
  }
  
  // ✅ UPDATE the prize
  console.log('🔄 UPDATING prize to claimed=true...');
  
  const { data, error } = await supabase
    .from('lucky_draw_prizes')
    .update({ 
      claimed: true, 
      claimed_at: new Date().toISOString()
    })
    .eq('receipt', receipt)
    .select();
  
  if (error) {
    console.error('❌ UPDATE ERROR:', error);
    console.error('❌ Error details:', error.message);
    return false;
  }
  
  console.log('✅ UPDATE SUCCESSFUL!');
  console.log('📋 Updated data:', data);
  console.log('========================================');
  return true;
}

// ==================== TELEGRAM FUNCTIONS ====================

function formatTelegramMessageWithHeader(message, storeName = null) {
  const trimmed = String(message || '').trim();
  const body = storeName ? `🏪 ${storeName}\n${trimmed}` : trimmed;
  if (/^(<b>\s*)?ASF(\s*<\/b>)?\b/i.test(trimmed)) {
    return body;
  }
  return `<b>ASF</b>\n${body}`;
}

async function sendTelegramMessage(message) {
  if (!telegramAccounts) return false;

  const finalMessage = formatTelegramMessageWithHeader(message);
  const lines = telegramAccounts.split('\n').filter(line => line.trim());
  const results = await Promise.all(lines.map(async (line) => {
    const [token, chatId] = line.split(',').map(s => s.trim());
    if (!token || !chatId) return false;
    try {
      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: finalMessage,
          parse_mode: 'HTML'
        })
      });
      const result = await response.json();
      return result.ok;
    } catch (err) {
      console.error(`Telegram send failed for ${token}:`, err);
      return false;
    }
  }));
  return results.some(success => success);
}

function showTelegramModal() {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  document.getElementById('telegramAccounts').value = telegramAccounts;
  document.getElementById('telegramStatus').innerHTML = '';
  document.getElementById('telegramModal').style.display = 'flex';
}

async function saveTelegramSettings() {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  const accountsRaw = document.getElementById('telegramAccounts').value.trim();
  if (!accountsRaw) {
    document.getElementById('telegramStatus').innerHTML = '❌ Please enter at least one Telegram account (token,chatId).';
    return;
  }

  const lines = accountsRaw.split('\n').filter(line => line.trim());
  const results = [];

  document.getElementById('telegramStatus').innerHTML = '⏳ Testing all accounts...';
  document.getElementById('telegramStatus').style.color = '#2c7a4b';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const [token, chatId] = line.split(',').map(s => s.trim());
    if (!token || !chatId) {
      results.push(`❌ Line ${i+1}: Invalid format (must be token,chatId)`);
      continue;
    }

    const testUrl = `https://api.telegram.org/bot${token}/sendMessage`;
    try {
      const response = await fetch(testUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: formatTelegramMessageWithHeader('📱 Out-of-stock alert test from POS system.'),
          parse_mode: 'HTML'
        })
      });
      const result = await response.json();
      if (result.ok) {
        results.push(`✅ Account ${i+1}: Sent to ${chatId}`);
      } else {
        results.push(`❌ Account ${i+1}: ${result.description}`);
      }
    } catch (err) {
      results.push(`❌ Account ${i+1}: Connection failed – ${err.message}`);
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }

  const allFailed = results.every(r => r.startsWith('❌'));
  if (allFailed) {
    document.getElementById('telegramStatus').innerHTML = results.join('<br>');
    document.getElementById('telegramStatus').style.color = '#ef4444';
    return;
  }

  telegramAccounts = accountsRaw;
  localStorage.setItem('telegramAccounts', accountsRaw);
  document.getElementById('telegramStatus').innerHTML = results.join('<br>') + '<br>✅ Settings saved.';
  document.getElementById('telegramStatus').style.color = '#2c7a4b';
  setTimeout(() => document.getElementById('telegramModal').style.display = 'none', 3000);
}

// ==================== WHATSAPP ALERTS (DIRECT QR LINK + CALLMEBOT) ====================

function parseWhatsAppAccountsText(raw) {
  const lines = String(raw || '').split(/\r?\n|;/).map(l => l.trim()).filter(Boolean);
  const out = [];
  for (const line of lines) {
    const [rawPhone, rawKey] = line.split(',');
    const phone = String(rawPhone || '').replace(/[^\d]/g, '').trim();
    const apikey = String(rawKey || '').trim();
    if (/^\d{7,16}$/.test(phone) && /^[A-Za-z0-9_-]{3,64}$/.test(apikey)) {
      out.push({ phone, apikey });
    }
  }
  return out;
}

function formatWhatsAppMessageWithHeader(message, storeName = null) {
  const raw = String(message || '')
    .replace(/<\/?b>/gi, '*')
    .replace(/<[^>]+>/g, '')
    .trim();
  if (/^\*?ASF\b/i.test(raw)) return raw;
  const cleanStore = storeName ? String(storeName).trim() : '';
  return cleanStore ? `*ASF · ${cleanStore}*\n${raw}` : `*ASF*\n${raw}`;
}

function getApiBaseUrl() {
  const loc = window.location;
  if (loc.protocol === 'file:') {
    return 'http://localhost:3000';
  }
  return '';
}

function getWhatsAppEdgeFunctionUrl() {
  const raw = String(whatsappEdgeFnUrl || DEFAULT_WHATSAPP_EDGE_FN_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  if (/^https:\/\//i.test(raw) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(raw)) {
    return raw;
  }
  return '';
}

function buildSupabaseEdgeHeaders() {
  return {
    'Content-Type': 'application/json',
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`
  };
}

async function callWhatsAppEdgeFunction(body) {
  const url = getWhatsAppEdgeFunctionUrl();
  if (!url) {
    return { ok: false, notConfigured: true, error: 'Supabase Edge Function URL is invalid.' };
  }
  const response = await fetch(url, {
    method: 'POST',
    headers: buildSupabaseEdgeHeaders(),
    body: JSON.stringify(body)
  });
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(`Edge Function returned HTTP ${response.status} (deploy whatsapp-alert first).`);
  }
  const data = await response.json();
  if (!response.ok && !data?.error) {
    data.error = `HTTP ${response.status}`;
  }
  return data;
}

async function sendWhatsAppMessage(message, storeName = null) {
  const text = formatWhatsAppMessageWithHeader(message, storeName);
  const localText = String(whatsappAccounts || '').trim();
  const groupOrChatId = String(whatsappGroupChatId || '').trim();

  // 1) Primary: GREEN-API via Supabase Edge Function (works from standalone HTML, GitHub Pages, mobile, 24/7)
  const edgeUrl = getWhatsAppEdgeFunctionUrl();
  if (edgeUrl) {
    try {
      const edgePayload = { action: 'send', message: text };
      if (groupOrChatId) edgePayload.chatId = groupOrChatId;
      const edgeData = await callWhatsAppEdgeFunction(edgePayload);
      if (edgeData?.ok) {
        return edgeData;
      }
      // If Edge Function is explicitly deployed & responded with a configuration/target error, remember it
      if (edgeData && edgeData.configured !== false && !edgeData.skipped && Array.isArray(edgeData.results) && edgeData.results.length > 0) {
        return edgeData;
      }
    } catch (edgeErr) {
      console.warn('Supabase Edge Function whatsapp-alert unavailable — checking fallbacks:', edgeErr);
    }
  }

  // 2) Secondary: Local / hosted Node server.ts (Baileys QR or server-side CallMeBot)
  const payload = {
    message: text,
    accountsText: localText
  };
  if (String(whatsappDirectPhones || '').trim()) {
    payload.directPhones = whatsappDirectPhones;
  }
  try {
    const baseUrl = getApiBaseUrl();
    const response = await fetch(`${baseUrl}/api/whatsapp/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.includes('application/json')) {
      throw new Error('Backend API server not running (standalone mode).');
    }
    return await response.json();
  } catch (err) {
    // 3) Optional CallMeBot direct browser fallback (only if user actually entered phone,apikey)
    const phoneList = parseWhatsAppAccountsText(localText);
    if (phoneList.length > 0) {
      const results = [];
      const encodedMsg = encodeURIComponent(text);
      for (const acc of phoneList) {
        try {
          const url = `https://api.callmebot.com/whatsapp.php?phone=${acc.phone}&text=${encodedMsg}&apikey=${acc.apikey}`;
          await fetch(url, { method: 'GET', mode: 'no-cors' });
          results.push({ maskedPhone: acc.phone, ok: true, detail: 'Sent via CallMeBot', channel: 'callmebot' });
        } catch (cmbErr) {
          results.push({ maskedPhone: acc.phone, ok: false, detail: cmbErr?.message || 'CallMeBot failed', channel: 'callmebot' });
        }
      }
      const sentCount = results.filter(r => r.ok).length;
      return { ok: sentCount > 0, sentCount, results };
    }

    return {
      ok: false,
      skipped: true,
      sentCount: 0,
      results: [],
      error: 'Deploy the Supabase Edge Function (whatsapp-alert) with your GREEN-API secrets to send WhatsApp alerts from standalone HTML.'
    };
  }
}

function stopWhatsAppStatusPolling() {
  if (whatsappStatusPollTimer) {
    clearInterval(whatsappStatusPollTimer);
    whatsappStatusPollTimer = null;
  }
}

function closeWhatsAppModal() {
  stopWhatsAppStatusPolling();
  const modal = document.getElementById('whatsappModal');
  if (modal) modal.style.display = 'none';
}

function renderWhatsAppStatusUI(data) {
  const badge = document.getElementById('waDirectStatusBadge');
  const qrBox = document.getElementById('whatsappQrBox');
  const qrImg = document.getElementById('whatsappQrImg');
  const connectBtn = document.getElementById('connectWhatsAppQrBtn');
  const disconnectBtn = document.getElementById('disconnectWhatsAppBtn');
  const infoEl = document.getElementById('whatsappServerSyncInfo');
  const statusEl = document.getElementById('whatsappStatus');
  const directInput = document.getElementById('whatsappDirectPhones');

  const direct = data?.direct || {};
  const state = direct.state || 'disconnected';

  if (directInput && !directInput.value && Array.isArray(direct.directPhones) && direct.directPhones.length > 0) {
    const joined = direct.directPhones.join('\n');
    directInput.value = joined;
    whatsappDirectPhones = joined;
    localStorage.setItem('whatsappDirectPhones', joined);
  }

  if (badge) {
    if (state === 'connected') {
      badge.textContent = `✅ Connected (${direct.maskedConnectedPhone || 'Linked'})`;
      badge.style.background = '#dcfce7';
      badge.style.color = '#166534';
    } else if (state === 'qr') {
      badge.textContent = '📷 Scan QR Code';
      badge.style.background = '#fef3c7';
      badge.style.color = '#92400e';
    } else if (state === 'connecting') {
      badge.textContent = '⏳ Connecting...';
      badge.style.background = '#dbeafe';
      badge.style.color = '#1d4ed8';
    } else {
      badge.textContent = 'Not Connected';
      badge.style.background = '#f1f5f9';
      badge.style.color = '#475569';
    }
  }

  if (qrBox && qrImg) {
    if (state === 'qr' && direct.qrDataUrl) {
      qrImg.src = direct.qrDataUrl;
      qrBox.style.display = 'block';
    } else {
      qrBox.style.display = 'none';
    }
  }

  if (connectBtn) {
    if (state === 'connected') {
      connectBtn.style.display = 'none';
    } else {
      connectBtn.style.display = 'inline-flex';
      connectBtn.textContent = state === 'qr' ? '🔄 New QR Code' : '📷 Connect WhatsApp (QR)';
    }
  }

  if (disconnectBtn) {
    disconnectBtn.style.display = (state === 'connected' || state === 'qr' || state === 'connecting') ? 'inline-flex' : 'none';
  }

  if (direct.lastError && statusEl && !statusEl.textContent.trim()) {
    statusEl.style.color = '#b45309';
    statusEl.textContent = direct.lastError;
  }

  if (infoEl) {
    const parts = [];
    if (state === 'connected') {
      const targets = (direct.maskedDirectPhones && direct.maskedDirectPhones.length > 0)
        ? direct.maskedDirectPhones.join(', ')
        : `${direct.maskedConnectedPhone || 'your linked WhatsApp'} (self)`;
      parts.push(`✅ Linked WhatsApp active → notifies: ${targets}`);
    }
    if (data?.callmebot?.configured) {
      parts.push(`🤖 CallMeBot backup active (${data.callmebot.count})`);
    }
    infoEl.textContent = parts.length > 0
      ? `${parts.join(' · ')} — all POS devices auto-send on low stock.`
      : 'ℹ️ Click "Connect WhatsApp (QR)" above and scan with your phone.';
  }

  if (state === 'connected') {
    stopWhatsAppStatusPolling();
  }
}

async function refreshWhatsAppServerStatus() {
  try {
    const baseUrl = getApiBaseUrl();
    const res = await fetch(`${baseUrl}/api/whatsapp/status`);
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) return null;
    const data = await res.json();
    renderWhatsAppStatusUI(data);
    return data;
  } catch (e) {
    return null;
  }
}

async function connectWhatsAppQr() {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  const connectBtn = document.getElementById('connectWhatsAppQrBtn');
  const statusEl = document.getElementById('whatsappStatus');
  if (connectBtn) {
    connectBtn.disabled = true;
    connectBtn.textContent = '⏳ Generating QR...';
  }
  if (statusEl) {
    statusEl.style.color = '#1d4ed8';
    statusEl.textContent = '⏳ Generating WhatsApp QR code...';
  }

  try {
    const baseUrl = getApiBaseUrl();
    const res = await fetch(`${baseUrl}/api/whatsapp/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fresh: true })
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error('Backend server not running (static hosting mode).');
    }
    const data = await res.json();
    renderWhatsAppStatusUI(data);

    if (data?.direct?.state === 'qr') {
      if (statusEl) {
        statusEl.style.color = '#166534';
        statusEl.textContent = '📷 Scan the QR code using WhatsApp → Linked Devices → Link a Device.';
      }
      stopWhatsAppStatusPolling();
      whatsappStatusPollTimer = setInterval(async () => {
        const modal = document.getElementById('whatsappModal');
        if (!modal || modal.style.display === 'none') {
          stopWhatsAppStatusPolling();
          return;
        }
        const latest = await refreshWhatsAppServerStatus();
        if (latest?.direct?.state === 'connected' && statusEl) {
          statusEl.style.color = '#166534';
          statusEl.textContent = '✅ WhatsApp linked! Click "Save & Test" below to send a test alert.';
        }
      }, 2000);
    } else if (data?.direct?.state === 'connected' && statusEl) {
      statusEl.style.color = '#166534';
      statusEl.textContent = '✅ WhatsApp is connected!';
    } else if (statusEl) {
      statusEl.style.color = '#b45309';
      statusEl.textContent = data?.direct?.lastError || 'Still waiting for QR... click Connect WhatsApp (QR) again in a moment.';
    }
  } catch (err) {
    if (statusEl) {
      statusEl.style.color = '#ef4444';
      if (window.location.protocol === 'file:') {
        statusEl.innerHTML = `❌ <strong>Standalone HTML file:// detected</strong>.<br>Automated WhatsApp linking requires the Node backend server.<br>Please open your terminal and run: <code>npm run dev</code> or <code>npm start</code>, then open the app via <code>http://localhost:3000</code>.`;
      } else {
        statusEl.textContent = `❌ Could not reach server: ${err?.message || 'Error'}. Make sure server.ts is running.`;
      }
    }
  } finally {
    if (connectBtn) connectBtn.disabled = false;
  }
}

async function disconnectWhatsAppLink() {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  const statusEl = document.getElementById('whatsappStatus');
  stopWhatsAppStatusPolling();
  try {
    const baseUrl = getApiBaseUrl();
    const res = await fetch(`${baseUrl}/api/whatsapp/disconnect`, { method: 'POST' });
    const data = await res.json();
    renderWhatsAppStatusUI(data);
    if (statusEl) {
      statusEl.style.color = '#64748b';
      statusEl.textContent = 'WhatsApp unlinked.';
    }
  } catch (e) {}
}

function updateWhatsAppBadgeUI(label, bg, color) {
  const badge = document.getElementById('waDirectStatusBadge');
  if (!badge) return;
  badge.textContent = label;
  badge.style.background = bg;
  badge.style.color = color;
}

async function checkWhatsAppEdgeStatus(showFeedback = false) {
  const urlInput = document.getElementById('whatsappEdgeFnUrl');
  const statusEl = document.getElementById('whatsappStatus');
  const infoEl = document.getElementById('whatsappServerSyncInfo');
  if (urlInput && urlInput.value.trim()) {
    whatsappEdgeFnUrl = urlInput.value.trim();
  }
  const edgeUrl = getWhatsAppEdgeFunctionUrl();
  if (!edgeUrl) {
    updateWhatsAppBadgeUI('Not Configured', '#f1f5f9', '#475569');
    if (showFeedback && statusEl) {
      statusEl.style.color = '#ef4444';
      statusEl.textContent = '❌ Enter a valid HTTPS Supabase Edge Function URL.';
    }
    return null;
  }

  if (showFeedback && statusEl) {
    statusEl.style.color = '#1d4ed8';
    statusEl.textContent = '⏳ Checking GREEN-API connection via Supabase...';
  }

  try {
    const data = await callWhatsAppEdgeFunction({ action: 'status' });
    if (data?.ok) {
      updateWhatsAppBadgeUI('✅ Cloud Connected', '#dcfce7', '#166534');
      if (infoEl) {
        const targets = whatsappGroupChatId
          ? whatsappGroupChatId
          : (Array.isArray(data.maskedDefaultChatIds) && data.maskedDefaultChatIds.length > 0
            ? data.maskedDefaultChatIds.join(', ')
            : 'no target group/phone set yet');
        infoEl.textContent = `☁️ GREEN-API active (24/7 cloud) → ${targets}`;
      }
      if (showFeedback && statusEl) {
        statusEl.style.color = '#166534';
        statusEl.textContent = '✅ Connected! GREEN-API is authorized and ready to send from standalone HTML.';
      }
    } else if (data?.configured === false) {
      updateWhatsAppBadgeUI('Secrets Missing', '#fef3c7', '#92400e');
      if (showFeedback && statusEl) {
        statusEl.style.color = '#b45309';
        statusEl.textContent = `⚠️ ${data.error || 'Add GREEN_API_INSTANCE_ID and GREEN_API_TOKEN in Supabase Secrets.'}`;
      }
    } else {
      updateWhatsAppBadgeUI(data?.stateInstance ? `State: ${data.stateInstance}` : 'Not Authorized', '#fef3c7', '#92400e');
      if (showFeedback && statusEl) {
        statusEl.style.color = '#b45309';
        statusEl.textContent = `⚠️ ${data?.detail || data?.error || 'Scan the QR code in your green-api.com console first.'}`;
      }
    }
    return data;
  } catch (err) {
    updateWhatsAppBadgeUI('Setup Needed', '#f1f5f9', '#475569');
    if (infoEl && !infoEl.textContent.trim()) {
      infoEl.textContent = 'ℹ️ Deploy supabase/functions/whatsapp-alert/index.ts to Supabase to enable 24/7 free WhatsApp group alerts.';
    }
    if (showFeedback && statusEl) {
      statusEl.style.color = '#b45309';
      statusEl.textContent = `⚠️ Could not reach Edge Function: ${err?.message || 'Not deployed yet.'}`;
    }
    return null;
  }
}

async function loadGreenApiGroups() {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  const urlInput = document.getElementById('whatsappEdgeFnUrl');
  const groupInput = document.getElementById('whatsappGroupChatId');
  const box = document.getElementById('whatsappGroupListBox');
  const listEl = document.getElementById('whatsappGroupList');
  const statusEl = document.getElementById('whatsappStatus');
  const btn = document.getElementById('listGreenApiGroupsBtn');

  if (urlInput && urlInput.value.trim()) {
    whatsappEdgeFnUrl = urlInput.value.trim();
  }
  if (btn) btn.disabled = true;
  if (statusEl) {
    statusEl.style.color = '#1d4ed8';
    statusEl.textContent = '⏳ Loading WhatsApp groups from GREEN-API...';
  }

  try {
    const data = await callWhatsAppEdgeFunction({ action: 'list_groups' });
    if (!data?.ok) {
      if (statusEl) {
        statusEl.style.color = '#ef4444';
        statusEl.textContent = `❌ ${data?.error || 'Could not load groups. Check Edge Function & GREEN-API secrets.'}`;
      }
      if (box) box.style.display = 'none';
      return;
    }
    const groups = Array.isArray(data.groups) ? data.groups : [];
    if (groups.length === 0) {
      if (box) box.style.display = 'none';
      if (statusEl) {
        statusEl.style.color = '#b45309';
        statusEl.textContent = data.detail || 'No groups found yet. Send 1 message in your WhatsApp group and try again.';
      }
      return;
    }
    if (listEl) {
      listEl.innerHTML = groups.map(g => `
        <button type="button" class="modal-btn" data-group-id="${escapeHtml(g.id)}" style="text-align:left; background:#f0fdf4; border:1px solid #86efac; color:#14532d; padding:8px 10px; font-size:0.82rem; display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span style="font-weight:700;">👥 ${escapeHtml(g.name)}</span>
          <code style="font-size:0.72rem; color:#15803d;">${escapeHtml(g.id)}</code>
        </button>
      `).join('');
      listEl.querySelectorAll('button[data-group-id]').forEach(gBtn => {
        gBtn.addEventListener('click', () => {
          const pickedId = gBtn.getAttribute('data-group-id') || '';
          if (groupInput) groupInput.value = pickedId;
          whatsappGroupChatId = pickedId;
          localStorage.setItem('whatsappGroupChatId', pickedId);
          if (statusEl) {
            statusEl.style.color = '#166534';
            statusEl.textContent = `✅ Selected group ${pickedId}. Click "Save & Test" to send a test message!`;
          }
        });
      });
    }
    if (box) box.style.display = 'block';
    if (statusEl) {
      statusEl.style.color = '#166534';
      statusEl.textContent = `✅ Found ${groups.length} group(s). Tap one above to select it.`;
    }
  } catch (err) {
    if (box) box.style.display = 'none';
    if (statusEl) {
      statusEl.style.color = '#ef4444';
      statusEl.textContent = `❌ ${err?.message || 'Could not reach Supabase Edge Function.'}`;
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

function showWhatsAppModal() {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  const edgeUrlInput = document.getElementById('whatsappEdgeFnUrl');
  const groupInput = document.getElementById('whatsappGroupChatId');
  const accountsInput = document.getElementById('whatsappAccounts');
  const directInput = document.getElementById('whatsappDirectPhones');
  const groupBox = document.getElementById('whatsappGroupListBox');
  const statusEl = document.getElementById('whatsappStatus');
  if (edgeUrlInput) edgeUrlInput.value = whatsappEdgeFnUrl || DEFAULT_WHATSAPP_EDGE_FN_URL;
  if (groupInput) groupInput.value = whatsappGroupChatId || '';
  if (accountsInput) accountsInput.value = whatsappAccounts || '';
  if (directInput) directInput.value = whatsappDirectPhones || '';
  if (groupBox) groupBox.style.display = 'none';
  if (statusEl) statusEl.innerHTML = '';
  document.getElementById('whatsappModal').style.display = 'flex';
  checkWhatsAppEdgeStatus(false).then(edgeData => {
    if (edgeData?.ok) return;
    refreshWhatsAppServerStatus().then(data => {
      if (data?.direct?.state === 'qr' || data?.direct?.state === 'connecting') {
        stopWhatsAppStatusPolling();
        whatsappStatusPollTimer = setInterval(refreshWhatsAppServerStatus, 2000);
      }
    });
  });
}

async function saveWhatsAppSettings() {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  const edgeUrlRaw = (document.getElementById('whatsappEdgeFnUrl')?.value || '').trim();
  const groupRaw = (document.getElementById('whatsappGroupChatId')?.value || '').trim();
  const directRaw = (document.getElementById('whatsappDirectPhones')?.value || '').trim();
  const cmbRaw = (document.getElementById('whatsappAccounts')?.value || '').trim();
  const statusEl = document.getElementById('whatsappStatus');

  if (cmbRaw && parseWhatsAppAccountsText(cmbRaw).length === 0) {
    statusEl.style.color = '#ef4444';
    statusEl.textContent = '❌ Invalid CallMeBot format. Use phone,apikey per line (e.g. 60123456789,1234567).';
    return;
  }

  // Save locally immediately so standalone HTML / GitHub Pages always keep settings
  whatsappEdgeFnUrl = edgeUrlRaw || DEFAULT_WHATSAPP_EDGE_FN_URL;
  whatsappGroupChatId = groupRaw;
  whatsappDirectPhones = directRaw;
  whatsappAccounts = cmbRaw;
  localStorage.setItem('whatsappEdgeFnUrl', whatsappEdgeFnUrl);
  if (groupRaw) localStorage.setItem('whatsappGroupChatId', groupRaw);
  else localStorage.removeItem('whatsappGroupChatId');
  if (directRaw) localStorage.setItem('whatsappDirectPhones', directRaw);
  else localStorage.removeItem('whatsappDirectPhones');
  if (cmbRaw) localStorage.setItem('whatsappAccounts', cmbRaw);
  else localStorage.removeItem('whatsappAccounts');

  statusEl.style.color = '#166534';
  statusEl.textContent = '⏳ Saving settings & sending test alert to WhatsApp...';

  // Best-effort sync to local Node server only if reachable (never blocks standalone HTML)
  try {
    const baseUrl = getApiBaseUrl();
    if (window.location.protocol !== 'file:') {
      const cfgRes = await fetch(`${baseUrl}/api/whatsapp/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          directPhones: directRaw,
          accountsText: cmbRaw
        })
      });
      const ct = cfgRes.headers.get('content-type') || '';
      if (cfgRes.ok && ct.includes('application/json')) {
        const cfgData = await cfgRes.json();
        if (cfgData?.ok) renderWhatsAppStatusUI(cfgData);
      }
    }
  } catch (_) {}

  const testRes = await sendWhatsAppMessage('✅ WhatsApp alerts are now connected to your POS (standalone HTML ready)!');
  const lines = (testRes?.results || []).map(r =>
    r.ok
      ? `✅ ${escapeHtml(r.maskedPhone)}: Test sent`
      : `❌ ${escapeHtml(r.maskedPhone)}: ${escapeHtml(r.detail || 'Failed')}`
  );

  if (testRes?.ok) {
    updateWhatsAppBadgeUI('✅ Cloud Connected', '#dcfce7', '#166534');
    statusEl.style.color = '#166534';
    statusEl.innerHTML = lines.join('<br>') + '<br>✅ Settings saved! Works from standalone HTML &amp; closed browsers.';
  } else if (testRes?.skipped) {
    statusEl.style.color = '#b45309';
    statusEl.textContent = `ℹ️ Settings saved. ${testRes?.error || 'Complete the 3-step GREEN-API setup above to send alerts.'}`;
  } else {
    statusEl.style.color = '#b45309';
    statusEl.innerHTML = (lines.length ? lines.join('<br>') + '<br>' : '') +
      `⚠️ ${escapeHtml(testRes?.error || 'Test send did not complete.')}`;
  }
}

async function sendLowStockSummaryToWhatsApp() {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  const statusEl = document.getElementById('whatsappStatus');
  const edgeUrlRaw = (document.getElementById('whatsappEdgeFnUrl')?.value || '').trim();
  const groupRaw = (document.getElementById('whatsappGroupChatId')?.value || '').trim();
  const directRaw = (document.getElementById('whatsappDirectPhones')?.value || '').trim();
  const cmbRaw = (document.getElementById('whatsappAccounts')?.value || '').trim();
  if (edgeUrlRaw) whatsappEdgeFnUrl = edgeUrlRaw;
  whatsappGroupChatId = groupRaw;
  whatsappDirectPhones = directRaw;
  if (cmbRaw && parseWhatsAppAccountsText(cmbRaw).length > 0) {
    whatsappAccounts = cmbRaw;
  }

  const targetStoreId = getProductBrowseStoreId ? getProductBrowseStoreId() : currentStore;
  const storeObj = (stores || []).find(s => s.store_id === targetStoreId);
  const storeLabel = storeObj ? storeObj.name : (targetStoreId || 'Store');

  const lowItems = (products || [])
    .filter(p => {
      if (!targetStoreId) return p.stock <= LOW_STOCK_THRESHOLD;
      return isProductAvailableAtStore(p, targetStoreId) && getProductStockAtStore(p, targetStoreId) <= LOW_STOCK_THRESHOLD;
    })
    .map(p => ({
      name: p.name,
      stock: targetStoreId ? getProductStockAtStore(p, targetStoreId) : p.stock
    }))
    .sort((a, b) => a.stock - b.stock);

  if (lowItems.length === 0) {
    statusEl.style.color = '#166534';
    statusEl.textContent = `✅ No low-stock items at ${storeLabel} (all > ${LOW_STOCK_THRESHOLD}).`;
    return;
  }

  const previewLines = lowItems.slice(0, 15).map(item =>
    `${item.stock <= 0 ? '❌' : '⚠️'} ${item.name}: ${item.stock} left`
  );
  if (lowItems.length > 15) {
    previewLines.push(`...and ${lowItems.length - 15} more item(s).`);
  }
  const msg = `⚠️ LOW STOCK SUMMARY (${lowItems.length} items) ⚠️\n${previewLines.join('\n')}`;

  statusEl.style.color = '#166534';
  statusEl.textContent = '⏳ Sending low-stock summary to WhatsApp...';
  const res = await sendWhatsAppMessage(msg, storeLabel);
  if (res?.ok) {
    statusEl.style.color = '#166534';
    statusEl.textContent = `✅ Sent ${lowItems.length}-item low-stock summary for ${storeLabel} to WhatsApp.`;
  } else {
    statusEl.style.color = '#ef4444';
    statusEl.textContent = `❌ ${res?.error || 'Complete the GREEN-API + Supabase Edge Function setup first.'}`;
  }
}

// ==================== STOCK ALERTS ====================

function checkNotificationSupport() {
  if (!("Notification" in window)) {
    notificationsSupported = false;
    return false;
  }
  notificationsSupported = true;
  return true;
}

async function enableStockNotifications() {
  if (!checkNotificationSupport()) {
    await showAlertModal("Not supported", "Your browser does not support desktop notifications.");
    notificationsEnabled = true;
    updateStockAlertButtonUI();
    return;
  }
  if (Notification.permission === "granted") {
    notificationsEnabled = true;
    updateStockAlertButtonUI();
    await showAlertModal("Enabled", "Stock alerts are now enabled (desktop notifications).");
  } else if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      notificationsEnabled = true;
      updateStockAlertButtonUI();
      await showAlertModal("Enabled", "Stock alerts are now enabled (desktop notifications).");
    } else {
      notificationsEnabled = true;
      updateStockAlertButtonUI();
      await showAlertModal("Permission denied", "Desktop notifications blocked. We will use in-app alerts instead.");
    }
  } else {
    notificationsEnabled = true;
    updateStockAlertButtonUI();
    await showAlertModal("Permission blocked", "Desktop notifications blocked. We will use in-app alerts instead.");
  }
}

function disableStockNotifications() {
  notificationsEnabled = false;
  updateStockAlertButtonUI();
  showAlertModal("Disabled", "Stock alerts have been disabled.");
}

function updateStockAlertButtonUI() {
  const btn = document.getElementById('sideStockAlertBtn');
  if (btn) {
    btn.textContent = notificationsEnabled ? '🔔 Stock Alerts: ON' : '🔔 Stock Alerts: OFF';
  }
}

function showOutOfStockAlert(productName) {
  showAlertModal("⚠️ Out of Stock", `${productName} is now out of stock. Please restock.`);
}

// Replace the checkAndNotifyOutOfStock function with this:

function checkAndNotifyOutOfStock(productId, productName, newStock, targetStoreId = null) {
  const effectiveStoreId = String(targetStoreId || currentStore || '').trim();
  const storeObj = stores.find(s => s.store_id === effectiveStoreId);
  const storeName = storeObj
    ? storeObj.name
    : (effectiveStoreId ? effectiveStoreId.charAt(0).toUpperCase() + effectiveStoreId.slice(1) : 'Store');
  
  const timestamp = new Date().toLocaleString();

  // Create a unique key per product per store
  const alertKey = `${productId}_${effectiveStoreId}`;

  // Check if we already sent a notification for this specific stock level
  const lastNotifiedStockKey = `last_notified_stock_${alertKey}`;
  const lastNotifiedStock = parseInt(localStorage.getItem(lastNotifiedStockKey) || '-1');

  if (newStock <= 0 && !alertedOutOfStockProducts.has(alertKey)) {
    // Only notify if the stock level changed (avoid repeated notifications)
    if (lastNotifiedStock !== 0) {
      alertedOutOfStockProducts.add(alertKey);
      localStorage.setItem(lastNotifiedStockKey, '0');
      
      const message = `❌ OUT OF STOCK ❌\n🏪 Store: ${storeName}\n📦 Product: ${productName}\n📊 Quantity: ${newStock}\n🕐 Time: ${timestamp}`;
      if (telegramAccounts) sendTelegramMessage(message, storeName);
      else sendWhatsAppMessage(message, storeName);
      
      if (notificationsEnabled && notificationsSupported && Notification.permission === "granted") {
        new Notification(`❌ Out of Stock`, { body: `${productName} is out of stock at ${storeName}.` });
      } else if (notificationsEnabled) {
        showOutOfStockAlert(`${productName} is out of stock at ${storeName}.`);
      }
    }
  } else if (newStock > 0 && newStock <= LOW_STOCK_THRESHOLD && !alertedLowStockProducts.has(alertKey)) {
    // Only notify if the stock level changed
    if (lastNotifiedStock !== newStock) {
      alertedLowStockProducts.add(alertKey);
      localStorage.setItem(lastNotifiedStockKey, String(newStock));
      
      const message = `⚠️ LOW STOCK ⚠️\n🏪 Store: ${storeName}\n📦 Product: ${productName}\n📊 Quantity left: ${newStock}\n🕐 Time: ${timestamp}`;
      if (telegramAccounts) sendTelegramMessage(message, storeName);
      else sendWhatsAppMessage(message, storeName);
      
      if (notificationsEnabled && notificationsSupported && Notification.permission === "granted") {
        new Notification(`⚠️ Low Stock`, { body: `${productName} only ${newStock} left at ${storeName}.` });
      } else if (notificationsEnabled) {
        showOutOfStockAlert(`${productName} only ${newStock} left at ${storeName}.`);
      }
    }
  }

  // Reset alert state when stock is above threshold
  if (newStock > LOW_STOCK_THRESHOLD) {
    if (alertedLowStockProducts.has(alertKey)) {
      alertedLowStockProducts.delete(alertKey);
      localStorage.removeItem(lastNotifiedStockKey);
    }
    if (alertedOutOfStockProducts.has(alertKey)) {
      alertedOutOfStockProducts.delete(alertKey);
      localStorage.removeItem(lastNotifiedStockKey);
    }
  }
}
async function sendTelegramMessage(message, storeName = null) {
  sendWhatsAppMessage(message, storeName);
  if (!telegramAccounts) return false;

  // ✅ Always add ASF header on top (+ storeName if provided)
  const finalMessage = formatTelegramMessageWithHeader(message, storeName);

  const lines = telegramAccounts.split('\n').filter(line => line.trim());
  const results = await Promise.all(lines.map(async (line) => {
    const [token, chatId] = line.split(',').map(s => s.trim());
    if (!token || !chatId) return false;
    try {
      const url = `https://api.telegram.org/bot${token}/sendMessage`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: finalMessage,
          parse_mode: 'HTML'
        })
      });
      const result = await response.json();
      return result.ok;
    } catch (err) {
      console.error(`Telegram send failed for ${token}:`, err);
      return false;
    }
  }));
  return results.some(success => success);
}
// ==================== STOCK TAKE ====================

let stockTakeMode = false;
let stockTakeData = {};

function toggleStockTakeMode() {
  if (!stockTakeMode) {
    if (!currentEmployee || (!currentEmployee.isAdmin && !ensureCurrentStoreInventoryAccess())) return;
    if (!currentEmployee.isAdmin) currentStore = currentEmployee.store;
  }
  stockTakeMode = !stockTakeMode;
  const cartPanel = document.querySelector('.cart-panel');
  const cartHandle = document.getElementById('cartHandle');
  const iconSpan = cartHandle ? cartHandle.querySelector('.cart-handle-icon') : null;
  
  if (stockTakeMode) {
    stockTakeData = {};
    document.getElementById('stockTakeModeIndicator').style.display = 'block';
    document.getElementById('submitStockTakeBtn').style.display = 'block';
    renderStockTakeProductGrid();
    
    // ✅ COLLAPSE CART WHEN ENTERING STOCK TAKE MODE
    if (cartPanel && !cartPanel.classList.contains('collapsed')) {
      cartPanel.classList.add('collapsed');
      if (iconSpan) iconSpan.textContent = '🛒';
      localStorage.setItem('cartCollapsed', 'true');
    }
  } else {
    document.getElementById('stockTakeModeIndicator').style.display = 'none';
    document.getElementById('submitStockTakeBtn').style.display = 'none';
    renderProductGrid();
    
    // ✅ EXPAND CART WHEN EXITING STOCK TAKE MODE
    if (cartPanel && cartPanel.classList.contains('collapsed')) {
      cartPanel.classList.remove('collapsed');
      if (iconSpan) iconSpan.textContent = '▶';
      localStorage.setItem('cartCollapsed', 'false');
    }
  }
}

function attachStockTakeEvents() {
  // ✅ Use the correct container - productGridEl
  const grid = productGridEl;
  if (!grid) return;
  
  // Remove old event listeners to prevent duplicates
  if (grid._clickHandler) {
    grid.removeEventListener('click', grid._clickHandler);
  }
  
  grid._clickHandler = function(e) {
    const btn = e.target.closest('.stock-take-btn');
    if (!btn) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    const productId = btn.dataset.id;
    const action = btn.dataset.action;
    const input = document.querySelector(`.stock-take-input[data-id="${productId}"]`);
    if (!input) return;
    
    let currentVal = parseInt(input.value);
    if (isNaN(currentVal)) {
      const product = products.find(p => p.id == productId);
      currentVal = product ? product.stock : 0;
    }
    
    let newVal = action === 'inc' ? currentVal + 1 : Math.max(0, currentVal - 1);
    input.value = newVal;
    
    const product = products.find(p => p.id == productId);
    if (product) {
      stockTakeData[productId] = {
        product_id: product.id,
        product_name: product.name,
        category: product.category,
        current_stock: product.stock,
        counted_stock: newVal,
        difference: newVal - product.stock
      };
      updateSingleCard(productId);
    }
  };
  
  grid.addEventListener('click', grid._clickHandler);
  
  // Also handle direct input changes
  document.querySelectorAll('.stock-take-input').forEach(input => {
    // Remove old handlers to prevent duplicates
    if (input._changeHandler) {
      input.removeEventListener('change', input._changeHandler);
      input.removeEventListener('input', input._inputHandler);
    }
    
    input._changeHandler = function(e) {
      const productId = this.dataset.id;
      let value = parseInt(this.value);
      if (isNaN(value) || value < 0) {
        const product = products.find(p => p.id == productId);
        value = product ? product.stock : 0;
        this.value = value;
      }
      
      const product = products.find(p => p.id == productId);
      if (product) {
        stockTakeData[productId] = {
          product_id: product.id,
          product_name: product.name,
          category: product.category,
          current_stock: product.stock,
          counted_stock: value,
          difference: value - product.stock
        };
        updateSingleCard(productId);
      }
    };
    
    input._inputHandler = function(e) {
      const productId = this.dataset.id;
      const value = parseInt(this.value);
      if (!isNaN(value) && value >= 0) {
        const product = products.find(p => p.id == productId);
        if (product) {
          stockTakeData[productId] = {
            product_id: product.id,
            product_name: product.name,
            category: product.category,
            current_stock: product.stock,
            counted_stock: value,
            difference: value - product.stock
          };
          updateSingleCard(productId);
        }
      }
    };
    
    input.addEventListener('change', input._changeHandler);
    input.addEventListener('input', input._inputHandler);
  });
}

function updateSingleCard(productId) {
  const data = stockTakeData[productId];
  if (!data) return;
  
  const cards = document.querySelectorAll(`.stock-take-card[data-id="${productId}"]`);
  if (cards.length === 0) return;
  
  const diffColor = data.difference > 0 ? '#2c7a4b' : data.difference < 0 ? '#dc2626' : '#64748b';
  const diffBg = data.difference > 0 ? '#f0fdf4' : data.difference < 0 ? '#fef2f2' : '#f8fafc';
  const borderColor = data.difference !== 0 ? (data.difference > 0 ? '#2c7a4b' : '#dc2626') : '#e2e8f0';
  const cardBg = data.difference !== 0 ? (data.difference > 0 ? '#f0fdf4' : '#fef2f2') : '#f8fafc';
  
  cards.forEach(card => {
    // Update card border and background
    card.style.border = `2px solid ${borderColor}`;
    card.style.background = cardBg;
    
    // Update the input field
    const input = card.querySelector('.stock-take-input');
    if (input) {
      input.value = data.counted_stock;
      input.style.borderColor = borderColor;
      input.style.background = cardBg;
    }
    
    // Update all diff badges (both grid and list view)
    const diffBadges = card.querySelectorAll('.diff-badge');
    diffBadges.forEach(badge => {
      let text;
      if (viewMode === 'grid') {
        text = data.difference > 0 ? `+${data.difference}` : data.difference < 0 ? `${data.difference}` : '✓';
      } else {
        text = data.difference > 0 ? `+${data.difference} higher` : data.difference < 0 ? `${data.difference} lower` : '✓ Matches';
      }
      badge.textContent = text;
      badge.style.color = diffColor;
      badge.style.background = diffBg;
      badge.style.borderColor = diffColor;
    });
    
    // Update stock hint
    const hint = card.querySelector('.stock-hint');
    if (hint) {
      let text;
      if (viewMode === 'grid') {
        text = data.difference > 0 ? `📈 +${data.difference}` : data.difference < 0 ? `📉 ${data.difference}` : '✅ Matches';
      } else {
        text = data.difference > 0 ? `📈 Counted ${data.difference} more than system` : 
               data.difference < 0 ? `📉 Counted ${Math.abs(data.difference)} less than system` : 
               '✅ Count matches system';
      }
      hint.textContent = text;
      hint.style.color = diffColor;
    }
  });
}
function updateStockTakeSummary() {
  const totalCounted = Object.keys(stockTakeData).length;
  const diffCount = Object.values(stockTakeData).filter(d => d.difference !== 0).length;
  const positiveDiff = Object.values(stockTakeData).filter(d => d.difference > 0).length;
  const negativeDiff = Object.values(stockTakeData).filter(d => d.difference < 0).length;
  
  const indicator = document.querySelector('#stockTakeModeIndicator');
  if (indicator) {
    let statsHtml = `<strong>📋 Stock Take Mode</strong>`;
    statsHtml += `<span style="display:block; font-size:0.9rem; color:#64748b;">Counted: ${totalCounted} products`;
    if (diffCount > 0) {
      statsHtml += ` | <span style="color:#2c7a4b;">✅ ${positiveDiff} higher</span>`;
      statsHtml += ` | <span style="color:#dc2626;">❌ ${negativeDiff} lower</span>`;
      statsHtml += ` | <span style="color:#f59e0b;">📊 ${diffCount} differences</span>`;
    }
    statsHtml += `</span>`;
    indicator.innerHTML = statsHtml;
  }
}

async function submitStockTake() {
  if (!ensureCurrentStoreInventoryAccess()) return;
  const dataArray = Object.values(stockTakeData);
  
  if (dataArray.length === 0) {
    await showAlertModal('Empty Stock Take', 'Please count at least one product before submitting.');
    return;
  }
  
  const itemsToSubmit = dataArray.filter(d => {
    const product = products.find(p => p.id == d.product_id);
    if (!product) return false;
    if (currentEmployee && !currentEmployee.isAdmin && !isProductAvailableAtStore(product, currentStore)) return false;
    
    d.current_stock = product.stock;
    d.difference = d.counted_stock - d.current_stock;
    
    return !isNaN(d.counted_stock) && 
           d.counted_stock >= 0 && 
           d.counted_stock !== d.current_stock;
  });
  
  if (itemsToSubmit.length === 0) {
    await showAlertModal('No Changes', 'No stock changes detected. Please update quantities.');
    return;
  }
  
  const confirmed = await showConfirmModal(
    'Submit Stock Take',
    `Submit stock take for ${itemsToSubmit.length} product(s) with changes?`
  );
  
  if (!confirmed) return;
  
  showLoading('Submitting stock take request...');
  
  try {
    const { error } = await supabase
      .from('stock_take_requests')
      .insert([{
        store: currentStore,
        employee_id: currentEmployee.id,
        employee_name: currentEmployee.name,
        items: JSON.stringify(itemsToSubmit),
        status: 'pending',
        created_at: new Date().toISOString()
      }]);
    
    if (error) throw error;
    
    await showAlertModal('Stock Take Submitted', 
      `Stock take request submitted successfully!\n\n` +
      `Items: ${itemsToSubmit.length} products\n` +
      `Awaiting manager approval.`
    );
    toggleStockTakeMode();
  } catch (err) {
    console.error(err);
    await showAlertModal('Error', 'Failed to submit stock take: ' + err.message);
  } finally {
    hideLoading();
  }
}

async function openStockTakeApprovalModal() {
  if (!currentEmployee || !currentEmployee.isAdmin) {
    await showAlertModal('Access Denied', 'Only managers can approve stock take requests.');
    return;
  }
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="modal-container" style="max-width: 800px;">
      <span class="close-modal" id="closeStockTakeApproval">×</span>
      <div class="modal-title">📋 Stock Take Approvals</div>
      <div id="stockTakeRequestsList" style="max-height: 60vh; overflow-y: auto; margin: 16px 0;">
        <div style="text-align:center; padding:20px;">Loading requests...</div>
      </div>
      <div class="modal-buttons">
        <button id="refreshStockTakeBtn" class="modal-btn modal-btn-secondary">🔄 Refresh</button>
        <button id="closeStockTakeApprovalBtn" class="modal-btn modal-btn-secondary">Close</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  
  await loadPendingStockTakeRequests(modal);
  
  modal.querySelector('#closeStockTakeApproval').addEventListener('click', () => modal.remove());
  modal.querySelector('#closeStockTakeApprovalBtn').addEventListener('click', () => modal.remove());
  modal.querySelector('#refreshStockTakeBtn').addEventListener('click', () => loadPendingStockTakeRequests(modal));
}

async function loadPendingStockTakeRequests(modal) {
  // Find the list element
  let list = modal?.querySelector('#stockTakeRequestsList');
  
  // If modal is not provided or list not found, try to find the modal
  if (!list) {
    // Try to find the approval modal that's currently open
    const modals = document.querySelectorAll('.modal-overlay');
    for (const m of modals) {
      if (m.style.display !== 'none') {
        const l = m.querySelector('#stockTakeRequestsList');
        if (l) {
          list = l;
          modal = m;
          break;
        }
      }
    }
  }
  
  // If still no list, create a new modal
  if (!list) {
    console.warn('No stock take approval modal found, creating new one...');
    await openStockTakeApprovalModal();
    return;
  }
  
  if (!list) return;
  
  list.innerHTML = '<div style="text-align:center; padding:20px;">Loading requests...</div>';
  
  try {
    const { data, error } = await supabase
      .from('stock_take_requests')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    if (!data || data.length === 0) {
      list.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8;">✅ No pending stock take requests.</div>';
      return;
    }
    
    const validRequests = data.filter(req => {
      let items = req.items;
      if (typeof items === 'string') {
        try { items = JSON.parse(items); } catch(e) { items = []; }
      }
      return items && items.length > 0;
    });
    
    if (validRequests.length === 0) {
      list.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8;">✅ No pending stock take requests.</div>';
      return;
    }
    
    const groupedByStore = {};
    validRequests.forEach(req => {
      const storeKey = req.store;
      if (!groupedByStore[storeKey]) {
        groupedByStore[storeKey] = [];
      }
      groupedByStore[storeKey].push(req);
    });
    
    let mainHtml = '';
    
    for (const [storeName, requests] of Object.entries(groupedByStore)) {
      const storeDisplay = storeName.charAt(0).toUpperCase() + storeName.slice(1).replace('_', ' ');
      const groupId = `store_${storeName}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      
      const categoryMap = {};
      let totalStoreItems = 0;
      
      for (const req of requests) {
        let items = req.items;
        if (typeof items === 'string') {
          try { items = JSON.parse(items); } catch(e) { items = []; }
        }
        
        if (!items || items.length === 0) continue;
        
        for (const item of items) {
          const category = item.category || 'Uncategorized';
          if (!categoryMap[category]) {
            categoryMap[category] = [];
          }
          categoryMap[category].push({
            ...item,
            request_id: req.id,
            employee_name: req.employee_name,
            timestamp: req.created_at
          });
          totalStoreItems++;
        }
      }
      
      if (totalStoreItems === 0) continue;
      
      let categorySectionsHtml = '';
      const sortedCategories = Object.keys(categoryMap).sort();
      
      for (const category of sortedCategories) {
        const items = categoryMap[category];
        const date = items[0]?.timestamp ? new Date(items[0].timestamp).toLocaleString() : 'Unknown';
        const employeeName = items[0]?.employee_name || 'Unknown';
        const categoryId = `cat_${groupId}_${category.replace(/\s/g, '_')}`;
        
        let tableRowsHtml = '';
        for (const item of items) {
          const diff = item.counted_stock - item.current_stock;
          const diffColor = diff > 0 ? '#2c7a4b' : diff < 0 ? '#ef4444' : '#64748b';
          const diffSymbol = diff > 0 ? '+' : '';
          tableRowsHtml += `
            <tr style="border-bottom:1px solid #f1f5f9;">
              <td style="text-align:center; padding:4px 6px;">
                <input type="checkbox" class="item-checkbox" 
                       data-request="${item.request_id}" 
                       data-product="${item.product_id}" 
                       data-group="${groupId}"
                       data-category="${category}"
                       checked>
              </td>
              <td style="padding:4px 6px; font-weight:500;">${escapeHtml(item.product_name || 'Unknown')}</td>
              <td style="text-align:right; padding:4px 6px;">${item.current_stock || 0}</td>
              <td style="text-align:right; padding:4px 6px; font-weight:600;">${item.counted_stock || 0}</td>
              <td style="text-align:right; padding:4px 6px; color:${diffColor}; font-weight:600;">${diffSymbol}${diff}</td>
            </tr>
          `;
        }
        
        categorySectionsHtml += `
          <div class="category-section" data-category="${escapeHtml(category)}" data-group="${groupId}" style="background:white; border-radius:12px; padding:12px 16px; border:1px solid #e2e8f0; border-left:4px solid #8b5cf6; margin-bottom:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; margin-bottom:8px;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-weight:600; color:#0f172a;">📂 ${escapeHtml(category)}</span>
                <span style="font-size:0.75rem; color:#64748b;">${date}</span>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <span style="font-size:0.8rem; color:#64748b;">👤 ${escapeHtml(employeeName)}</span>
                <span style="background:#fef3c7; color:#92400e; padding:2px 10px; border-radius:20px; font-size:0.7rem;">${items.length} items</span>
              </div>
            </div>
            
            <div style="background:#f8fafc; border-radius:8px; padding:8px; max-height:150px; overflow-y:auto; border:1px solid #f1f5f9;">
              <table style="width:100%; border-collapse:collapse; font-size:0.85rem;">
                <thead>
                  <tr style="border-bottom:1px solid #e2e8f0;">
                    <th style="text-align:center; padding:4px 6px; width:36px;">
                      <input type="checkbox" class="select-all-category-items" 
                             data-category="${escapeHtml(category)}" 
                             data-group="${groupId}"
                             data-category-id="${categoryId}"
                             checked>
                    </th>
                    <th style="text-align:left; padding:4px 6px;">Product</th>
                    <th style="text-align:right; padding:4px 6px;">Current</th>
                    <th style="text-align:right; padding:4px 6px;">Counted</th>
                    <th style="text-align:right; padding:4px 6px;">Diff</th>
                  </tr>
                </thead>
                <tbody>
                  ${tableRowsHtml}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }
      
      mainHtml += `
        <div class="store-group" data-group="${groupId}" style="background:#f8fafc; border-radius:16px; padding:16px; margin-bottom:20px; border-left:4px solid #3b82f6;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; margin-bottom:12px; padding-bottom:8px; border-bottom:2px solid #e2e8f0;">
            <div>
              <strong style="font-size:1.3rem;">🏪 ${storeDisplay}</strong>
              <span style="margin-left:12px; font-size:0.9rem; color:#64748b;">${Object.keys(categoryMap).length} category(s)</span>
              <span style="margin-left:12px; font-size:0.9rem; color:#2c7a4b; font-weight:600;">${totalStoreItems} items</span>
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <span style="background:#dbeafe; color:#1e40af; padding:4px 12px; border-radius:20px; font-size:0.8rem;">📋 ${requests.length} submissions</span>
            </div>
          </div>
          
          <div style="margin:8px 0 12px 0; display:flex; align-items:center; gap:12px; padding:8px 12px; background:#f1f5f9; border-radius:8px;">
            <label style="display:flex; align-items:center; gap:8px; font-weight:500; font-size:0.9rem; cursor:pointer;">
              <input type="checkbox" class="select-all-store-items" data-group="${groupId}" checked>
              <span>✅ Select All (${totalStoreItems} items)</span>
            </label>
          </div>
          
          <div style="margin: 8px 0 12px 0; display: flex; flex-direction: column; gap: 12px;">
            ${categorySectionsHtml}
          </div>
          
          <div style="display:flex; gap:12px; margin-top:16px; justify-content:flex-end; flex-wrap:wrap; border-top:1px solid #e2e8f0; padding-top:12px;">
            <button class="approve-store-group-btn" data-group="${groupId}" 
                    style="background:#2c7a4b; color:white; border:none; border-radius:40px; padding:10px 24px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:6px;">
              ✅ Approve Selected (${totalStoreItems}/${totalStoreItems})
            </button>
            <button class="reject-store-group-btn" data-group="${groupId}"
                    style="background:#ef4444; color:white; border:none; border-radius:40px; padding:10px 24px; font-weight:600; cursor:pointer; display:flex; align-items:center; gap:6px;">
              ❌ Reject Selected (${totalStoreItems}/${totalStoreItems})
            </button>
          </div>
        </div>
      `;
    }
    
    if (!mainHtml) {
      list.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8;">✅ No pending stock take requests with items.</div>';
      return;
    }
    
    list.innerHTML = mainHtml;
    
    // Re-attach all event listeners
    attachStockTakeApprovalEvents(modal);
    
  } catch (err) {
    console.error(err);
    list.innerHTML = '<div style="text-align:center; padding:20px; color:#ef4444;">Failed to load requests.</div>';
  }
}

function attachStockTakeApprovalEvents(modal) {
  if (!modal) {
    // Try to find the modal
    const modals = document.querySelectorAll('.modal-overlay');
    for (const m of modals) {
      if (m.style.display !== 'none' && m.querySelector('#stockTakeRequestsList')) {
        modal = m;
        break;
      }
    }
    if (!modal) return;
  }
  
  // 1. Store-level "Select All" checkbox
  document.querySelectorAll('.select-all-store-items').forEach(selectAll => {
    selectAll.removeEventListener('change', handleStoreSelectAll);
    selectAll.addEventListener('change', handleStoreSelectAll);
  });
  
  // 2. Category-level "Select All" checkbox
  document.querySelectorAll('.select-all-category-items').forEach(selectAll => {
    selectAll.removeEventListener('change', handleCategorySelectAll);
    selectAll.addEventListener('change', handleCategorySelectAll);
  });
  
  // 3. Individual item checkboxes
  document.querySelectorAll('.item-checkbox').forEach(cb => {
    cb.removeEventListener('change', handleItemCheckboxChange);
    cb.addEventListener('change', handleItemCheckboxChange);
  });
  
  // 4. APPROVE button handler
  document.querySelectorAll('.approve-store-group-btn').forEach(btn => {
    btn.removeEventListener('click', handleApprove);
    btn.addEventListener('click', handleApprove);
    // Update count
    const groupId = btn.dataset.group;
    updateStoreGroupCounts(groupId);
  });
  
  // 5. REJECT button handler
  document.querySelectorAll('.reject-store-group-btn').forEach(btn => {
    btn.removeEventListener('click', handleReject);
    btn.addEventListener('click', handleReject);
    // Update count
    const groupId = btn.dataset.group;
    updateStoreGroupCounts(groupId);
  });
}

// Event handler functions
function handleStoreSelectAll(e) {
  e.stopPropagation();
  const groupId = this.dataset.group;
  const isChecked = this.checked;
  
  document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]`).forEach(cb => {
    cb.checked = isChecked;
  });
  
  document.querySelectorAll(`.select-all-category-items[data-group="${groupId}"]`).forEach(cb => {
    cb.checked = isChecked;
  });
  
  updateStoreGroupCounts(groupId);
}

function handleCategorySelectAll(e) {
  e.stopPropagation();
  const groupId = this.dataset.group;
  const category = this.dataset.category;
  const isChecked = this.checked;
  
  const categorySection = document.querySelector(`.category-section[data-category="${category}"][data-group="${groupId}"]`);
  if (categorySection) {
    categorySection.querySelectorAll('.item-checkbox').forEach(cb => {
      cb.checked = isChecked;
    });
  }
  
  updateStoreSelectAllState(groupId);
  updateStoreGroupCounts(groupId);
}

function handleItemCheckboxChange(e) {
  e.stopPropagation();
  const groupId = this.dataset.group;
  const category = this.dataset.category;
  
  const categorySection = document.querySelector(`.category-section[data-category="${category}"][data-group="${groupId}"]`);
  if (categorySection) {
    const allCategoryItems = categorySection.querySelectorAll('.item-checkbox');
    const checkedCategoryItems = categorySection.querySelectorAll('.item-checkbox:checked');
    const selectAllCategory = categorySection.querySelector('.select-all-category-items');
    if (selectAllCategory) {
      selectAllCategory.checked = allCategoryItems.length > 0 && allCategoryItems.length === checkedCategoryItems.length;
    }
  }
  
  updateStoreSelectAllState(groupId);
  updateStoreGroupCounts(groupId);
}

function handleApprove(e) {
  const groupId = this.dataset.group;
  const modal = this.closest('.modal-overlay') || document.querySelector('.modal-overlay:not([style*="display: none"])');
  approveStoreGroup(groupId, modal);
}

function handleReject(e) {
  const groupId = this.dataset.group;
  const modal = this.closest('.modal-overlay') || document.querySelector('.modal-overlay:not([style*="display: none"])');
  rejectStoreGroup(groupId, modal);
}
// ✅ Helper function to update store-level "Select All" checkbox state
function updateStoreSelectAllState(groupId) {
  const allStoreItems = document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]`);
  const checkedStoreItems = document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]:checked`);
  const selectAllStore = document.querySelector(`.select-all-store-items[data-group="${groupId}"]`);
  if (selectAllStore) {
    selectAllStore.checked = allStoreItems.length > 0 && allStoreItems.length === checkedStoreItems.length;
  }
}

// ✅ Updated updateStoreGroupCounts function
function updateStoreGroupCounts(groupId) {
  const checkedItems = document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]:checked`);
  const totalItems = document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]`);
  const count = checkedItems.length;
  const total = totalItems.length;
  
  const approveBtn = document.querySelector(`.approve-store-group-btn[data-group="${groupId}"]`);
  const rejectBtn = document.querySelector(`.reject-store-group-btn[data-group="${groupId}"]`);
  
  if (approveBtn) {
    approveBtn.innerHTML = `✅ Approve Selected (${count}/${total})`;
    approveBtn.disabled = count === 0;
    approveBtn.style.opacity = count === 0 ? '0.5' : '1';
    approveBtn.style.cursor = count === 0 ? 'not-allowed' : 'pointer';
  }
  if (rejectBtn) {
    rejectBtn.innerHTML = `❌ Reject Selected (${count}/${total})`;
    rejectBtn.disabled = count === 0;
    rejectBtn.style.opacity = count === 0 ? '0.5' : '1';
    rejectBtn.style.cursor = count === 0 ? 'not-allowed' : 'pointer';
  }
}

// ✅ Helper function to update store-level "Select All" checkbox state
function updateStoreSelectAllState(groupId) {
  const allStoreItems = document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]`);
  const checkedStoreItems = document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]:checked`);
  const selectAllStore = document.querySelector(`.select-all-store-items[data-group="${groupId}"]`);
  if (selectAllStore) {
    selectAllStore.checked = allStoreItems.length > 0 && allStoreItems.length === checkedStoreItems.length;
  }
}

// ✅ Updated updateStoreGroupCounts function
function updateStoreGroupCounts(groupId) {
  const checkedItems = document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]:checked`);
  const totalItems = document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]`);
  const count = checkedItems.length;
  const total = totalItems.length;
  
  const approveBtn = document.querySelector(`.approve-store-group-btn[data-group="${groupId}"]`);
  const rejectBtn = document.querySelector(`.reject-store-group-btn[data-group="${groupId}"]`);
  
  if (approveBtn) {
    approveBtn.innerHTML = `✅ Approve Selected (${count}/${total})`;
    approveBtn.disabled = count === 0;
    approveBtn.style.opacity = count === 0 ? '0.5' : '1';
    approveBtn.style.cursor = count === 0 ? 'not-allowed' : 'pointer';
  }
  if (rejectBtn) {
    rejectBtn.innerHTML = `❌ Reject Selected (${count}/${total})`;
    rejectBtn.disabled = count === 0;
    rejectBtn.style.opacity = count === 0 ? '0.5' : '1';
    rejectBtn.style.cursor = count === 0 ? 'not-allowed' : 'pointer';
  }
}

function getSelectedItemsForGroup(groupId) {
  const selectedCheckboxes = document.querySelectorAll(`.item-checkbox[data-group="${groupId}"]:checked`);
  const selectedItems = [];
  
  selectedCheckboxes.forEach(cb => {
    const categorySection = cb.closest('.category-section');
    let category = 'Unknown';
    let productName = '';
    let currentStock = 0;
    let countedStock = 0;
    
    if (categorySection) {
      const headerSpan = categorySection.querySelector('span[style*="font-weight:600"]');
      if (headerSpan) {
        const text = headerSpan.textContent || '';
        const match = text.match(/📂\s*(.+)/);
        if (match) {
          category = match[1].trim();
        }
      }
    }
    
    const row = cb.closest('tr');
    if (row) {
      const cells = row.querySelectorAll('td');
      if (cells.length >= 4) {
        productName = cells[1]?.textContent?.trim() || '';
        currentStock = parseInt(cells[2]?.textContent?.trim()) || 0;
        countedStock = parseInt(cells[3]?.textContent?.trim()) || 0;
      }
    }
    
    // Fallback: use data attributes from the checkbox
    if (!productName) {
      const productId = cb.dataset.product;
      const product = products.find(p => p.id == productId);
      if (product) {
        productName = product.name;
        if (!category || category === 'Unknown') {
          category = product.category || 'Unknown';
        }
      }
    }
    
    const productId = cb.dataset.product;
    const requestId = cb.dataset.request;
    
    selectedItems.push({
      product_id: productId,
      product_name: productName || 'Unknown Product',
      category: category,
      current_stock: currentStock,
      counted_stock: countedStock,
      request_id: requestId
    });
  });
  
  return selectedItems;
}
async function approveStoreGroup(groupId, modal) {
  const selectedItems = getSelectedItemsForGroup(groupId);
  
  if (selectedItems.length === 0) {
    await showAlertModal('No Items Selected', 'Please select at least one item to approve.');
    return;
  }
  
  const groupedByRequest = {};
  selectedItems.forEach(item => {
    if (!groupedByRequest[item.request_id]) {
      groupedByRequest[item.request_id] = [];
    }
    groupedByRequest[item.request_id].push(item);
  });
  
  const totalItems = Object.values(groupedByRequest).reduce((sum, items) => sum + items.length, 0);
  const categoryCount = Object.keys(groupedByRequest).length;
  
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.display = 'flex';
    overlay.style.zIndex = '99999';
    overlay.style.background = 'rgba(0,0,0,0.8)';
    overlay.style.backdropFilter = 'blur(4px)';
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.innerHTML = `
      <div class="modal-container" style="max-width: 600px; border-radius: 24px; padding: 0; overflow: hidden; z-index: 99999; position: relative; box-shadow: 0 24px 64px rgba(0,0,0,0.4);">
        <div style="background: linear-gradient(135deg, #059669 0%, #047857 100%); padding: 24px 28px; display: flex; align-items: center; gap: 16px;">
          <div style="background: rgba(255,255,255,0.2); border-radius: 50%; width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; font-size: 2rem; flex-shrink: 0;">
            ✅
          </div>
          <div>
            <div style="color: white; font-size: 1.5rem; font-weight: 700;">Approve Stock Take</div>
            <div style="color: rgba(255,255,255,0.8); font-size: 0.9rem; margin-top: 2px;">${totalItems} items across ${categoryCount} categories</div>
          </div>
          <button id="closeApproveModalBtn2" style="margin-left: auto; background: rgba(255,255,255,0.15); border: none; color: white; width: 40px; height: 40px; border-radius: 50%; font-size: 1.5rem; cursor: pointer;">✕</button>
        </div>
        
        <div style="padding: 28px 28px 20px 28px; background: #f8fafc;">
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px;">
            <div style="background: white; border-radius: 12px; padding: 16px; text-align: center;">
              <div style="font-size: 1.8rem; font-weight: 700; color: #059669;">${totalItems}</div>
              <div style="font-size: 0.75rem; color: #64748b;">Total Items</div>
            </div>
            <div style="background: white; border-radius: 12px; padding: 16px; text-align: center;">
              <div style="font-size: 1.8rem; font-weight: 700; color: #3b82f6;">${categoryCount}</div>
              <div style="font-size: 0.75rem; color: #64748b;">Categories</div>
            </div>
            <div style="background: white; border-radius: 12px; padding: 16px; text-align: center;">
              <div style="font-size: 1.8rem; font-weight: 700; color: #8b5cf6;">${Object.keys(groupedByRequest).length}</div>
              <div style="font-size: 0.75rem; color: #64748b;">Submissions</div>
            </div>
          </div>
          
          <div style="background: #fefce8; border-radius: 12px; padding: 12px 16px; border-left: 4px solid #f59e0b; display: flex; align-items: flex-start; gap: 8px;">
            <span style="font-size: 1.2rem;">⚠️</span>
            <div>
              <div style="font-weight: 500; color: #92400e; font-size: 0.85rem;">Important</div>
              <div style="color: #78350f; font-size: 0.8rem;">Approving will update stock levels for ${totalItems} item(s). This action cannot be undone.</div>
            </div>
          </div>
        </div>
        
        <div style="padding: 16px 28px 24px 28px; background: white; border-top: 1px solid #e2e8f0; display: flex; gap: 12px; justify-content: flex-end;">
          <button id="cancelApproveBtn2" class="modal-btn modal-btn-secondary" style="padding: 12px 28px; font-size: 1rem; border-radius: 40px; background: #f1f5f9; color: #475569; border: none; cursor: pointer; font-weight: 500;">Cancel</button>
          <button id="confirmApproveBtn2" class="modal-btn" style="background: linear-gradient(135deg, #059669 0%, #047857 100%); color: white; padding: 12px 32px; font-size: 1rem; border-radius: 40px; border: none; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(5,150,105,0.3);">
            <span>✅</span> Confirm Approval
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    
    const confirmBtn = overlay.querySelector('#confirmApproveBtn2');
    const cancelBtn = overlay.querySelector('#cancelApproveBtn2');
    const closeBtn = overlay.querySelector('#closeApproveModalBtn2');
    
    const cleanup = () => {
      overlay.remove();
      resolve();
    };
    
    const handleConfirm = async () => {
      cleanup();
      
      showLoading('Approving selected items...');
      
      try {
        let successCount = 0;
        let failCount = 0;
        let errors = [];
        
        // ✅ Track which stores we're updating
        const storeUpdates = {};
        
        for (const [requestId, items] of Object.entries(groupedByRequest)) {
          const category = items[0]?.category || 'Unknown';
          
          try {
            // ✅ FIRST: Get the request details to find which store this is for
            const { data: requestData, error: fetchError } = await supabase
              .from('stock_take_requests')
              .select('*')  // ✅ Get ALL fields including store
              .eq('id', requestId)
              .single();
            
            if (fetchError) {
              console.error('Error fetching request store:', fetchError);
              throw fetchError;
            }
            
            const storeForThisRequest = requestData.store;
            console.log(`📦 Processing request ${requestId} for store: ${storeForThisRequest}`);
            
            // ✅ CRITICAL: If store is null/undefined, skip this request
            if (!storeForThisRequest) {
              console.error(`❌ Request ${requestId} has no store associated!`);
              throw new Error(`Request ${requestId} has no store associated. Please submit again.`);
            }
            
            // ✅ Find the store's slot number - REFRESH from Supabase to ensure we have latest data
            const { data: storeData, error: storeError } = await supabase
              .from('stores')
              .select('*')
              .eq('store_id', storeForThisRequest)
              .maybeSingle();
            
            if (storeError) {
              console.error('Error fetching store data:', storeError);
              throw storeError;
            }
            
            if (!storeData) {
              console.error(`❌ Store ${storeForThisRequest} not found!`);
              throw new Error(`Store ${storeForThisRequest} not found. Please refresh and try again.`);
            }
            
            // ✅ Use the fresh store data
            const storeObj = storeData;
            
            // Track this store for refresh
            if (!storeUpdates[storeForThisRequest]) {
              storeUpdates[storeForThisRequest] = {
                storeName: storeObj.name || storeForThisRequest,
                items: []
              };
            }
            
            // ✅ Update each product's stock for the specific store in store_inventory
            for (const item of items) {
              console.log(`📦 Updating stock for product ${item.product_id}: ${item.current_stock} → ${item.counted_stock} at store ${storeForThisRequest}`);
              
              const { error } = await upsertStoreInventoryRows([
                {
                  store_id: storeForThisRequest,
                  product_id: String(item.product_id),
                  stock: item.counted_stock
                }
              ]);
              
              if (error) {
                console.error(`❌ Error updating product ${item.product_id}:`, error);
                throw new Error(`Failed to update product: ${error.message}`);
              }
              
              // ✅ Update local product cache
              const localProduct = products.find(p => p.id == item.product_id);
              if (localProduct) {
                setProductStoreInventoryLocal(localProduct, storeForThisRequest, item.counted_stock);
                console.log(`✅ Local product updated: ${localProduct.name} @ ${storeForThisRequest} → ${item.counted_stock}`);
                storeUpdates[storeForThisRequest].items.push(localProduct.name);
              }
              
              successCount++;
            }
            
            // Update the request status to approved
            const { error } = await supabase
              .from('stock_take_requests')
              .update({
                status: 'approved',
                approved_by: currentEmployee.id,
                approved_by_name: currentEmployee.name,
                approved_at: new Date().toISOString()
              })
              .eq('id', requestId);
            
            if (error) {
              console.error(`❌ Error updating request ${requestId}:`, error);
            }
            
            console.log(`✅ Request ${requestId} approved successfully for store ${storeForThisRequest}`);
            
          } catch (err) {
            failCount += items.length;
            errors.push(`Category "${category}": ${err.message}`);
            console.error(`❌ Error processing category "${category}":`, err);
          }
        }
        
        hideLoading();
        
        // ✅ Build store info for display
        const storeNamesList = Object.keys(storeUpdates).map(s => storeUpdates[s].storeName).join(', ');
        const storeDetails = Object.entries(storeUpdates).map(([storeId, data]) => {
          return `🏪 ${data.storeName}: ${data.items.length} item(s)`;
        }).join('\n');
        
        // ✅ SHOW APPROVAL RESULT MODAL
        const resultOverlay = document.createElement('div');
        resultOverlay.className = 'modal-overlay';
        resultOverlay.style.display = 'flex';
        resultOverlay.style.zIndex = '999999';
        resultOverlay.style.background = 'rgba(0,0,0,0.8)';
        resultOverlay.style.backdropFilter = 'blur(4px)';
        resultOverlay.style.position = 'fixed';
        resultOverlay.style.top = '0';
        resultOverlay.style.left = '0';
        resultOverlay.style.width = '100%';
        resultOverlay.style.height = '100%';
        resultOverlay.style.alignItems = 'center';
        resultOverlay.style.justifyContent = 'center';
        resultOverlay.innerHTML = `
          <div class="modal-container" style="max-width: 550px; border-radius: 24px; padding: 28px; z-index: 999999; position: relative; box-shadow: 0 24px 64px rgba(0,0,0,0.4); background: white;">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:16px;">
              <span style="font-size:2.5rem;">📋</span>
              <div>
                <div style="font-weight:600; color:#0f172a; font-size:1.3rem;">${failCount === 0 ? '✅ Stock Take Approved' : '⚠️ Partially Approved'}</div>
                <div style="font-size:0.9rem; color:#64748b;">${Object.keys(storeUpdates).length} store(s) updated</div>
              </div>
            </div>
            <div style="background:#f0fdf4; border-radius:12px; padding:16px 20px; border-left:4px solid #059669; margin-bottom:12px;">
              <div style="display:flex; justify-content:space-between; padding:4px 0;">
                <span style="color:#64748b;">✅ Approved Items</span>
                <span style="font-weight:700; color:#059669;">${successCount}</span>
              </div>
              ${failCount > 0 ? `
                <div style="display:flex; justify-content:space-between; padding:4px 0; border-top:1px solid #e2e8f0; margin-top:4px; padding-top:8px;">
                  <span style="color:#64748b;">❌ Failed Items</span>
                  <span style="font-weight:700; color:#ef4444;">${failCount}</span>
                </div>
              ` : ''}
            </div>
            <div style="background:#f8fafc; border-radius:8px; padding:12px 16px; margin-top:12px; border:1px solid #e2e8f0;">
              <div style="font-weight:500; color:#1e293b; font-size:0.85rem;">📂 Stores Updated:</div>
              <div style="color:#475569; font-size:0.9rem; margin-top:4px; white-space:pre-line;">${storeDetails || 'N/A'}</div>
            </div>
            ${errors.length > 0 ? `
              <div style="background:#fef2f2; border-radius:8px; padding:12px 16px; margin-top:12px; border:1px solid #fecaca;">
                <div style="font-weight:500; color:#dc2626; font-size:0.85rem;">⚠️ Errors:</div>
                ${errors.map(err => `<div style="color:#475569; font-size:0.85rem; padding:2px 0;">• ${escapeHtml(err)}</div>`).join('')}
              </div>
            ` : ''}
            <div style="margin-top:16px; padding:12px 16px; background:#eff6ff; border-radius:8px; color:#1e40af; font-size:0.9rem; text-align:center;">
              🔄 Click OK to refresh and see updated stock levels
            </div>
            <div style="display:flex; gap:12px; justify-content:flex-end; margin-top:20px; padding-top:16px; border-top:1px solid #e2e8f0;">
              <button id="resultOkBtn" class="modal-btn modal-btn-primary" style="padding: 12px 40px; font-size: 1.1rem; background: #059669; color: white; border: none; border-radius: 40px; cursor: pointer; font-weight: 600;">
                ✅ OK
              </button>
            </div>
          </div>
        `;
        document.body.appendChild(resultOverlay);
        
        // Wait for user to click OK
        await new Promise((resultResolve) => {
          const okBtn = resultOverlay.querySelector('#resultOkBtn');
          const closeResult = () => {
            resultOverlay.remove();
            resultResolve();
          };
          okBtn.addEventListener('click', closeResult);
          resultOverlay.addEventListener('click', (e) => {
            if (e.target === resultOverlay) closeResult();
          });
        });
        
        // ✅ PERFORM REFRESH
        console.log('🔄 User clicked OK - performing refresh...');
        showLoading('Refreshing data...');
        
        // ✅ CRITICAL: Clear ALL caches for ALL stores
        if (window._stockTakeCache) {
          delete window._stockTakeCache;
        }
        storeReportCache = {};
        
        // Clear cache for ALL stores (not just affected ones)
        // This ensures we get fresh data for all stores
        const allStoreIds = stores.map(s => s.store_id);
        allStoreIds.forEach(storeId => {
          localStorage.removeItem(`products_${storeId}`);
        });
        localStorage.removeItem(`products_${currentStore}`);
        
        // ✅ Force refresh the stores array from Supabase
        await fetchStores(true);
        
        // Fetch fresh products from Supabase
        await fetchProductsFromSheet(true);
        
        // Render the product grid
        renderProductGrid();
        
        // If stock take mode is active, render stock take grid
        if (stockTakeMode) {
          renderStockTakeProductGrid();
        }
        
        // Find and refresh the approval modal
        const targetModal = findStockTakeApprovalModal();
        
        if (targetModal) {
          console.log('🔄 Refreshing approval list in existing modal...');
          const list = targetModal.querySelector('#stockTakeRequestsList');
          if (list) {
            list.innerHTML = '<div style="text-align:center; padding:20px;">🔄 Refreshing...</div>';
          }
          await loadPendingStockTakeRequests(targetModal);
          console.log('✅ Stock take approval list refreshed');
          attachStockTakeApprovalEvents(targetModal);
        }
        
        // Update sync status
        updateSyncStatus(true, Date.now());
        
        hideLoading();
        
        // ✅ FINAL CONFIRMATION with store details
        await showAlertModal('✅ Stock Updated', 
          `${successCount} product(s) stock has been updated successfully!\n\n` +
          `Updated ${Object.keys(storeUpdates).length} store(s):\n` +
          `${storeDetails}\n\n` +
          `The approval list has been refreshed.`
        );
        
      } catch (err) {
        console.error('Approval error:', err);
        hideLoading();
        await showAlertModal('Error', 'Failed to approve selected items: ' + err.message);
      }
    };
    
    confirmBtn.addEventListener('click', handleConfirm);
    cancelBtn.addEventListener('click', cleanup);
    closeBtn.addEventListener('click', cleanup);
    
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cleanup();
    });
  });
}
async function rejectStoreGroup(groupId, modal) {
  const selectedItems = getSelectedItemsForGroup(groupId);
  
  if (selectedItems.length === 0) {
    await showAlertModal('No Items Selected', 'Please select at least one item to reject.');
    return;
  }
  
  const groupedByRequest = {};
  selectedItems.forEach(item => {
    if (!groupedByRequest[item.request_id]) {
      groupedByRequest[item.request_id] = [];
    }
    groupedByRequest[item.request_id].push(item);
  });
  
  const totalItems = Object.values(groupedByRequest).reduce((sum, items) => sum + items.length, 0);
  const categoryCount = Object.keys(groupedByRequest).length;
  
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.display = 'flex';
    overlay.style.zIndex = '99999';
    overlay.style.background = 'rgba(0,0,0,0.8)';
    overlay.style.backdropFilter = 'blur(4px)';
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.innerHTML = `
      <div class="modal-container" style="max-width: 600px; border-radius: 24px; padding: 0; overflow: hidden; z-index: 99999; position: relative; box-shadow: 0 24px 64px rgba(0,0,0,0.4);">
        <div style="background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); padding: 24px 28px; display: flex; align-items: center; gap: 16px;">
          <div style="background: rgba(255,255,255,0.2); border-radius: 50%; width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; font-size: 2rem; flex-shrink: 0;">
            ❌
          </div>
          <div>
            <div style="color: white; font-size: 1.5rem; font-weight: 700;">Reject Selected Items</div>
            <div style="color: rgba(255,255,255,0.8); font-size: 0.9rem; margin-top: 2px;">${totalItems} item(s) from ${categoryCount} category(s)</div>
          </div>
          <button id="closeRejectModalBtn5" style="margin-left: auto; background: rgba(255,255,255,0.15); border: none; color: white; width: 40px; height: 40px; border-radius: 50%; font-size: 1.5rem; cursor: pointer;">✕</button>
        </div>
        
        <div style="padding: 28px 28px 20px 28px; background: #f8fafc;">
          <div style="background: white; border-radius: 12px; padding: 16px; margin-bottom: 16px; border: 1px solid #e2e8f0;">
            <div style="font-weight: 600; color: #1e293b; font-size: 0.9rem; margin-bottom: 12px;">📂 Items to Reject</div>
            <div style="display: flex; flex-direction: column; gap: 6px; max-height: 150px; overflow-y: auto;">
              ${selectedItems.map(item => `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 4px 12px; background: #f8fafc; border-radius: 8px;">
                  <span style="font-weight: 500; font-size: 0.85rem;">${escapeHtml(item.product_name || 'Unknown')}</span>
                  <span style="color: #64748b; font-size: 0.75rem;">${escapeHtml(item.category || 'Uncategorized')}</span>
                </div>
              `).join('')}
            </div>
          </div>
          
          <div style="margin-bottom: 8px;">
            <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.95rem; margin-bottom: 8px;">
              📝 Rejection Reason <span style="color: #ef4444;">*</span>
            </label>
            <textarea id="rejectionReasonInput5" rows="4" 
              placeholder="e.g., Please recount the items as the quantities seem incorrect."
              style="width: 100%; padding: 14px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; resize: vertical; min-height: 100px; font-family: inherit; background: white;"
              onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
              onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"></textarea>
            <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px;">
              <button class="quick-reason-btn5" style="background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 16px; padding: 4px 12px; font-size: 0.75rem; cursor: pointer;">Count mismatch</button>
              <button class="quick-reason-btn5" style="background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 16px; padding: 4px 12px; font-size: 0.75rem; cursor: pointer;">Missing items</button>
              <button class="quick-reason-btn5" style="background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 16px; padding: 4px 12px; font-size: 0.75rem; cursor: pointer;">Incorrect count</button>
              <button class="quick-reason-btn5" style="background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 16px; padding: 4px 12px; font-size: 0.75rem; cursor: pointer;">Wrong product</button>
            </div>
          </div>
        </div>
        
        <div style="padding: 16px 28px 24px 28px; background: white; border-top: 1px solid #e2e8f0; display: flex; gap: 12px; justify-content: flex-end;">
          <button id="cancelRejectBtn5" class="modal-btn modal-btn-secondary" style="padding: 12px 28px; font-size: 1rem; border-radius: 40px; background: #f1f5f9; color: #475569; border: none; cursor: pointer; font-weight: 500;">Cancel</button>
          <button id="confirmRejectBtn5" class="modal-btn" style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 12px 32px; font-size: 1rem; border-radius: 40px; border: none; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(239,68,68,0.3);">
            <span>🗑️</span> Confirm Reject (${totalItems} items)
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    
    const textarea = overlay.querySelector('#rejectionReasonInput5');
    const confirmBtn = overlay.querySelector('#confirmRejectBtn5');
    const cancelBtn = overlay.querySelector('#cancelRejectBtn5');
    const closeBtn = overlay.querySelector('#closeRejectModalBtn5');
    
    document.querySelectorAll('.quick-reason-btn5').forEach(btn => {
      btn.addEventListener('click', function() {
        const reasonText = this.textContent;
        const currentText = textarea.value.trim();
        if (currentText) {
          textarea.value = `${currentText}\n\n${reasonText}: Please verify the count and resubmit.`;
        } else {
          textarea.value = `${reasonText}: Please verify the count and resubmit.`;
        }
        textarea.focus();
        textarea.dispatchEvent(new Event('focus'));
      });
    });
    
    setTimeout(() => textarea.focus(), 300);
    
    const cleanup = () => {
      overlay.remove();
      resolve();
    };
    
    const handleConfirm = async () => {
      const reason = textarea.value.trim() || 'No reason provided';
      cleanup();
      
      showLoading(`Rejecting ${totalItems} item(s)...`);
      
      try {
        let successCount = 0;
        let failCount = 0;
        let errors = [];
        let updatedRequests = new Set();
        
        // ✅ Track which stores are affected
        const storeAffected = {};
        
        for (const [requestId, items] of Object.entries(groupedByRequest)) {
          try {
            // ✅ Get the request details to find which store this is for
            const { data: requestData, error: fetchError } = await supabase
              .from('stock_take_requests')
              .select('*')  // ✅ Get ALL fields including store
              .eq('id', requestId)
              .single();
            
            if (fetchError) {
              console.error('Error fetching request store:', fetchError);
              throw fetchError;
            }
            
            const storeForThisRequest = requestData.store;
            console.log(`📦 Processing rejection request ${requestId} for store: ${storeForThisRequest}`);
            
            // ✅ CRITICAL: If store is null/undefined, skip this request
            if (!storeForThisRequest) {
              console.error(`❌ Request ${requestId} has no store associated!`);
              throw new Error(`Request ${requestId} has no store associated. Please submit again.`);
            }
            
            // ✅ Get the store name for display
            const { data: storeData, error: storeError } = await supabase
              .from('stores')
              .select('name')
              .eq('store_id', storeForThisRequest)
              .maybeSingle();
            
            if (storeError) {
              console.error('Error fetching store name:', storeError);
            }
            
            const storeName = storeData ? storeData.name : storeForThisRequest;
            
            // Track this store
            if (!storeAffected[storeForThisRequest]) {
              storeAffected[storeForThisRequest] = {
                storeName: storeName,
                items: []
              };
            }
            
            let requestItems = requestData.items;
            if (typeof requestItems === 'string') {
              try { requestItems = JSON.parse(requestItems); } catch(e) { requestItems = []; }
            }
            
            if (!requestItems || requestItems.length === 0) {
              throw new Error('No items found in request');
            }
            
            const productIdsToReject = new Set(items.map(item => item.product_id));
            const remainingItems = requestItems.filter(item => !productIdsToReject.has(item.product_id));
            
            console.log(`📋 Request ${requestId}: ${requestItems.length} items total, ${items.length} to reject, ${remainingItems.length} remaining`);
            
            // Track rejected items for this store
            const rejectedItems = items.map(item => item.product_name || 'Unknown');
            storeAffected[storeForThisRequest].items.push(...rejectedItems);
            
            if (remainingItems.length === 0) {
              const { error: updateError } = await supabase
                .from('stock_take_requests')
                .update({
                  status: 'rejected',
                  rejected_by: currentEmployee.id,
                  rejected_by_name: currentEmployee.name,
                  rejected_at: new Date().toISOString(),
                  rejection_reason: reason
                })
                .eq('id', requestId);
              
              if (updateError) throw updateError;
              updatedRequests.add(requestId);
              successCount += items.length;
              
            } else {
              const { error: updateError } = await supabase
                .from('stock_take_requests')
                .update({
                  items: JSON.stringify(remainingItems)
                })
                .eq('id', requestId);
              
              if (updateError) throw updateError;
              updatedRequests.add(requestId);
              successCount += items.length;
            }
            
            console.log(`✅ Request ${requestId} rejected successfully for store ${storeForThisRequest}`);
            
          } catch (err) {
            console.error(`Error processing request ${requestId}:`, err);
            failCount += items.length;
            errors.push(`Request ${requestId}: ${err.message}`);
          }
        }
        
        hideLoading();
        
        // ✅ Build store info for display
        const storeDetails = Object.entries(storeAffected).map(([storeId, data]) => {
          return `🏪 ${data.storeName}: ${data.items.length} item(s) rejected`;
        }).join('\n');
        
        // ✅ SHOW REJECTION RESULT MODAL
        const resultOverlay = document.createElement('div');
        resultOverlay.className = 'modal-overlay';
        resultOverlay.style.display = 'flex';
        resultOverlay.style.zIndex = '999999';
        resultOverlay.style.background = 'rgba(0,0,0,0.8)';
        resultOverlay.style.backdropFilter = 'blur(4px)';
        resultOverlay.style.position = 'fixed';
        resultOverlay.style.top = '0';
        resultOverlay.style.left = '0';
        resultOverlay.style.width = '100%';
        resultOverlay.style.height = '100%';
        resultOverlay.style.alignItems = 'center';
        resultOverlay.style.justifyContent = 'center';
        resultOverlay.innerHTML = `
          <div class="modal-container" style="max-width: 550px; border-radius: 24px; padding: 28px; z-index: 999999; position: relative; box-shadow: 0 24px 64px rgba(0,0,0,0.4); background: white;">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:16px;">
              <span style="font-size:2.5rem;">📋</span>
              <div>
                <div style="font-weight:600; color:#0f172a; font-size:1.3rem;">${failCount === 0 ? '✅ All Items Rejected' : '⚠️ Partially Rejected'}</div>
                <div style="font-size:0.9rem; color:#64748b;">${Object.keys(storeAffected).length} store(s) affected</div>
              </div>
            </div>
            <div style="background:#fef2f2; border-radius:12px; padding:16px 20px; border-left:4px solid #ef4444; margin-bottom:12px;">
              <div style="display:flex; justify-content:space-between; padding:4px 0;">
                <span style="color:#64748b;">❌ Rejected Items</span>
                <span style="font-weight:700; color:#dc2626;">${successCount}</span>
              </div>
              ${failCount > 0 ? `
                <div style="display:flex; justify-content:space-between; padding:4px 0; border-top:1px solid #e2e8f0; margin-top:4px; padding-top:8px;">
                  <span style="color:#64748b;">❌ Failed Items</span>
                  <span style="font-weight:700; color:#ef4444;">${failCount}</span>
                </div>
              ` : ''}
            </div>
            <div style="background:#f8fafc; border-radius:8px; padding:12px 16px; margin-top:12px; border:1px solid #e2e8f0;">
              <div style="font-weight:500; color:#1e293b; font-size:0.85rem;">📂 Stores Affected:</div>
              <div style="color:#475569; font-size:0.9rem; margin-top:4px; white-space:pre-line;">${storeDetails || 'N/A'}</div>
            </div>
            <div style="background:#f8fafc; border-radius:8px; padding:12px 16px; margin-top:12px; border:1px solid #e2e8f0;">
              <div style="font-weight:500; color:#1e293b; font-size:0.85rem;">📝 Rejection Reason:</div>
              <div style="color:#475569; font-size:0.9rem; margin-top:4px;">${escapeHtml(reason)}</div>
            </div>
            ${errors.length > 0 ? `
              <div style="background:#fef2f2; border-radius:8px; padding:12px 16px; margin-top:12px; border:1px solid #fecaca;">
                <div style="font-weight:500; color:#dc2626; font-size:0.85rem;">⚠️ Errors:</div>
                ${errors.map(err => `<div style="color:#475569; font-size:0.85rem; padding:2px 0;">• ${escapeHtml(err)}</div>`).join('')}
              </div>
            ` : ''}
            <div style="margin-top:16px; padding:12px 16px; background:#eff6ff; border-radius:8px; color:#1e40af; font-size:0.9rem; text-align:center;">
              🔄 Click OK to refresh and see updated list
            </div>
            <div style="display:flex; gap:12px; justify-content:flex-end; margin-top:20px; padding-top:16px; border-top:1px solid #e2e8f0;">
              <button id="resultOkBtnReject" class="modal-btn modal-btn-primary" style="padding: 12px 40px; font-size: 1.1rem; background: #dc2626; color: white; border: none; border-radius: 40px; cursor: pointer; font-weight: 600;">
                ✅ OK
              </button>
            </div>
          </div>
        `;
        document.body.appendChild(resultOverlay);
        
        // ✅ Wait for user to click OK
        await new Promise((resultResolve) => {
          const okBtn = resultOverlay.querySelector('#resultOkBtnReject');
          const closeResult = () => {
            resultOverlay.remove();
            resultResolve();
          };
          okBtn.addEventListener('click', closeResult);
          resultOverlay.addEventListener('click', (e) => {
            if (e.target === resultOverlay) closeResult();
          });
        });
        
        // ✅ PERFORM REFRESH
        console.log('🔄 User clicked OK - performing refresh...');
        showLoading('Refreshing data...');
        
        // ✅ CRITICAL: Clear ALL caches for ALL stores
        if (window._stockTakeCache) {
          delete window._stockTakeCache;
        }
        storeReportCache = {};
        
        // Clear cache for ALL stores
        const allStoreIds = stores.map(s => s.store_id);
        allStoreIds.forEach(storeId => {
          localStorage.removeItem(`products_${storeId}`);
        });
        localStorage.removeItem(`products_${currentStore}`);
        
        // ✅ Force refresh the stores array from Supabase
        await fetchStores(true);
        
        // Fetch fresh products from Supabase
        await fetchProductsFromSheet(true);
        
        // Render the product grid
        renderProductGrid();
        
        // If stock take mode is active, render stock take grid
        if (stockTakeMode) {
          renderStockTakeProductGrid();
        }
        
        // Find and refresh the approval modal
        const targetModal = findStockTakeApprovalModal();
        
        if (targetModal) {
          console.log('🔄 Refreshing approval list in existing modal...');
          const list = targetModal.querySelector('#stockTakeRequestsList');
          if (list) {
            list.innerHTML = '<div style="text-align:center; padding:20px;">🔄 Refreshing...</div>';
          }
          await loadPendingStockTakeRequests(targetModal);
          console.log('✅ Stock take approval list refreshed');
          attachStockTakeApprovalEvents(targetModal);
        }
        
        // Update sync status
        updateSyncStatus(true, Date.now());
        
        hideLoading();
        
        // ✅ FINAL CONFIRMATION with store details
        await showAlertModal('✅ Rejection Complete', 
          `${successCount} item(s) have been rejected.\n\n` +
          `Affected ${Object.keys(storeAffected).length} store(s):\n` +
          `${storeDetails}\n\n` +
          `Reason: ${reason}\n\n` +
          `The approval list has been refreshed.`
        );
        
      } catch (err) {
        console.error('Rejection error:', err);
        hideLoading();
        await showAlertModal('Error', 'Failed to reject selected items: ' + err.message);
      }
    };
    
    confirmBtn.addEventListener('click', handleConfirm);
    cancelBtn.addEventListener('click', cleanup);
    closeBtn.addEventListener('click', cleanup);
    
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleConfirm();
      }
    });
    
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cleanup();
    });
  });
}
function findStockTakeApprovalModal() {
  // Check all open modals
  const modals = document.querySelectorAll('.modal-overlay');
  for (const m of modals) {
    // Check if it has the stock take requests list
    if (m.querySelector('#stockTakeRequestsList') && m.style.display !== 'none') {
      return m;
    }
    // Also check by content (as a fallback)
    const container = m.querySelector('.modal-container');
    if (container && container.textContent.includes('Stock Take Approvals') && m.style.display !== 'none') {
      return m;
    }
  }
  return null;
}
// ==================== REPORT FUNCTIONS ====================

// Cache for reports
let storeReportCache = {};

async function getCachedReport(cacheKey, maxAgeMs = 5 * 60 * 1000) {
  try {
    const cached = storeReportCache[cacheKey];
    if (cached && (Date.now() - cached.timestamp) < maxAgeMs) {
      return cached.data;
    }
    return null;
  } catch (err) {
    console.warn('Cache read failed:', err);
    return null;
  }
}

async function setCachedReport(cacheKey, data) {
  try {
    storeReportCache[cacheKey] = {
      timestamp: Date.now(),
      data: data
    };
  } catch (err) {
    console.warn('Cache write failed:', err);
  }
}

function getReportCacheKey(store, employeeId, from, to, unsettledOnly) {
  return `report_${store}_${employeeId}_${from || 'none'}_${to || 'none'}_${unsettledOnly}`;
}

async function fetchSalesReportWithCache(store, employeeId, from, to, unsettledOnly, silent = false, forceRefresh = false) {
  const cacheKey = getReportCacheKey(store, employeeId, from, to, unsettledOnly);
  
  if (!forceRefresh) {
    const cached = await getCachedReport(cacheKey);
    if (cached) {
      if (!silent) {
        refreshReportInBackground(store, employeeId, from, to, unsettledOnly, cacheKey, silent);
      }
      return cached;
    }
  }
  
  const fresh = await fetchSalesReport(store, employeeId, from, to, unsettledOnly, silent);
  if (fresh) {
    await setCachedReport(cacheKey, fresh);
  }
  return fresh;
}

async function refreshReportInBackground(store, employeeId, from, to, unsettledOnly, cacheKey, silent) {
  try {
    const fresh = await fetchSalesReport(store, employeeId, from, to, unsettledOnly, true);
    if (fresh) {
      const cached = await getCachedReport(cacheKey);
      if (JSON.stringify(cached) !== JSON.stringify(fresh)) {
        await setCachedReport(cacheKey, fresh);
        const modal = document.getElementById('adminReportModal');
        if (modal && modal.style.display === 'flex') {
          await updateAdminReport(true);
        }
      }
    }
  } catch (err) {
    console.warn('Background refresh failed:', err);
  }
}

async function fetchSalesReport(store, employeeId, from, to, unsettledOnly, silent = false) {
  if (!silent) showLoading('Loading report...');
  try {
    console.log(`📊 Fetching sales report for store: ${store}, from: ${from}, to: ${to}`);

    let query = supabase
      .from('transactions')
      .select('*')
      .neq('refunded', true)
      .gt('total', 0);

    // If store filter is active, include transactions where the top-level
    // store matches OR the store_breakdown contains that store
    if (store && store !== 'all') {
      query = query.or(`store.eq.${store},store_breakdown.not.is.null`);
    }

    if (employeeId && employeeId !== 'all') {
      query = query.or(`employee_id.eq.${employeeId},sales_person_id.eq.${employeeId}`);
    }

    if (from) {
      const startISO = getLocalStartOfDayISO(from);
      if (startISO) query = query.gte('timestamp', startISO);
    }
    if (to) {
      const endISO = getLocalEndOfDayISO(to);
      if (endISO) query = query.lte('timestamp', endISO);
    }

    const { data, error } = await query;
    if (error) {
      console.error('❌ fetchSalesReport error:', error);
      throw error;
    }

    console.log(`📊 Found ${data?.length || 0} active transactions (excluding refunds)`);

    if (!data || data.length === 0) {
      console.log('ℹ️ No transactions found in date range');
      const emptyResult = {
        totalSales: 0, cashTotal: 0, cardTotal: 0, otherTotal: 0,
        alipayTotal: 0, refundTotal: 0, refundedTransactionCount: 0,
        transactionCount: 0, totalItems: 0, netTotal: 0
      };
      if (!silent) {
        document.getElementById('adminReportTotalSales').innerText = `RM 0.00`;
        document.getElementById('adminReportCashTotal').innerText = `RM 0.00`;
        document.getElementById('adminReportCardTotal').innerText = `RM 0.00`;
        document.getElementById('adminReportQRTotal').innerText = `RM 0.00`;
        document.getElementById('adminReportAlipayTotal').innerText = `RM 0.00`;
        document.getElementById('adminReportRefundTotal').innerText = `RM 0.00`;
        document.getElementById('adminReportRefundedBills').innerText = `0`;
        document.getElementById('adminReportTransactionCount').innerText = `0`;
        document.getElementById('adminReportTotalItems').innerText = `0`;
        const sysNetEl = document.getElementById('sysNetTotal');
        if (sysNetEl) sysNetEl.innerText = `RM 0.00`;
      }
      return emptyResult;
    }

    let totalSales = 0;
    let cashTotal = 0;
    let cardTotal = 0;
    let otherTotal = 0;
    let alipayTotal = 0;
    let refundTotal = 0;
    let totalItems = 0;
    let transactionCount = 0;

    for (const tx of data) {
      const txTotal = parseFloat(tx.total) || 0;
      const payment = tx.payment_method;

      let amountForThisStore = txTotal;
      let itemsForThisStore = 0;

      if (store && store !== 'all') {
        let breakdown = tx.store_breakdown;
        if (typeof breakdown === 'string') {
          try { breakdown = JSON.parse(breakdown); } catch(e) { breakdown = null; }
        }

        if (breakdown && typeof breakdown === 'object' && Object.keys(breakdown).length > 0) {
          if (breakdown[store]) {
            amountForThisStore = parseFloat(breakdown[store].total) || 0;
            const items = breakdown[store].items || [];
            for (const it of items) {
              itemsForThisStore += parseInt(it.quantity) || 0;
            }
          } else {
            // Store not present in multi-store breakdown -> skip
            continue;
          }
        } else if (tx.store !== store) {
          continue;
        } else {
          if (tx.items && Array.isArray(tx.items)) {
            for (const item of tx.items) {
              itemsForThisStore += parseInt(item.quantity) || 0;
            }
          }
        }
      } else {
        if (tx.items && Array.isArray(tx.items)) {
          for (const item of tx.items) {
            itemsForThisStore += parseInt(item.quantity) || 0;
          }
        }
      }

      totalSales += amountForThisStore;
      transactionCount++;
      totalItems += itemsForThisStore;

      if (payment === 'Cash' || payment === 'cash') {
        cashTotal += amountForThisStore;
      } else if (payment === 'Card' || payment === 'card') {
        cardTotal += amountForThisStore;
      } else if (payment === 'QR Pay' || payment === 'qr' || payment === 'QR') {
        otherTotal += amountForThisStore;
      } else if (payment === 'Alipay' || payment === 'alipay') {
        alipayTotal += amountForThisStore;
      } else {
        otherTotal += amountForThisStore;
      }
    }

    const netTotal = totalSales;

    console.log(`💰 Total Sales (for store "${store}"): RM ${totalSales.toFixed(2)}`);
    console.log(`💰 Net Total: RM ${netTotal.toFixed(2)}`);

    // ✅ Refund count (informational)
    const refundedTransactionIds = new Set();
    try {
      let refundQuery = supabase
        .from('transactions')
        .select('refund_of')
        .lt('total', 0);

      if (store && store !== 'all') {
        refundQuery = refundQuery.or(`store.eq.${store},store_breakdown.not.is.null`);
      }

      const { data: refundData, error: refundError } = await refundQuery;
      if (!refundError && refundData) {
        refundData.forEach(tx => {
          if (tx.refund_of) refundedTransactionIds.add(tx.refund_of);
        });
      }
    } catch (e) {
      console.warn('Refund count query failed:', e);
    }

    const totals = {
      totalSales: totalSales,
      cashTotal: cashTotal,
      cardTotal: cardTotal,
      otherTotal: otherTotal,
      alipayTotal: alipayTotal,
      refundTotal: 0,
      refundedTransactionCount: refundedTransactionIds.size,
      transactionCount: transactionCount,
      totalItems: totalItems,
      netTotal: netTotal
    };

    if (!silent) {
      document.getElementById('adminReportTotalSales').innerText = `RM ${totalSales.toFixed(2)}`;
      document.getElementById('adminReportCashTotal').innerText = `RM ${cashTotal.toFixed(2)}`;
      document.getElementById('adminReportCardTotal').innerText = `RM ${cardTotal.toFixed(2)}`;
      document.getElementById('adminReportQRTotal').innerText = `RM ${otherTotal.toFixed(2)}`;
      document.getElementById('adminReportAlipayTotal').innerText = `RM ${alipayTotal.toFixed(2)}`;
      document.getElementById('adminReportRefundTotal').innerText = `RM 0.00`;
      document.getElementById('adminReportRefundedBills').innerText = refundedTransactionIds.size || 0;
      document.getElementById('adminReportTransactionCount').innerText = transactionCount || 0;
      document.getElementById('adminReportTotalItems').innerText = totalItems || 0;

      const sysNetTotal = document.getElementById('sysNetTotal');
      if (sysNetTotal) sysNetTotal.innerText = `RM ${netTotal.toFixed(2)}`;

      document.getElementById('actualCash').value = cashTotal.toFixed(2);
      document.getElementById('actualCard').value = cardTotal.toFixed(2);
      document.getElementById('actualQR').value = otherTotal.toFixed(2);
      document.getElementById('actualAlipay').value = alipayTotal.toFixed(2);
    }

    return totals;

  } catch (err) {
    console.error('❌ fetchSalesReport error:', err);
    if (!silent) await showAlertModal('Error', 'Failed to load report: ' + err.message);
    return null;
  } finally {
    if (!silent) hideLoading();
  }
}
// ✅ NEW: Build a visual summary of which stores the current cart splits across
function buildCartStoreSummary() {
  if (!cart || cart.length === 0) return null;

  const storeSummary = {}; // { store_id: { items: [], total: 0 } }

  cart.forEach(item => {
    const storeId = item.storeId || getStoreForProduct(item.product);

    // Compute item total the same way updateCartUI does
    let itemTotal = 0;
    const isThreeStateItem = item.product.category === "CAR AROMATIC" ||
                             item.product.category === "15ML PERFUME EDP";
    const isTwoStateItem = item.product.category === "100ML PERFUME EDP" ||
                           item.product.category === "50ML PERFUME EDP";

    if (isThreeStateItem) {
      if (item.offerState === 1) {
        const specialCount = Math.min(item.specialQuantity || 1, item.quantity);
        const regularCount = item.quantity - specialCount;
        itemTotal = (regularCount * item.product.price) + (specialCount * (item.specialPrice || 0));
      } else if (item.offerState === 2) {
        const freeCount = Math.min(1, item.quantity);
        itemTotal = (item.quantity - freeCount) * item.product.price;
      } else {
        itemTotal = item.quantity * item.product.price;
      }
    } else if (isTwoStateItem) {
      const freeCount = Math.min(item.freeQuantity || 0, item.quantity);
      itemTotal = (item.quantity - freeCount) * item.product.price;
    } else if (item.isSpecialOffer && item.specialPriceActive) {
      const specialCount = Math.min(item.specialQuantity || 1, item.quantity);
      const regularCount = item.quantity - specialCount;
      itemTotal = (regularCount * item.product.price) + (specialCount * (item.specialPrice || 0));
    } else {
      const freeCount = item.freeQuantity || 0;
      itemTotal = (item.quantity - freeCount) * item.product.price;
    }

    if (!storeSummary[storeId]) {
      storeSummary[storeId] = { items: [], total: 0, quantity: 0 };
    }
    storeSummary[storeId].items.push(item);
    storeSummary[storeId].total += itemTotal;
    storeSummary[storeId].quantity += item.quantity;
  });

  return storeSummary;
}

// ✅ NEW: Render the store split banner in the cart
function renderCartStoreSplit() {
  const container = document.getElementById('cartStoreSplit');
  if (!container) return;

  if (!cart || cart.length === 0) {
    container.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  const summary = buildCartStoreSummary();
  if (!summary) {
    container.style.display = 'none';
    return;
  }

  const storeIds = Object.keys(summary);

  // If only 1 store → hide the banner (no split)
  if (storeIds.length <= 1) {
    container.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  // Build the visual list
  let html = `
    <div style="background: linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%);
                border: 1px solid #bfdbfe; border-radius: 16px;
                padding: 10px 14px; margin: 8px 0 12px 0;">
      <div style="font-size: 0.8rem; font-weight: 700; color: #1e40af;
                  margin-bottom: 6px; display: flex; align-items: center; gap: 6px;">
        <span>📦</span> This sale will split across ${storeIds.length} stores
      </div>
      <div style="display: flex; flex-wrap: wrap; gap: 8px;">
  `;

  storeIds.forEach(storeId => {
    const data = summary[storeId];
    const s = stores.find(x => x.store_id === storeId);
    const name = s ? s.name : storeId;
    const emoji = getStoreEmoji(storeId);

    html += `
      <div style="background: white; border-radius: 12px; padding: 6px 12px;
                  border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 6px;
                  font-size: 0.8rem;">
        <span>${emoji}</span>
        <span style="font-weight: 600; color: #0f172a;">${escapeHtml(name)}</span>
        <span style="color: #64748b;">•</span>
        <span style="color: #64748b;">${data.quantity} item${data.quantity > 1 ? 's' : ''}</span>
        <span style="color: #64748b;">•</span>
        <span style="font-weight: 700; color: #2c7a4b;">RM ${data.total.toFixed(2)}</span>
      </div>
    `;
  });

  html += `
      </div>
      <div style="font-size: 0.7rem; color: #64748b; margin-top: 6px;">
        Stock will be deducted from each store's own column.
      </div>
    </div>
  `;

  container.innerHTML = html;
  container.style.display = 'block';
}
async function fetchSalesChartData(store, employeeId, from, to) {
  try {
    let query = supabase
      .from('transactions')
      .select('*');
    
    if (store && store !== 'all') query = query.eq('store', store);
    if (employeeId && employeeId !== 'all') query = query.or(`employee_id.eq.${employeeId},sales_person_id.eq.${employeeId}`);
    if (from) query = query.gte('timestamp', getLocalStartOfDayISO(from));
    if (to) query = query.lte('timestamp', getLocalEndOfDayISO(to));
    
    const { data, error } = await query;
    if (error) throw error;
    
    if (currentEmployee && currentEmployee.isAdmin) {
      const storeTotals = {};
      data.forEach(tx => {
        const total = parseFloat(tx.total) || 0;
        if (total > 0) {
          const storeName = tx.store || 'Unknown';
          storeTotals[storeName] = (storeTotals[storeName] || 0) + total;
        }
      });
      
      const storeCanvas = document.getElementById('storeChart');
      if (storeCanvas) {
        if (window.storeChart && typeof window.storeChart.destroy === 'function') window.storeChart.destroy();
        const storeLabels = Object.keys(storeTotals);
        const storeData = Object.values(storeTotals);
        if (storeLabels.length > 0) {
          storeCanvas.style.display = 'block';
          const ctx = storeCanvas.getContext('2d');
          window.storeChart = new Chart(ctx, {
            type: 'bar',
            data: { labels: storeLabels, datasets: [{ label: 'Sales (RM)', data: storeData, backgroundColor: 'rgba(54,162,235,0.6)', borderColor: 'rgba(54,162,235,1)', borderWidth: 1 }] },
            options: { responsive: true, maintainAspectRatio: true, scales: { y: { beginAtZero: true, title: { display: true, text: 'RM' } } } }
          });
        } else {
          storeCanvas.style.display = 'none';
        }
      }
    }
    
    const dayCanvas = document.getElementById('dayChart');
    if (dayCanvas) {
      if (window.dayChart && typeof window.dayChart.destroy === 'function') window.dayChart.destroy();
      
      // Aggregate by day
      const dayTotals = {};
      data.forEach(tx => {
        const total = parseFloat(tx.total) || 0;
        if (total > 0) {
          const date = new Date(tx.timestamp);
          const dateKey = getLocalDateString(date);
          dayTotals[dateKey] = (dayTotals[dateKey] || 0) + total;
        }
      });
      
      const sortedDates = Object.keys(dayTotals).sort();
      const labels = sortedDates;
      const chartData = sortedDates.map(d => dayTotals[d] || 0);
      
      if (labels.length > 0) {
        dayCanvas.style.display = 'block';
        const ctx = dayCanvas.getContext('2d');
        window.dayChart = new Chart(ctx, {
          type: 'bar',
          data: { labels: labels, datasets: [{ label: 'Sales by Day (RM)', data: chartData, backgroundColor: 'rgba(75,192,192,0.6)', borderColor: 'rgba(75,192,192,1)', borderWidth: 1 }] },
          options: { responsive: true, maintainAspectRatio: true, scales: { y: { beginAtZero: true, title: { display: true, text: 'RM' } } } }
        });
      } else {
        dayCanvas.style.display = 'none';
      }
    }
    
    return { success: true };
  } catch (err) {
    console.error('fetchSalesChartData error:', err);
    return null;
  }
}

async function fetchProductSalesReport(store, employeeId, from, to) {
  try {
    console.log('Fetching product sales report...');
    console.log('Store filter:', store);
    console.log('Employee ID (sales_person_id):', employeeId);
    
    let query = supabase
      .from('transactions')
      .select('*')
      .gt('total', 0);  // Exclude refunds
    
    // Only filter by store if it's NOT 'all'
    if (store && store !== 'all') {
      query = query.eq('store', store);
      console.log('Filtering by store:', store);
    } else {
      console.log('Getting ALL stores');
    }
    
    // Filter by sales_person_id or employee_id if provided
    if (employeeId && employeeId !== 'all') {
      query = query.or(`employee_id.eq.${employeeId},sales_person_id.eq.${employeeId}`);
    }
    
    if (from) {
      query = query.gte('timestamp', getLocalStartOfDayISO(from));
    }
    if (to) {
      query = query.lte('timestamp', getLocalEndOfDayISO(to));
    }
    
    const { data, error } = await query;
    if (error) throw error;
    
    console.log('Found transactions:', data ? data.length : 0);
    
    // ✅ Safety check - if no data, return empty array
    if (!data || data.length === 0) {
      console.log('No transactions found');
      return [];
    }
    
    const productMap = new Map();
    let totalPaidItems = 0;
    
    for (let i = 0; i < data.length; i++) {
      const receipt = data[i];
      if (receipt.total < 0) continue;
      if (receipt.refunded === true) continue;
      if (!receipt.items || !Array.isArray(receipt.items) || receipt.items.length === 0) continue;
      
      const luckyDrawDiscount = parseFloat(receipt.discount) || 0;
      const carPromoDiscount = parseFloat(receipt.buy2_free1_discount) || 0;
      const perfumePromoDiscount = parseFloat(receipt.buy3_free1_discount) || 0;
      const customDiscount = parseFloat(receipt.custom_discount) || 0;
      const staffDiscount = parseFloat(receipt.staff_discount) || 0;
      const otherDiscounts = luckyDrawDiscount + customDiscount + staffDiscount;
      
      const paidItems = [];
      let originalSubtotal = 0;
      
      for (let j = 0; j < receipt.items.length; j++) {
        const item = receipt.items[j];
        const price = parseFloat(item.price) || 0;
        const quantity = parseInt(item.quantity) || 0;
        const freeQuantity = parseInt(item.free_quantity) || 0;
        const paidQty = quantity - freeQuantity;
        
        if (paidQty <= 0) continue;
        
        totalPaidItems = totalPaidItems + paidQty;
        
        const origTotal = paidQty * price;
        originalSubtotal = originalSubtotal + origTotal;
        paidItems.push({
          id: item.id,
          name: item.name,
          category: item.category || "Uncategorized",
          paidQty: paidQty,
          origTotal: origTotal,
          price: price
        });
      }
      
      if (paidItems.length === 0) continue;
      
      if (carPromoDiscount > 0) {
        const targetItem = paidItems.find(function(item) { return item.category === "CAR AROMATIC"; });
        if (targetItem) {
          const newTotal = Math.max(0, targetItem.origTotal - carPromoDiscount);
          targetItem.origTotal = newTotal;
        }
      }
      
      if (perfumePromoDiscount > 0) {
        const targetItem = paidItems.find(function(item) { return item.category === "15ML PERFUME EDP"; });
        if (targetItem) {
          const newTotal = Math.max(0, targetItem.origTotal - perfumePromoDiscount);
          targetItem.origTotal = newTotal;
        }
      }
      
      if (otherDiscounts > 0 && originalSubtotal > 0) {
        const ratio = 1 - (otherDiscounts / originalSubtotal);
        for (let k = 0; k < paidItems.length; k++) {
          paidItems[k].origTotal = paidItems[k].origTotal * ratio;
        }
      }
      
      for (let k = 0; k < paidItems.length; k++) {
        const item = paidItems[k];
        const id = item.id;
        if (productMap.has(id)) {
          const existing = productMap.get(id);
          existing.quantity = existing.quantity + item.paidQty;
          existing.total = existing.total + item.origTotal;
        } else {
          productMap.set(id, {
            name: item.name,
            category: item.category,
            quantity: item.paidQty,
            total: item.origTotal
          });
        }
      }
    }
    
    const productsArray = Array.from(productMap.values())
      .filter(function(p) { return p.quantity > 0; })
      .sort(function(a, b) { return b.quantity - a.quantity; });
    
    console.log('Product breakdown:', productsArray.length, 'products found');
    console.log('Total paid items:', totalPaidItems);
    
    return productsArray;
    
  } catch (err) {
    console.error('fetchProductSalesReport error:', err);
    return [];
  }
}

async function fetchEmployeeSalesData(store, from, to) {
  try {
    let query = supabase
      .from('transactions')
      .select('employee_id, total');
    
    if (store && store !== 'all') query = query.eq('store', store);
    if (from) query = query.gte('timestamp', getLocalStartOfDayISO(from));
    if (to) query = query.lte('timestamp', getLocalEndOfDayISO(to));
    
    const { data, error } = await query;
    if (error) throw error;
    
    // Aggregate by employee_id
    const employeeMap = {};
    data.forEach(tx => {
      const id = tx.employee_id || 'Unknown';
      const total = parseFloat(tx.total) || 0;
      if (total > 0) {
        employeeMap[id] = (employeeMap[id] || 0) + total;
      }
    });
    
    // Convert IDs to names using cached employees
    const labels = Object.keys(employeeMap).map(id => {
      const emp = cachedEmployees.find(e => String(e.id) === String(id));
      return emp ? emp.name : id;
    });
    const salesData = Object.values(employeeMap);
    
    return { labels, data: salesData };
  } catch(err) { 
    console.error('fetchEmployeeSalesData error:', err); 
    return null; 
  }
}



function renderProductDetails(productsData) {
  const tbody = document.getElementById('productDetailsBody');
  if (!tbody) return;
  
  // ✅ Add safety check for productsData
  if (!productsData || !Array.isArray(productsData)) {
    tbody.innerHTML = `<tr>
      <td colspan="3" style="text-align: center; padding: 30px; color: #94a3b8;">
        📭 No product data available.
      </td>
    </tr>`;
    return;
  }
  
  const sortedData = [...productsData].sort((a, b) => b.quantity - a.quantity);
  
  if (sortedData.length === 0) {
    tbody.innerHTML = `<tr>
      <td colspan="3" style="text-align: center; padding: 30px; color: #94a3b8;">
        📭 No products sold in this period.<br>
        <span style="font-size: 0.85rem;">Try adjusting your date range or check if there are sales.</span>
      </td>
    </tr>`;
    return;
  }
  
  let html = '';
  let totalQuantity = 0;
  let totalRevenue = 0;
  
  sortedData.forEach(p => {
    totalQuantity += p.quantity;
    totalRevenue += p.total;
    html += `<tr>
      <td>${escapeHtml(p.name)}</td>
      <td style="text-align: right;">${p.quantity}</td>
      <td style="text-align: right;">RM ${p.total.toFixed(2)}</td>
    </tr>`;
  });
  
  // Add summary row with correct totals
  html += `<tr style="font-weight: 700; border-top: 2px solid #e2e8f0; background: #f1f5f9;">
    <td style="text-align: right; font-size: 1.1rem;">📊 TOTAL</td>
    <td style="text-align: right; font-size: 1.1rem; color: #0f172a;">${totalQuantity}</td>
    <td style="text-align: right; font-size: 1.1rem; color: #2c7a4b;">RM ${totalRevenue.toFixed(2)}</td>
  </tr>`;
  
  // Add note if there's a discrepancy
  const totalItemsDisplay = document.getElementById('adminReportTotalItems');
  if (totalItemsDisplay) {
    const reportedTotal = parseInt(totalItemsDisplay.innerText) || 0;
    if (reportedTotal !== totalQuantity) {
      html += `<tr>
        <td colspan="3" style="text-align: center; padding: 8px; color: #f59e0b; font-size: 0.85rem;">
          ⚠️ Note: ${reportedTotal} items total (includes free gifts), ${totalQuantity} paid items shown above
        </td>
      </tr>`;
    }
  }
  
  tbody.innerHTML = html;
}

function updateStoreCard(storeId, salesReport, empData) {
  // ✅ Find the card by store ID
  const card = document.querySelector(`.store-summary-card[data-store="${storeId}"]`);
  if (!card || !salesReport) return;
  
  // ✅ Get the store name dynamically
  const store = stores.find(s => s.store_id === storeId);
  const storeName = store ? store.name : storeId;
  const emoji = getStoreEmoji(storeId);
  
  card.querySelector('.store-name').innerHTML = `${emoji} ${escapeHtml(storeName)}`;
  card.querySelector('.store-total').innerHTML = `Total Sales: RM ${salesReport.totalSales.toFixed(2)}`;
  card.querySelector('.store-cash').innerHTML = `💵 Cash: RM ${salesReport.cashTotal.toFixed(2)}`;
  card.querySelector('.store-card').innerHTML = `💳 Card: RM ${salesReport.cardTotal.toFixed(2)}`;
  card.querySelector('.store-qr').innerHTML = `📱 QR Pay: RM ${salesReport.otherTotal.toFixed(2)}`;
  card.querySelector('.store-alipay').innerHTML = `💸 Alipay: RM ${salesReport.alipayTotal.toFixed(2)}`;
  card.querySelector('.store-refund').innerHTML = `❌ Refunds: RM ${Math.abs(salesReport.refundTotal).toFixed(2)}`;
  card.querySelector('.store-refunded-bills').innerHTML = `📄 Refunded Bills: ${salesReport.refundedTransactionCount || 0}`;
  card.querySelector('.store-transactions').innerHTML = `Transactions: ${salesReport.transactionCount || 0}`;
  card.querySelector('.store-items-sold').innerHTML = `Items Sold: ${salesReport.totalItems || 0}`;

  const empListDiv = card.querySelector('.employee-list');
  if (empData && empData.labels && empData.labels.length) {
    let html = '';
    for (let i = 0; i < empData.labels.length; i++) {
      html += `<div class="employee-row">
                  <span class="employee-name">${escapeHtml(empData.labels[i])}</span>
                  <span class="employee-sales">RM ${empData.data[i].toFixed(2)}</span>
                </div>`;
    }
    empListDiv.innerHTML = html;
  } else {
    empListDiv.innerHTML = '<div style="color:#94a3b8;">No employee sales</div>';
  }
}

function attachStoreCardClickListeners() {
  const cards = document.querySelectorAll('.store-summary-card');
  cards.forEach(card => {
    if (card._cardClickHandler) {
      card.removeEventListener('click', card._cardClickHandler);
    }
    const store = card.getAttribute('data-store');
    const handler = (e) => {
      openStoreCardModal(store);
    };
    card.addEventListener('click', handler);
    card._cardClickHandler = handler;
    card.style.cursor = 'pointer';
  });
}

function getStoreCardData(storeName) {
  const card = document.querySelector(`.store-summary-card[data-store="${storeName}"]`);
  if (!card) return null;
  
  const totalSales = card.querySelector('.store-total')?.innerText || 'Total Sales: RM 0.00';
  const cash = card.querySelector('.store-cash')?.innerHTML || '💵 Cash: RM 0.00';
  const cardPayment = card.querySelector('.store-card')?.innerHTML || '💳 Card: RM 0.00';
  const qr = card.querySelector('.store-qr')?.innerHTML || '📱 QR Pay: RM 0.00';
  const alipay = card.querySelector('.store-alipay')?.innerHTML || '💸 Alipay: RM 0.00';
  const refund = card.querySelector('.store-refund')?.innerHTML || '❌ Refunds: RM 0.00';
  const refundedBills = card.querySelector('.store-refunded-bills')?.innerHTML || '📄 Refunded Bills: 0';
  const transactions = card.querySelector('.store-transactions')?.innerHTML || 'Transactions: 0';
  const itemsSold = card.querySelector('.store-items-sold')?.innerHTML || 'Items Sold: 0';
  const employeeList = card.querySelector('.employee-list')?.innerHTML || '<div>No employee sales</div>';
  const storeNameDisplay = card.querySelector('.store-name')?.innerHTML || storeName;
  
  return {
    storeNameDisplay,
    totalSales,
    cash,
    cardPayment,
    qr,
    alipay,
    refund,
    refundedBills,
    transactions,
    itemsSold,
    employeeList
  };
}

// Dynamic store order from Supabase
let storeOrder = [];

// ============================================================
// UPDATE STORE ORDER (For Swipeable Cards)
// ============================================================

function updateStoreOrder() {
  storeOrder = sortStoresWithMasterFirst(stores).map(s => s.store_id);
  console.log('📋 Updated store order:', storeOrder);
}
let currentCardIndex = 0;
let touchStartX = 0;
let touchEndX = 0;

function renderCardModalContent(index) {
  const storeName = storeOrder[index];
  const data = getStoreCardData(storeName);
  if (!data) return;
  
  const container = document.getElementById('cardModalContent');
  if (!container) return;
  
  container.style.width = '100%';
  container.style.padding = '20px';
  
  container.innerHTML = `
    <div style="background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%); border-radius: 32px; padding: 28px 20px; margin-bottom: 24px; text-align: center; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
      <div style="font-size: 2rem; font-weight: 700; margin-bottom: 12px;">🏪 ${data.storeNameDisplay}</div>
      <div style="font-size: 2.8rem; font-weight: 800; color: #2c7a4b;">${data.totalSales}</div>
    </div>
    <div style="background: white; border-radius: 32px; padding: 24px 20px; margin-bottom: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
      <div style="font-size: 1.6rem; font-weight: 700; margin-bottom: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px;">💵 Payment Breakdown</div>
      <div style="font-size: 1.3rem; margin: 16px 0; display: flex; justify-content: space-between; flex-wrap: wrap;">${data.cash}</div>
      <div style="font-size: 1.3rem; margin: 16px 0; display: flex; justify-content: space-between; flex-wrap: wrap;">${data.cardPayment}</div>
      <div style="font-size: 1.3rem; margin: 16px 0; display: flex; justify-content: space-between; flex-wrap: wrap;">${data.qr}</div>
      <div style="font-size: 1.3rem; margin: 16px 0; display: flex; justify-content: space-between; flex-wrap: wrap;">${data.alipay}</div>
      <div style="font-size: 1.3rem; margin: 16px 0; display: flex; justify-content: space-between; flex-wrap: wrap; color: #dc2626;">${data.refund}</div>
    </div>
    <div style="background: white; border-radius: 32px; padding: 24px 20px; margin-bottom: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
      <div style="font-size: 1.6rem; font-weight: 700; margin-bottom: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px;">📊 Statistics</div>
      <div style="font-size: 1.3rem; margin: 16px 0;">${data.refundedBills}</div>
      <div style="font-size: 1.3rem; margin: 16px 0;">${data.transactions}</div>
      <div style="font-size: 1.3rem; margin: 16px 0;">${data.itemsSold}</div>
    </div>
    <div style="background: white; border-radius: 32px; padding: 24px 20px; margin-bottom: 24px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
      <div style="font-size: 1.6rem; font-weight: 700; margin-bottom: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px;">👥 Employee Sales</div>
      <div class="employee-swipe-list" style="max-height: 400px; overflow-y: auto; font-size: 1.2rem;">${data.employeeList}</div>
    </div>
  `;
  
  const indicator = document.getElementById('cardIndicator');
  if (indicator) {
    indicator.innerText = `${index + 1} / ${storeOrder.length}`;
    indicator.style.fontSize = '1.4rem';
    indicator.style.fontWeight = '600';
    indicator.style.padding = '12px';
  }
}

function openStoreCardModal(storeName) {
  currentCardIndex = storeOrder.indexOf(storeName);
  if (currentCardIndex === -1) currentCardIndex = 0;
  renderCardModalContent(currentCardIndex);
  document.getElementById('storeCardModal').style.display = 'flex';
}

function closeStoreCardModal() {
  document.getElementById('storeCardModal').style.display = 'none';
}

function nextCard() {
  if (currentCardIndex + 1 < storeOrder.length) {
    currentCardIndex++;
    renderCardModalContent(currentCardIndex);
  }
}

function prevCard() {
  if (currentCardIndex - 1 >= 0) {
    currentCardIndex--;
    renderCardModalContent(currentCardIndex);
  }
}

function attachSwipeListeners() {
  const modalContent = document.getElementById('cardModalContent');
  if (!modalContent) return;
  
  modalContent.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  
  modalContent.addEventListener('touchend', (e) => {
    touchEndX = e.changedTouches[0].screenX;
    const swipeDistance = touchEndX - touchStartX;
    if (Math.abs(swipeDistance) > 50) {
      if (swipeDistance > 0) {
        prevCard();
      } else {
        nextCard();
      }
    }
  });
}

async function getCachedStoreReport(store, from, to) {
  const key = `store_${store}_${from}_${to}`;
  const cached = storeReportCache[key];
  if (cached && (Date.now() - cached.timestamp) < 30000) {
    return cached.data;
  }
  return null;
}

function setCachedStoreReport(store, from, to, data) {
  const key = `store_${store}_${from}_${to}`;
  storeReportCache[key] = {
    timestamp: Date.now(),
    data: data
  };
}

async function updateAdminReport(forceRefresh = false) {
  const shouldForce = forceRefresh === true;
  let store, employeeId;
  if (currentEmployee.isAdmin) {
    store = document.getElementById('adminReportStoreSelect').value;
    employeeId = document.getElementById('adminReportEmployeeSelect').value;
  } else {
    store = 'all';
    employeeId = currentEmployee.id;
  }

  const range = document.getElementById('adminReportDateRangeSelect').value;
  let from = null, to = null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (range === 'today') {
    from = to = getLocalDateString(today);
  } else if (range === 'week') {
    const end = new Date(today);
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    from = getLocalDateString(start);
    to = getLocalDateString(end);
  } else if (range === 'month') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    from = getLocalDateString(start);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    to = getLocalDateString(end);
  } else if (range === 'year') {
    const start = new Date(today.getFullYear(), 0, 1);
    from = getLocalDateString(start);
    const end = new Date(today.getFullYear(), 11, 31);
    to = getLocalDateString(end);
  } else if (range === 'custom') {
    from = document.getElementById('adminReportFromDate').value;
    to = document.getElementById('adminReportToDate').value;
    if (!from || !to) return;
  }

  const totals = await fetchSalesReportWithCache(store, employeeId, from, to, false, true, shouldForce);
  if (!totals) return;

  document.getElementById('adminReportTotalSales').innerText = `RM ${totals.totalSales.toFixed(2)}`;
  document.getElementById('adminReportCashTotal').innerText = `RM ${totals.cashTotal.toFixed(2)}`;
  document.getElementById('adminReportCardTotal').innerText = `RM ${totals.cardTotal.toFixed(2)}`;
  document.getElementById('adminReportQRTotal').innerText = `RM ${totals.otherTotal.toFixed(2)}`;
  document.getElementById('adminReportAlipayTotal').innerText = `RM ${totals.alipayTotal.toFixed(2)}`;
  document.getElementById('adminReportRefundTotal').innerText = `RM ${Math.abs(totals.refundTotal).toFixed(2)}`;
  document.getElementById('adminReportRefundedBills').innerText = totals.refundedTransactionCount || 0;
  document.getElementById('adminReportTransactionCount').innerText = totals.transactionCount || 0;
  document.getElementById('adminReportTotalItems').innerText = totals.totalItems || 0;

  const productData = await fetchProductSalesReport(store, employeeId, from, to);
  lastProductData = productData;
  if (productDetailsVisible) renderProductDetails(lastProductData);

  const storeBreakdownDiv = document.getElementById('storeBreakdownContainer');
  if (currentEmployee.isAdmin) {
    storeBreakdownDiv.style.display = 'block';
    
    // ✅ DYNAMIC: Get all active stores (Master Store first)
    const activeStores = sortStoresWithMasterFirst(stores.filter(s => s.is_active !== false));
    const storeIds = activeStores.map(s => s.store_id);

    let needFetch = forceRefresh;
    for (const storeId of storeIds) {
      const cached = await getCachedStoreReport(storeId, from, to);
      if (!cached) needFetch = true;
    }

    if (needFetch) {
      storeIds.forEach(storeId => {
        const card = document.querySelector(`.store-summary-card[data-store="${storeId}"]`);
        if (card) {
          card.querySelector('.store-total').innerHTML = '<span class="report-loading-spinner" style="width:16px;height:16px;"></span> Loading...';
          card.querySelector('.store-cash').innerHTML = '💵 Loading...';
          card.querySelector('.store-card').innerHTML = '💳 Loading...';
          card.querySelector('.store-qr').innerHTML = '📱 Loading...';
          card.querySelector('.store-alipay').innerHTML = '💸 Loading...';
          card.querySelector('.store-refund').innerHTML = '❌ Loading...';
          card.querySelector('.store-refunded-bills').innerHTML = '📄 Loading...';
          card.querySelector('.store-transactions').innerHTML = 'Loading...';
          card.querySelector('.store-items-sold').innerHTML = 'Loading...';
          card.querySelector('.employee-list').innerHTML = '<div class="report-loading-spinner" style="width:16px;height:16px;"></div>';
        }
      });
    } else {
      for (const storeId of storeIds) {
        const cached = await getCachedStoreReport(storeId, from, to);
        if (cached) {
          updateStoreCard(storeId, cached.salesReport, cached.employeeData);
        }
      }
    }

    // Fetch data for all stores in parallel
    const fetchStoreData = async (storeId) => {
      const [salesReport, empData] = await Promise.all([
        fetchSalesReport(storeId, 'all', from, to, false, true),
        fetchEmployeeSalesData(storeId, from, to)
      ]);
      return { storeId, salesReport, empData };
    };

    const results = await Promise.all(storeIds.map(fetchStoreData));
    for (const { storeId, salesReport, empData } of results) {
      updateStoreCard(storeId, salesReport, empData);
      setCachedStoreReport(storeId, from, to, { salesReport, employeeData: empData });
    }
    attachStoreCardClickListeners();
  } else {
    storeBreakdownDiv.style.display = 'none';
  }

  await fetchSalesChartData(store, employeeId, from, to);
}

async function openReportsModal() {
  closeSideMenu();
  if (!currentEmployee) return;

  const modal = document.getElementById('adminReportModal');
  if (!modal) return;
  modal.style.display = 'flex';

  function hidePaymentRowsForNonAdmin() {
    if (!currentEmployee || currentEmployee.isAdmin) return;
    const paymentRows = document.querySelectorAll('#adminReportModal .stat-item.breakdown');
    paymentRows.forEach(row => row.style.display = 'none');
  }

  const storeBreakdownDiv = document.getElementById('storeBreakdownContainer');
  const reportFiltersDiv = document.querySelector('#adminReportModal .report-filters');
  const productToggle = document.getElementById('toggleProductDetailsBtn');
  const nonAdminDateRangeDiv = document.getElementById('nonAdminDateRange');

  const todayStr = getLocalDateString(new Date());

  if (currentEmployee.isAdmin) {
    if (storeBreakdownDiv) storeBreakdownDiv.style.display = 'block';
    if (reportFiltersDiv) reportFiltersDiv.style.display = 'flex';
    if (productToggle) productToggle.style.display = 'block';
    if (nonAdminDateRangeDiv) nonAdminDateRangeDiv.style.display = 'none';

    const allStatItems = document.querySelectorAll('#adminReportModal .stat-item');
    allStatItems.forEach(item => item.style.display = 'flex');

    const ownSalesRow = document.getElementById('nonAdminOwnSalesStatRow');
    const onBehalfRow = document.getElementById('nonAdminOnBehalfStatRow');
    if (ownSalesRow) ownSalesRow.style.display = 'none';
    if (onBehalfRow) onBehalfRow.style.display = 'none';
    const totalSalesLabel = document.getElementById('adminReportTotalSalesLabel');
    if (totalSalesLabel) totalSalesLabel.innerText = 'Total Sales:';
    
    // ✅ DYNAMIC: Populate store dropdown with all active stores
    const adminReportStoreSelect = document.getElementById('adminReportStoreSelect');
    if (adminReportStoreSelect) {
      const currentValue = adminReportStoreSelect.value;
      adminReportStoreSelect.innerHTML = '<option value="all">All Stores</option>';
      const activeStores = sortStoresWithMasterFirst(stores.filter(s => s.is_active !== false));
      activeStores.forEach(store => {
        const option = document.createElement('option');
        option.value = store.store_id;
        option.textContent = store.name;
        adminReportStoreSelect.appendChild(option);
      });
      // Restore selection if possible
      if (currentValue && Array.from(adminReportStoreSelect.options).some(opt => opt.value === currentValue)) {
        adminReportStoreSelect.value = currentValue;
      }
    }
  } else {
    if (storeBreakdownDiv) storeBreakdownDiv.style.display = 'none';
    if (reportFiltersDiv) reportFiltersDiv.style.display = 'none';
    const nonAdminCardsDiv = document.getElementById('nonAdminStatsCards');
    if (nonAdminCardsDiv) nonAdminCardsDiv.style.display = 'block';
    if (productToggle) productToggle.style.display = 'block';
    if (nonAdminDateRangeDiv) nonAdminDateRangeDiv.style.display = 'block';

    const ownSalesRow = document.getElementById('nonAdminOwnSalesStatRow');
    const onBehalfRow = document.getElementById('nonAdminOnBehalfStatRow');
    if (ownSalesRow) ownSalesRow.style.display = 'flex';
    if (onBehalfRow) onBehalfRow.style.display = 'flex';

    const totalSalesLabel = document.getElementById('adminReportTotalSalesLabel');
    if (totalSalesLabel) totalSalesLabel.innerText = 'Total Sales:';

    hidePaymentRowsForNonAdmin();

    const rangeSelect = document.getElementById('nonAdminDateRangeSelect');
    const customDiv = document.getElementById('nonAdminCustomDateRange');
    const fromDate = document.getElementById('nonAdminFromDate');
    const toDate = document.getElementById('nonAdminToDate');
    const applyBtn = document.getElementById('applyNonAdminDateBtn');

    async function refreshNonAdmin() {
      const range = rangeSelect.value;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let from, to;
      if (range === 'today') {
        from = to = getLocalDateString(today);
      } else if (range === 'week') {
        const day = today.getDay();
        const diff = day === 0 ? 6 : day - 1;
        const start = new Date(today);
        start.setDate(today.getDate() - diff);
        from = getLocalDateString(start);
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        to = getLocalDateString(end);
      } else if (range === 'month') {
        const start = new Date(today.getFullYear(), today.getMonth(), 1);
        from = getLocalDateString(start);
        const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        to = getLocalDateString(end);
      } else if (range === 'year') {
        const start = new Date(today.getFullYear(), 0, 1);
        from = getLocalDateString(start);
        const end = new Date(today.getFullYear(), 11, 31);
        to = getLocalDateString(end);
      } else if (range === 'custom') {
        from = fromDate.value;
        to = toDate.value;
        if (!from || !to) return;
      }
      const breakdown = await updateNonAdminReport(from, to);
      await updateNonAdminStatsCards(from, to, breakdown);
      hidePaymentRowsForNonAdmin();
    }

    if (!rangeSelect._nonAdminBound) {
      rangeSelect._nonAdminBound = true;
      rangeSelect.addEventListener('change', () => {
        const isCustom = rangeSelect.value === 'custom';
        customDiv.style.display = isCustom ? 'flex' : 'none';
        if (!isCustom) refreshNonAdmin();
      });
    }
    if (applyBtn && !applyBtn._nonAdminBound) {
      applyBtn._nonAdminBound = true;
      applyBtn.addEventListener('click', refreshNonAdmin);
    }

    await refreshNonAdmin();
  }

  // ✅ DYNAMIC: Render store summary cards for all active stores
  if (currentEmployee.isAdmin) {
    const storeBreakdownContainer = document.getElementById('storeBreakdownContainer');
    if (storeBreakdownContainer) {
      // Get the div that contains the store cards
      const cardsContainer = storeBreakdownContainer.querySelector('div[style*="display: flex; flex-wrap: wrap;"]');
      if (cardsContainer) {
        // Clear existing cards and render new ones
        cardsContainer.innerHTML = '';
        const activeStores = sortStoresWithMasterFirst(stores.filter(s => s.is_active !== false));
        activeStores.forEach(store => {
          const emoji = getStoreEmoji(store.store_id);
          const card = document.createElement('div');
          card.className = 'store-summary-card';
          card.dataset.store = store.store_id;
          card.innerHTML = `
            <div class="store-name">${emoji} ${escapeHtml(store.name)}</div>
            <div class="store-total">Total Sales: RM 0.00</div>
            <div class="store-cash">💵 Cash: RM 0.00</div>
            <div class="store-card">💳 Card: RM 0.00</div>
            <div class="store-qr">📱 QR Pay: RM 0.00</div>
            <div class="store-alipay">💸 Alipay: RM 0.00</div>
            <div class="store-refund">❌ Refunds: RM 0.00</div>
            <div class="store-refunded-bills">📄 Refunded Bills: 0</div>
            <div class="store-transactions">Transactions: 0</div>
            <div class="store-items-sold">Items Sold: 0</div>
            <div class="store-employee-sales">
              <h4>👥 Employee Sales</h4>
              <div class="employee-list"></div>
            </div>
          `;
          cardsContainer.appendChild(card);
        });
      }
    }
  }

  // Preload report data for all stores
  if (currentEmployee.isAdmin) {
    const from = getLocalDateString(new Date());
    const to = from;
    
    const activeStores = sortStoresWithMasterFirst(stores.filter(s => s.is_active !== false));
    let anyMissing = false;
    
    for (const store of activeStores) {
      const cached = await getCachedStoreReport(store.store_id, from, to);
      if (cached) {
        updateStoreCard(store.store_id, cached.salesReport, cached.employeeData);
      } else {
        anyMissing = true;
        const card = document.querySelector(`.store-summary-card[data-store="${store.store_id}"]`);
        if (card) {
          card.querySelector('.store-total').innerHTML = '<span class="report-loading-spinner"></span> Loading...';
          card.querySelector('.store-cash').innerHTML = '💵 Loading...';
          card.querySelector('.store-card').innerHTML = '💳 Loading...';
          card.querySelector('.store-qr').innerHTML = '📱 Loading...';
          card.querySelector('.store-alipay').innerHTML = '💸 Loading...';
          card.querySelector('.store-refund').innerHTML = '❌ Loading...';
          card.querySelector('.store-refunded-bills').innerHTML = '📄 Loading...';
          card.querySelector('.store-transactions').innerHTML = 'Loading...';
          card.querySelector('.store-items-sold').innerHTML = 'Loading...';
          card.querySelector('.employee-list').innerHTML = '<div class="report-loading-spinner"></div>';
        }
      }
    }
    
    if (!anyMissing) {
      const loadingMsgElem = document.getElementById('adminReportLoadingMsg');
      if (loadingMsgElem) loadingMsgElem.style.display = 'none';
    }
  }

  let loadingMsg = document.getElementById('adminReportLoadingMsg');
  if (!loadingMsg) {
    loadingMsg = document.createElement('div');
    loadingMsg.id = 'adminReportLoadingMsg';
    loadingMsg.style.textAlign = 'center';
    loadingMsg.style.padding = '20px';
    loadingMsg.style.background = '#f8fafc';
    loadingMsg.style.borderRadius = '12px';
    loadingMsg.style.margin = '10px 0';
    loadingMsg.innerHTML = '<div class="report-loading-spinner"></div><span>Loading report data...</span>';
    const reportStats = document.querySelector('#adminReportModal .report-stats');
    if (reportStats) reportStats.insertAdjacentElement('beforebegin', loadingMsg);
  }
  loadingMsg.style.display = (preloadedReportCache && preloadedReportCache.from === todayStr) ? 'none' : 'flex';

  if (currentEmployee.isAdmin) {
    await updateAdminReport(true);
  } else {
    setTimeout(() => {
      const msg = document.getElementById('adminReportLoadingMsg');
      if (msg) msg.style.display = 'none';
    }, 500);
  }

  // ✅ Populate employee dropdowns
  if (currentEmployee.isAdmin) {
    const employees = await fetchEmployees();
    const adminReportEmpSelect = document.getElementById('adminReportEmployeeSelect');
    const receiptsEmpSelect = document.getElementById('receiptsEmployeeSelect');
    if (adminReportEmpSelect && receiptsEmpSelect) {
      adminReportEmpSelect.innerHTML = '<option value="all">All Employees</option>';
      receiptsEmpSelect.innerHTML = '<option value="all">All Employees</option>';
      employees.forEach(emp => {
        const opt1 = document.createElement('option');
        opt1.value = emp.id;
        opt1.textContent = `${emp.name} (ID: ${emp.id})`;
        const opt2 = document.createElement('option');
        opt2.value = emp.id;
        opt2.textContent = `${emp.name} (ID: ${emp.id})`;
        adminReportEmpSelect.appendChild(opt1);
        receiptsEmpSelect.appendChild(opt2);
      });
    }
    const receiptsEmpFilter = document.getElementById('receiptsEmployeeFilter');
    const receiptsStoreFilter = document.getElementById('receiptsStoreFilterGroup');
    if (receiptsEmpFilter) receiptsEmpFilter.style.display = 'flex';
    if (receiptsStoreFilter) receiptsStoreFilter.style.display = 'flex';
  } else {
    const receiptsEmpFilter = document.getElementById('receiptsEmployeeFilter');
    const receiptsStoreFilter = document.getElementById('receiptsStoreFilterGroup');
    if (receiptsEmpFilter) receiptsEmpFilter.style.display = 'none';
    if (receiptsStoreFilter) receiptsStoreFilter.style.display = 'none';
    const receiptsStore = document.getElementById('receiptsStoreSelect');
    if (receiptsStore) receiptsStore.value = currentStore;
  }

  populateStoreSelects();

  const finalLoadingMsg = document.getElementById('adminReportLoadingMsg');
  if (finalLoadingMsg) finalLoadingMsg.style.display = 'none';
}

function getEffectiveTransactionEmployeeId(tx) {
  const spId = tx && tx.sales_person_id !== undefined && tx.sales_person_id !== null
    ? String(tx.sales_person_id).trim()
    : '';
  if (spId && spId !== 'null' && spId !== 'undefined') {
    return spId;
  }
  const empId = tx && tx.employee_id !== undefined && tx.employee_id !== null
    ? String(tx.employee_id).trim()
    : '';
  return empId;
}

async function calculateNonAdminStoreSalesBreakdown(store, employeeId, from, to) {
  const result = {
    totalSales: 0,
    myOwnSales: 0,
    asfOnBehalfSales: 0,
    transactionCount: 0,
    totalItems: 0,
    myOwnTransactionCount: 0,
    myOwnItems: 0,
    asfOnBehalfTransactionCount: 0,
    asfOnBehalfItems: 0,
    refundTotal: 0,
    refundedTransactionCount: 0
  };

  if (!store || !employeeId) return result;

  try {
    let query = supabase
      .from('transactions')
      .select('*')
      .neq('refunded', true)
      .gt('total', 0);

    if (store !== 'all') {
      query = query.or(`store.eq.${store},store_breakdown.not.is.null`);
    }
    if (from) {
      const startISO = getLocalStartOfDayISO(from);
      if (startISO) query = query.gte('timestamp', startISO);
    }
    if (to) {
      const endISO = getLocalEndOfDayISO(to);
      if (endISO) query = query.lte('timestamp', endISO);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error calculating non-admin store sales breakdown:', error);
      return result;
    }

    const employeesForStore = await loadAndCacheEmployees(false);
    const storeStaffIds = new Set(
      (employeesForStore || [])
        .filter(e => !isEmployeeRecordAdmin(e) && String(e.store || '').trim() === String(store).trim())
        .map(e => String(e.id).trim())
    );
    const targetEmpId = String(employeeId).trim();
    if (targetEmpId) storeStaffIds.add(targetEmpId);

    if (data && Array.isArray(data)) {
      for (const tx of data) {
        const txTotal = parseFloat(tx.total) || 0;
        let amountForThisStore = txTotal;
        let itemsForThisStore = 0;

        if (store !== 'all') {
          let breakdown = tx.store_breakdown;
          if (typeof breakdown === 'string') {
            try { breakdown = JSON.parse(breakdown); } catch (e) { breakdown = null; }
          }

          if (breakdown && typeof breakdown === 'object' && Object.keys(breakdown).length > 0) {
            if (breakdown[store]) {
              amountForThisStore = parseFloat(breakdown[store].total) || 0;
              const items = breakdown[store].items || [];
              for (const it of items) {
                itemsForThisStore += parseInt(it.quantity) || 0;
              }
            } else {
              continue;
            }
          } else if (tx.store !== store) {
            continue;
          } else if (tx.items && Array.isArray(tx.items)) {
            for (const item of tx.items) {
              itemsForThisStore += parseInt(item.quantity) || 0;
            }
          }
        } else if (tx.items && Array.isArray(tx.items)) {
          for (const item of tx.items) {
            itemsForThisStore += parseInt(item.quantity) || 0;
          }
        }

        result.totalSales += amountForThisStore;
        result.transactionCount += 1;
        result.totalItems += itemsForThisStore;

        const actorId = getEffectiveTransactionEmployeeId(tx);
        const actorEmp = (employeesForStore || []).find(e => String(e.id).trim() === actorId);
        const actorIsAdmin = actorEmp ? isEmployeeRecordAdmin(actorEmp) : isEmployeeAdminByIdOrName(tx.sales_person_id || tx.employee_id, tx.sales_person_name || tx.employee_name);
        if (actorId && storeStaffIds.has(actorId) && !actorIsAdmin) {
          result.myOwnSales += amountForThisStore;
          result.myOwnTransactionCount += 1;
          result.myOwnItems += itemsForThisStore;
        } else {
          result.asfOnBehalfSales += amountForThisStore;
          result.asfOnBehalfTransactionCount += 1;
          result.asfOnBehalfItems += itemsForThisStore;
        }
      }
    }

    // Refund count for this store
    try {
      const refundedIds = new Set();
      let refundQuery = supabase
        .from('transactions')
        .select('refund_of, total, store, store_breakdown')
        .lt('total', 0);

      if (store !== 'all') {
        refundQuery = refundQuery.or(`store.eq.${store},store_breakdown.not.is.null`);
      }
      if (from) {
        const startISO = getLocalStartOfDayISO(from);
        if (startISO) refundQuery = refundQuery.gte('timestamp', startISO);
      }
      if (to) {
        const endISO = getLocalEndOfDayISO(to);
        if (endISO) refundQuery = refundQuery.lte('timestamp', endISO);
      }

      const { data: refundData, error: refundError } = await refundQuery;
      if (!refundError && refundData) {
        refundData.forEach(tx => {
          if (store !== 'all') {
            let breakdown = tx.store_breakdown;
            if (typeof breakdown === 'string') {
              try { breakdown = JSON.parse(breakdown); } catch (e) { breakdown = null; }
            }
            if (breakdown && typeof breakdown === 'object' && Object.keys(breakdown).length > 0) {
              if (!breakdown[store]) return;
            } else if (tx.store !== store) {
              return;
            }
          }
          if (tx.refund_of) refundedIds.add(tx.refund_of);
        });
      }
      result.refundedTransactionCount = refundedIds.size;
    } catch (e) {
      console.warn('Non-admin refund count query failed:', e);
    }
  } catch (err) {
    console.error('Error in calculateNonAdminStoreSalesBreakdown:', err);
  }

  return result;
}

async function updateNonAdminReport(from, to) {
  if (!currentEmployee || currentEmployee.isAdmin) return null;

  const store = currentStore;
  const breakdown = await calculateNonAdminStoreSalesBreakdown(store, currentEmployee.id, from, to);

  const reportTotal = document.getElementById('adminReportTotalSales');
  if (reportTotal) {
    reportTotal.innerText = 'RM ' + breakdown.totalSales.toFixed(2);
  }

  const totalSalesLabel = document.getElementById('adminReportTotalSalesLabel');
  if (totalSalesLabel) {
    totalSalesLabel.innerText = 'Total Sales:';
  }

  const ownSalesStatRow = document.getElementById('nonAdminOwnSalesStatRow');
  const onBehalfStatRow = document.getElementById('nonAdminOnBehalfStatRow');
  if (ownSalesStatRow) ownSalesStatRow.style.display = 'flex';
  if (onBehalfStatRow) onBehalfStatRow.style.display = 'flex';

  const ownSalesVal = document.getElementById('nonAdminReportOwnSales');
  if (ownSalesVal) {
    ownSalesVal.innerText = 'RM ' + breakdown.myOwnSales.toFixed(2);
  }

  const onBehalfVal = document.getElementById('nonAdminReportOnBehalfSales');
  if (onBehalfVal) {
    onBehalfVal.innerText = 'RM ' + breakdown.asfOnBehalfSales.toFixed(2);
  }

  const refundTotalEl = document.getElementById('adminReportRefundTotal');
  if (refundTotalEl) refundTotalEl.innerText = 'RM ' + Math.abs(breakdown.refundTotal || 0).toFixed(2);

  const refundedBillsEl = document.getElementById('adminReportRefundedBills');
  if (refundedBillsEl) refundedBillsEl.innerText = breakdown.refundedTransactionCount || 0;

  const txCountElem = document.getElementById('adminReportTransactionCount');
  if (txCountElem) txCountElem.innerText = breakdown.transactionCount || 0;

  const itemsSoldElem = document.getElementById('adminReportTotalItems');
  if (itemsSoldElem) itemsSoldElem.innerText = breakdown.totalItems || 0;

  // Show product details if visible
  if (productDetailsVisible) {
    const productData = await fetchProductSalesReport(currentStore, currentEmployee.id, from, to);
    renderProductDetails(productData);
  }

  return breakdown;
}
// ============================================================
// HELPER - GET STORE NAME DYNAMICALLY
// ============================================================

function getStoreName(storeId) {
  const store = stores.find(s => s.store_id === storeId);
  return store ? store.name : storeId;
}

function getStoreEmoji(storeId) {
  const store = (stores || []).find(s => s.store_id === storeId);
  if (store && store.emoji) return store.emoji;
  return '🏪';
}

function getStoreNamesObject() {
  const names = {};
  stores.forEach(s => {
    names[s.store_id] = s.name;
  });
  return names;
}

function getStoreCoordsObject() {
  const coords = {};
  stores.forEach(s => {
    if (s.latitude && s.longitude) {
      coords[s.store_id] = {
        lat: parseFloat(s.latitude),
        lng: parseFloat(s.longitude)
      };
    }
  });
  return coords;
}

function getStoreIds() {
  return stores.map(s => s.store_id);
}
async function updateNonAdminStatsCards(from, to, precomputedBreakdown = null) {
  if (!currentEmployee || currentEmployee.isAdmin) return;

  const breakdown = precomputedBreakdown || await calculateNonAdminStoreSalesBreakdown(
    currentStore,
    currentEmployee.id,
    from,
    to
  );

  const storeTotalElem = document.getElementById('nonAdminStoreTotal');
  const storeNameElem = document.getElementById('nonAdminStoreName');
  if (storeTotalElem) {
    storeTotalElem.innerText = 'RM ' + breakdown.totalSales.toFixed(2);
  }
  if (storeNameElem) {
    storeNameElem.innerText = getStoreName(currentStore);
  }

  const empTotalElem = document.getElementById('nonAdminEmployeeTotal');
  const empNameElem = document.getElementById('nonAdminEmployeeName');
  if (empTotalElem) {
    empTotalElem.innerText = 'RM ' + breakdown.myOwnSales.toFixed(2);
  }
  if (empNameElem) {
    empNameElem.innerText = `${getStoreName(currentStore)} Staff (${breakdown.myOwnTransactionCount} tx)`;
  }

  const onBehalfTotalElem = document.getElementById('nonAdminOnBehalfTotal');
  const onBehalfSubtitleElem = document.getElementById('nonAdminOnBehalfSubtitle');
  if (onBehalfTotalElem) {
    onBehalfTotalElem.innerText = 'RM ' + breakdown.asfOnBehalfSales.toFixed(2);
  }
  if (onBehalfSubtitleElem) {
    onBehalfSubtitleElem.innerText = `Sold by ASF / HQ (${breakdown.asfOnBehalfTransactionCount} tx)`;
  }

  const reportTotal = document.getElementById('adminReportTotalSales');
  if (reportTotal) {
    reportTotal.innerText = 'RM ' + breakdown.totalSales.toFixed(2);
  }
}

async function fetchEmployeeSalesAggregate(store, from, to) {
  try {
    console.log('🔍 Fetching employee sales aggregate...');
    
    let query = supabase
      .from('transactions')
      .select('employee_id, total');
    
    if (store && store !== 'all') query = query.eq('store', store);
    if (from) query = query.gte('timestamp', getLocalStartOfDayISO(from));
    if (to) query = query.lte('timestamp', getLocalEndOfDayISO(to));
    
    const { data, error } = await query;
    if (error) throw error;
    
    console.log(`📊 Found ${data?.length || 0} transactions`);
    
    // Aggregate by employee_id
    const employeeMap = {};
    data.forEach(tx => {
      const id = tx.employee_id;
      const total = parseFloat(tx.total) || 0;
      
      // ✅ Only count positive sales (not refunds)
      if (total > 0 && id) {
        const key = String(id); // Convert to string for consistent keys
        employeeMap[key] = (employeeMap[key] || 0) + total;
      }
    });
    
    console.log('📊 Employee sales map:', employeeMap);
    
    // Convert IDs to names
    const labels = [];
    const salesData = [];
    
    for (const [id, total] of Object.entries(employeeMap)) {
      // Find employee by ID (convert both to string for comparison)
      const emp = cachedEmployees.find(e => String(e.id) === String(id));
      const name = emp ? emp.name : `Employee ${id}`;
      labels.push(name);
      salesData.push(total);
    }
    
    console.log('📊 Employee sales results:', { labels, salesData });
    
    return { labels, data: salesData };
    
  } catch (err) {
    console.error('fetchEmployeeSalesAggregate error:', err);
    return null;
  }
}

async function fetchEmployees() {
  try {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .order('name');
    
    if (error) throw error;
    return data;
  } catch (err) {
    console.error(err);
    return [];
  }
}

function populateStoreSelects() {
  const storeOptions = Array.from(storeSelect.options).map(opt => ({ value: opt.value, text: opt.text }));
  const receiptsStore = document.getElementById('receiptsStoreSelect');
  if (receiptsStore) {
    // ✅ For non-admin, only show their assigned store
    if (currentEmployee && !currentEmployee.isAdmin) {
      const store = stores.find(s => s.store_id === currentEmployee.store);
      const storeName = store ? store.name : (currentEmployee.store || 'No Store Assigned');
      receiptsStore.innerHTML = '';
      const opt = document.createElement('option');
      opt.value = currentEmployee.store || '';
      opt.textContent = storeName;
      receiptsStore.appendChild(opt);
      receiptsStore.disabled = true;
    } else {
      // Admin: show all stores
      receiptsStore.innerHTML = '<option value="all">All Stores</option>';
      storeOptions.filter(s => s.value).forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.value;
        opt.textContent = s.text;
        receiptsStore.appendChild(opt);
      });
      receiptsStore.disabled = false;
    }
  }
}

function invalidateAllReportCaches() {
  storeReportCache = {};
}

function hidePaymentRowsForNonAdmin() {
  if (!currentEmployee || currentEmployee.isAdmin) return;
  const allBreakdownRows = document.querySelectorAll('#adminReportModal .stat-item.breakdown');
  allBreakdownRows.forEach(row => {
    const labelSpan = row.querySelector('span:first-child');
    if (labelSpan) {
      const text = labelSpan.innerText.trim();
      if (text.includes('Cash') || text.includes('Card') || text.includes('QR Pay') || text.includes('Alipay')) {
        row.style.display = 'none';
      } else {
        row.style.display = 'flex';
      }
    }
  });
}

// ==================== INVENTORY MODE ====================

function toggleInventoryMode() {
  if (!currentEmployee || (!currentEmployee.isAdmin && (!currentEmployee.store || !hasPermission('inventory')))) {
    showAlertModal('Access Denied', 'You do not have permission to access Inventory.');
    return;
  }
  if (!currentEmployee.isAdmin) currentStore = currentEmployee.store;
  inventoryMode = !inventoryMode;
  const lowStockBtn = document.getElementById('lowStockToggleBtn');
  const editProductBtn = document.getElementById('editProductHeaderBtn');
  const storeFilterBtn = document.getElementById('storeFilterToggleBtn');

  if (inventoryMode) {
    cartNormalContent.style.display = 'none';
    stockHistoryContainerDiv.style.display = 'flex';
    cartTitleElement.innerText = '📦 Inventory Mode';
    if (editProductBtn) { editProductBtn.style.display = 'inline-flex'; editProductBtn.textContent = '📦 Shop Products'; }
    if (lowStockBtn) lowStockBtn.style.display = 'inline-flex';
    if (storeFilterBtn) {
      storeFilterBtn.style.display = (currentEmployee && currentEmployee.isAdmin) ? 'inline-flex' : 'none';
      showAllProductsInInventory = false;
      storeFilterBtn.textContent = '🏪 Store Filter: ON';
      storeFilterBtn.classList.remove('active');
    }
    
    // ✅ Refresh the grid and then force checkbox refresh
    renderProductGrid();
    setTimeout(refreshInventoryCheckboxes, 200);
  } else {
    cartNormalContent.style.display = 'block';
    stockHistoryContainerDiv.style.display = 'none';
    cartTitleElement.innerText = '🧾 Current Sale';
    if (editProductBtn) {
      const canManageShop = currentEmployee.isAdmin || !!currentEmployee.store;
      editProductBtn.style.display = canManageShop ? 'inline-flex' : 'none';
      editProductBtn.textContent = '📦 Shop Products';
    }
    if (lowStockBtn) lowStockBtn.style.display = 'none';
    if (storeFilterBtn) {
      storeFilterBtn.style.display = canViewAllStoreItems() ? 'inline-flex' : 'none';
      showAllProductsInInventory = false;
      storeFilterBtn.textContent = storeFilterActive ? '🏪 Store Filter: ON' : '🏪 Store Filter: OFF (All Products)';
      storeFilterBtn.classList.toggle('active', !storeFilterActive);
    }
    if (lowStockFilterActive) {
      lowStockFilterActive = false;
      if (lowStockBtn) lowStockBtn.classList.remove('active');
      renderProductGrid();
    }
    
    if (stockHistory.length > 0) {
      console.log('🔄 Syncing after exiting inventory mode...');
      setTimeout(() => {
        backgroundSync(true).catch(err => {
          console.warn('⚠️ Background sync after inventory mode failed:', err);
        });
      }, 500);
    }
  }
  refreshCategoryHighlighting();
  renderProductGrid();
}

async function bulkUpdateStock(productUpdates) {
  if (!ensureCurrentStoreInventoryAccess()) return;
  // productUpdates: [{ productId, newStock, delta }]
  if (!productUpdates || productUpdates.length === 0) return;
  
  console.log(`📦 Bulk updating ${productUpdates.length} products...`);
  
  const store = currentStore;
  const updates = [];
  
  for (const update of productUpdates) {
    const product = products.find(p => p.id == update.productId);
    if (!product) continue;
    if (currentEmployee && !currentEmployee.isAdmin && !isProductAvailableAtStore(product, currentStore)) continue;
    
    const oldStock = product.stock;
    const newStock = update.newStock;
    
    if (newStock === oldStock) continue;
    
    // Update local
    setProductStoreInventoryLocal(product, store, newStock);
    
    // Log
    logStockChange(product.id, product.name, product.category, oldStock, newStock, update.delta);
    
    // Prepare for Supabase (store_inventory)
    updates.push({
      store_id: store,
      product_id: String(product.id),
      stock: newStock
    });
  }
  
  if (updates.length === 0) return;
  
  // ✅ Bulk update Supabase store_inventory
  try {
    const { error } = await upsertStoreInventoryRows(updates);
    if (error) throw error;
    
    console.log(`✅ Bulk updated ${updates.length} products @ ${store}`);
    
    // ✅ SYNC ONCE after bulk update
    await backgroundSync(true);
    
  } catch (err) {
    console.error('❌ Bulk update failed:', err);
    await showAlertModal('Stock Update Failed', 'Failed to update multiple products. Please try again.');
  }
}
// ==================== EDIT/ADD PRODUCT FUNCTIONS ====================

// ==================== EDIT/ADD PRODUCT FUNCTIONS ====================

let productEditMode = false; // false = Add mode, true = Edit mode

function getActiveProductTargetStore() {
  if (currentEmployee && !currentEmployee.isAdmin) {
    return currentEmployee.store || '';
  }
  return currentStore || (stores[0] ? stores[0].store_id : '');
}

function getStoreDisplayLabel(storeId) {
  const storeObj = stores.find(s => s.store_id === storeId);
  return storeObj ? storeObj.name : (storeId || 'Unknown Store');
}

function renderAddProductStoreCheckboxes(checkedStoreIds = []) {
  const container = document.getElementById('addProductStoreCheckboxes');
  if (!container) return;

  const storeList = sortStoresWithMasterFirst((stores || []).filter(s => s.is_active !== false));

  container.innerHTML = storeList.map(store => {
    const isChecked = checkedStoreIds.includes(store.store_id);
    const emoji = getStoreEmoji(store.store_id);
    return `
      <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; padding: 8px 16px; background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
        <input type="checkbox" class="add-product-store-checkbox" data-store="${escapeHtml(store.store_id)}" ${isChecked ? 'checked' : ''} style="width: 20px; height: 20px; cursor: pointer;">
        <span style="font-weight: 500;">${emoji} ${escapeHtml(store.name)}</span>
      </label>
    `;
  }).join('');
}

function getCheckedProductModalStores() {
  return Array.from(document.querySelectorAll('.add-product-store-checkbox'))
    .filter(cb => cb.checked)
    .map(cb => cb.dataset.store)
    .filter(Boolean);
}

function showAddProductModal() {
  if (!currentEmployee || (!currentEmployee.isAdmin && !ensureCurrentStoreInventoryAccess())) return;
  const isNonAdmin = !currentEmployee.isAdmin;
  const targetStore = getActiveProductTargetStore();
  if (!targetStore) {
    showAlertModal('No Store Selected', 'Please select a store first.');
    return;
  }
  const targetStoreName = getStoreDisplayLabel(targetStore);

  // Reset form
  document.getElementById('newProductName').value = '';
  document.getElementById('newProductPrice').value = '';
  const initialStockInput = document.getElementById('newProductInitialStock');
  if (initialStockInput) initialStockInput.value = '0';
  document.getElementById('addProductError').style.display = 'none';
  resetProductPhotoFormState('');

  // Set mode to Add
  productEditMode = false;
  document.getElementById('addProductModalTitle').innerText = `➕ Add Product: ${targetStoreName}`;
  document.getElementById('confirmAddProductBtn').innerHTML = `➕ Add to ${escapeHtml(targetStoreName)}`;
  document.getElementById('editProductSelection').style.display = 'none';
  document.getElementById('productFormFields').style.display = 'block';

  const initialStockGroup = document.getElementById('initialStockGroup');
  if (initialStockGroup) initialStockGroup.style.display = 'block';
  const initialStockLabel = document.getElementById('initialStockLabel');
  if (initialStockLabel) initialStockLabel.textContent = `Initial Stock (${targetStoreName})`;

  const deleteBtn = document.getElementById('deleteProductBtn');
  if (deleteBtn) deleteBtn.style.display = 'none';

  const storeAvailSection = document.getElementById('addProductStoreAvailabilitySection');
  if (storeAvailSection) storeAvailSection.style.display = isNonAdmin ? 'none' : 'block';
  if (!isNonAdmin) {
    renderAddProductStoreCheckboxes([targetStore]);
  }

  const targetBanner = document.getElementById('nonAdminTargetStoreBanner');
  if (targetBanner) {
    targetBanner.textContent = `🏪 Target Store: ${targetStoreName} — Added specifically to this shop.`;
    targetBanner.style.display = 'block';
  }

  const editModeBtn = document.getElementById('editProductModeBtn');
  if (editModeBtn) {
    editModeBtn.style.display = 'inline-flex';
    editModeBtn.style.background = 'transparent';
    editModeBtn.style.color = '#475569';
  }

  // Reset button styles
  document.getElementById('addProductModeBtn').style.background = '#2c7a4b';
  document.getElementById('addProductModeBtn').style.color = 'white';

  populateCategorySelect();
  updateProductModalBarcodePreview(null, targetStore);
  document.getElementById('addProductModal').style.display = 'flex';
}

function updateProductModalBarcodePreview(product, fallbackStore) {
  const textEl = document.getElementById('productSkuBarcodeText');
  const svgEl = document.getElementById('productSkuBarcodeSvg');
  const printBtn = document.getElementById('printSingleBarcodeBtn');
  if (!textEl || !svgEl) return;

  if (!product) {
    const storeSource = String(fallbackStore || currentStore || 'POS').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const prefix = (storeSource.slice(0, 3) || 'POS').padEnd(3, 'X');
    textEl.innerHTML = `SKU format: <strong>${escapeHtml(prefix)}-XXXXXX</strong> · EAN-8 barcode (8 digits) auto-generated on save`;
    svgEl.innerHTML = '';
    if (printBtn) {
      printBtn.style.display = 'none';
      printBtn.onclick = null;
    }
    return;
  }

  textEl.innerHTML = `SKU: <strong>${escapeHtml(product.sku)}</strong> &nbsp;|&nbsp; Barcode: <strong>${escapeHtml(product.barcode)}</strong>`;
  svgEl.innerHTML = renderEan13BarcodeSvg(product.barcode, { width: String(product.barcode).replace(/\D/g, '').length === 8 ? 150 : 200, height: 40 });
  if (printBtn) {
    printBtn.style.display = 'inline-block';
    printBtn.onclick = () => openBarcodeLabelsModal([product]);
  }
}

let activeBarcodeLabelProducts = [];

function renderBarcodeLabelGrid() {
  const grid = document.getElementById('barcodeLabelGrid');
  if (!grid) return;
  const copiesInput = document.getElementById('barcodeCopiesInput');
  const copies = Math.max(1, Math.min(50, parseInt(copiesInput?.value || '1', 10) || 1));

  if (!activeBarcodeLabelProducts.length) {
    grid.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:24px; color:#64748b;">No products in this store yet.</div>';
    return;
  }

  let html = '';
  activeBarcodeLabelProducts.forEach(prod => {
    for (let c = 0; c < copies; c++) {
      html += `
        <div style="background:white; border:1px dashed #94a3b8; border-radius:14px; padding:12px 10px; text-align:center;">
          <div style="font-weight:700; font-size:0.86rem; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(prod.name)}</div>
          <div style="font-weight:800; font-size:0.95rem; color:#2c7a4b; margin:2px 0 6px;">RM ${prod.price.toFixed(2)}</div>
          <div>${renderEan13BarcodeSvg(prod.barcode, { width: String(prod.barcode).replace(/\D/g, '').length === 8 ? 136 : 175, height: 38 })}</div>
          <div style="font-size:0.72rem; color:#475569; font-family:monospace; margin-top:4px;">SKU: ${escapeHtml(prod.sku)}</div>
        </div>
      `;
    }
  });
  grid.innerHTML = html;
}

function openBarcodeLabelsModal(productList) {
  const modal = document.getElementById('barcodeLabelModal');
  if (!modal) return;
  activeBarcodeLabelProducts = Array.isArray(productList) ? productList : [];
  const copiesInput = document.getElementById('barcodeCopiesInput');
  if (copiesInput) copiesInput.value = '1';
  const titleEl = document.getElementById('barcodeLabelModalTitle');
  if (titleEl) {
    titleEl.textContent = activeBarcodeLabelProducts.length === 1
      ? `🏷️ Barcode Label · ${activeBarcodeLabelProducts[0].name}`
      : `🏷️ Product Barcode Labels (${activeBarcodeLabelProducts.length} products)`;
  }
  renderBarcodeLabelGrid();
  modal.style.display = 'flex';
}

function printBarcodeLabelsFromModal() {
  const frame = document.getElementById('barcodePrintFrame');
  const copies = Math.max(1, Math.min(50, parseInt(document.getElementById('barcodeCopiesInput')?.value || '1', 10) || 1));
  if (!frame || !activeBarcodeLabelProducts.length) return;

  const cardsHtml = activeBarcodeLabelProducts.map(prod => {
    let items = '';
    for (let c = 0; c < copies; c++) {
      items += `
        <div class="label-card">
          <div class="p-name">${escapeHtml(prod.name)}</div>
          <div class="p-price">RM ${prod.price.toFixed(2)}</div>
          <div class="p-svg">${renderEan13BarcodeSvg(prod.barcode, { width: String(prod.barcode).replace(/\D/g, '').length === 8 ? 136 : 175, height: 38 })}</div>
          <div class="p-sku">SKU: ${escapeHtml(prod.sku)}</div>
        </div>
      `;
    }
    return items;
  }).join('');

  frame.srcdoc = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Barcode Labels</title>
    <style>
      body { font-family: Arial, sans-serif; margin: 12px; color: #0f172a; }
      .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
      .label-card { border: 1px dashed #94a3b8; border-radius: 10px; padding: 10px 8px; text-align: center; break-inside: avoid; }
      .p-name { font-weight: 700; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .p-price { font-weight: 800; font-size: 13px; color: #166534; margin: 2px 0 4px; }
      .p-sku { font-size: 10px; font-family: monospace; color: #475569; margin-top: 2px; }
      @media print { body { margin: 4mm; } }
    </style>
  </head><body><div class="grid">${cardsHtml}</div></body></html>`;

  frame.onload = () => {
    if (frame.contentWindow) {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    }
  };
}

function showEditProductModal(preselectProductId = null) {
  if (!currentEmployee || (!currentEmployee.isAdmin && !ensureCurrentStoreInventoryAccess())) return;
  const isNonAdmin = !currentEmployee.isAdmin;
  const targetStore = getActiveProductTargetStore();
  if (!targetStore) {
    showAlertModal('No Store Selected', 'Please select a store first.');
    return;
  }
  const targetStoreName = getStoreDisplayLabel(targetStore);

  // Reset form
  document.getElementById('newProductName').value = '';
  document.getElementById('newProductPrice').value = '';
  const initialStockInput = document.getElementById('newProductInitialStock');
  if (initialStockInput) initialStockInput.value = '0';
  document.getElementById('addProductError').style.display = 'none';
  resetProductPhotoFormState('');

  // Set mode to Edit
  productEditMode = true;
  document.getElementById('addProductModalTitle').innerText = `✏️ Edit / Remove: ${targetStoreName}`;
  document.getElementById('confirmAddProductBtn').innerHTML = '💾 Update Product';
  document.getElementById('editProductSelection').style.display = 'block';
  document.getElementById('productFormFields').style.display = 'block';

  const initialStockGroup = document.getElementById('initialStockGroup');
  if (initialStockGroup) initialStockGroup.style.display = 'block';
  const initialStockLabel = document.getElementById('initialStockLabel');
  if (initialStockLabel) initialStockLabel.textContent = `Stock (${targetStoreName})`;

  const deleteBtn = document.getElementById('deleteProductBtn');
  if (deleteBtn) deleteBtn.style.display = 'none';

  const storeAvailSection = document.getElementById('addProductStoreAvailabilitySection');
  if (storeAvailSection) storeAvailSection.style.display = isNonAdmin ? 'none' : 'block';
  if (!isNonAdmin) {
    renderAddProductStoreCheckboxes([targetStore]);
  }

  const targetBanner = document.getElementById('nonAdminTargetStoreBanner');
  if (targetBanner) {
    targetBanner.textContent = `🏪 Editing products in ${targetStoreName}.`;
    targetBanner.style.display = 'block';
  }

  // Populate shop-specific product dropdown (no categories)
  populateEditProductSelect();

  // Reset button styles
  document.getElementById('editProductModeBtn').style.background = '#2c7a4b';
  document.getElementById('editProductModeBtn').style.color = 'white';
  document.getElementById('addProductModeBtn').style.background = 'transparent';
  document.getElementById('addProductModeBtn').style.color = '#475569';

  populateCategorySelect();
  updateProductModalBarcodePreview(null, targetStore);

  if (preselectProductId) {
    const select = document.getElementById('editProductSelect');
    if (select) {
      select.value = preselectProductId;
      select.dispatchEvent(new Event('change'));
    }
  }

  document.getElementById('addProductModal').style.display = 'flex';
}

function populateEditProductSelect() {
  const select = document.getElementById('editProductSelect');
  if (!select) return;

  const targetStore = getActiveProductTargetStore();
  const isNonAdmin = !!currentEmployee && !currentEmployee.isAdmin;
  const scopedProducts = (isNonAdmin || !showAllProductsInInventory)
    ? products.filter(p => isProductAvailableAtStore(p, targetStore))
    : products;

  const sortedProducts = [...scopedProducts].sort((a, b) => a.name.localeCompare(b.name));

  let html = '<option value="">-- Select a product --</option>';
  sortedProducts.forEach(product => {
    const stockStatus = product.stock <= 0 ? '🔴 Out of Stock' :
                        product.stock < 5 ? `🟡 ${product.stock} left` :
                        `📦 ${product.stock}`;
    html += `<option value="${product.id}" style="${product.stock <= 0 ? 'color:#ef4444;' : ''}">
      ${escapeHtml(product.name)} - RM ${product.price.toFixed(2)} (${stockStatus})
    </option>`;
  });

  select.innerHTML = html;
}

// This should be in your DOMContentLoaded event listener
// PIN visibility toggle
document.getElementById('togglePinVisibilityBtn')?.addEventListener('click', function(e) {
  e.preventDefault();
  togglePinVisibility();
  resetPinHideTimer();
});

// Auto-hide PIN when user clicks away or types
document.getElementById('employeePinInput')?.addEventListener('input', function() {
  resetPinHideTimer();
});

document.getElementById('employeePinInput')?.addEventListener('blur', function() {
  // Hide PIN when input loses focus
  if (pinVisible) {
    togglePinVisibility();
  }
  if (pinHideTimeout) {
    clearTimeout(pinHideTimeout);
  }
});

// Also reset when modal closes
document.getElementById('closeEmployeeFormModal')?.addEventListener('click', function() {
  if (pinVisible) {
    togglePinVisibility();
  }
  if (pinHideTimeout) {
    clearTimeout(pinHideTimeout);
  }
});

document.getElementById('cancelEmployeeFormBtn')?.addEventListener('click', function() {
  if (pinVisible) {
    togglePinVisibility();
  }
  if (pinHideTimeout) {
    clearTimeout(pinHideTimeout);
  }
});
// Employee / Store Sales Person Management
document.getElementById('sideEmployeeBtn')?.addEventListener('click', wrapMenuAction(() => {
  if (!currentEmployee || (!currentEmployee.isAdmin && !currentEmployee.store)) {
    showAlertModal('Access Denied', 'Your account is not assigned to a store.');
    return;
  }
  openEmployeeManagementModal();
}));

// Close Employee Management Modal
document.getElementById('closeEmployeeManagementModal')?.addEventListener('click', closeEmployeeManagementModal);
document.getElementById('closeEmployeeManagementBtn')?.addEventListener('click', closeEmployeeManagementModal);

// Open Add Employee Modal
document.getElementById('openAddEmployeeBtn')?.addEventListener('click', () => {
  openEmployeeFormModal();
});

// Close Employee Form Modal
document.getElementById('closeEmployeeFormModal')?.addEventListener('click', closeEmployeeFormModal);
document.getElementById('cancelEmployeeFormBtn')?.addEventListener('click', closeEmployeeFormModal);

// Save Employee
document.getElementById('saveEmployeeBtn')?.addEventListener('click', saveEmployee);

// Close modals on overlay click
document.getElementById('employeeManagementModal')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('employeeManagementModal')) {
    closeEmployeeManagementModal();
  }
});
// ✅ Category access buttons
document.getElementById('selectAllCategoriesBtn')?.addEventListener('click', () => {
  document.querySelectorAll('.category-access-checkbox').forEach(cb => {
    cb.checked = true;
    const label = cb.closest('label');
    label.style.background = '#f0fdf4';
    label.style.borderColor = '#10b981';
  });
});

document.getElementById('clearAllCategoriesBtn')?.addEventListener('click', () => {
  document.querySelectorAll('.category-access-checkbox').forEach(cb => {
    cb.checked = false;
    const label = cb.closest('label');
    label.style.background = '#fef2f2';
    label.style.borderColor = '#fecaca';
  });
});
document.getElementById('employeeFormModal')?.addEventListener('click', (e) => {
  if (e.target === document.getElementById('employeeFormModal')) {
    closeEmployeeFormModal();
  }
});

// PIN input - only allow numbers and max 4 digits
document.getElementById('employeePinInput')?.addEventListener('input', function() {
  this.value = this.value.replace(/\D/g, '').slice(0, 4);
});
document.getElementById('editProductSelect')?.addEventListener('change', function() {
  const productId = this.value;
  const errorDiv = document.getElementById('addProductError');
  const deleteBtn = document.getElementById('deleteProductBtn');
  if (errorDiv) errorDiv.style.display = 'none';

  const targetStore = getActiveProductTargetStore();
  const isNonAdmin = !!currentEmployee && !currentEmployee.isAdmin;

  if (!productId) {
    document.getElementById('newProductName').value = '';
    document.getElementById('newProductPrice').value = '';
    const initialStockInput = document.getElementById('newProductInitialStock');
    if (initialStockInput) initialStockInput.value = '0';
    if (deleteBtn) deleteBtn.style.display = 'none';
    if (!isNonAdmin) renderAddProductStoreCheckboxes([targetStore]);
    resetProductPhotoFormState('');
    updateProductModalBarcodePreview(null, targetStore);
    return;
  }

  const product = products.find(p => p.id == productId);
  if (!product) {
    console.warn('⚠️ Product not found:', productId);
    if (deleteBtn) deleteBtn.style.display = 'none';
    resetProductPhotoFormState('');
    updateProductModalBarcodePreview(null, targetStore);
    return;
  }

  document.getElementById('newProductName').value = product.name || '';
  document.getElementById('newProductPrice').value = product.price || 0;
  const initialStockInput = document.getElementById('newProductInitialStock');
  if (initialStockInput) {
    const hasStoreEntry = product.inventory && Object.prototype.hasOwnProperty.call(product.inventory, targetStore);
    const storeStock = hasStoreEntry ? getProductStockAtStore(product, targetStore) : (parseInt(product.stock, 10) || 0);
    initialStockInput.value = storeStock;
  }

  resetProductPhotoFormState(product.image_url || '');
  updateProductModalBarcodePreview(product, targetStore);

  if (deleteBtn) {
    deleteBtn.style.display = 'inline-flex';
  }

  if (!isNonAdmin) {
    const activeStores = stores
      .filter(s => isProductAvailableAtStore(product, s.store_id))
      .map(s => s.store_id);
    renderAddProductStoreCheckboxes(activeStores);
  }
});

document.getElementById('storeFilterToggleBtn').addEventListener('click', function() {
  if (inventoryMode) {
    // In inventory mode: toggle between "Show All" and "Show Store Only"
    showAllProductsInInventory = !showAllProductsInInventory;
    this.textContent = showAllProductsInInventory ? '📋 Show All Products' : '🏪 Store Filter: ON';
    this.classList.toggle('active', showAllProductsInInventory);
    renderProductGrid();
  } else {
    // In normal mode: toggle store filter (admin only)
    storeFilterActive = !storeFilterActive;
    this.textContent = storeFilterActive
      ? '🏪 Store Filter: ON'
      : '🏪 Store Filter: OFF (All Products)';
    this.classList.toggle('active', !storeFilterActive);
    renderProductGrid();
    console.log(`🔄 Admin store filter: ${storeFilterActive ? 'ON' : 'OFF'}`);
  }
});

// ✅ Update toggleStoreFilter() function:
function toggleStoreFilter() {
  storeFilterActive = !storeFilterActive;
  const btn = document.getElementById('storeFilterToggleBtn');
  if (btn) {
    btn.textContent = storeFilterActive ? '🏪 Store Filter: ON' : '🏪 Store Filter: OFF';
    btn.classList.toggle('active', storeFilterActive);
  }
  renderProductGrid();
}
// Mode toggle buttons
document.getElementById('addProductModeBtn')?.addEventListener('click', function() {
  showAddProductModal();
});

document.getElementById('editProductModeBtn')?.addEventListener('click', function() {
  showEditProductModal();
});

function closeAddProductModal() {
  resetProductPhotoFormState('');
  document.getElementById('addProductModal').style.display = 'none';
}

function populateCategorySelect() {
  const select = document.getElementById('newProductCategorySelect');
  if (!select) return;
  select.innerHTML = '<option value="General">General</option>';
  select.value = 'General';
  toggleNewCategoryInput();
}

function toggleNewCategoryInput() {
  const inputGroup = document.getElementById('newCategoryInputGroup');
  if (inputGroup) inputGroup.style.display = 'none';
  const textEl = document.getElementById('newProductCategoryText');
  if (textEl) textEl.value = '';
}

async function addNewProduct() {
  if (!currentEmployee || (!currentEmployee.isAdmin && !ensureCurrentStoreInventoryAccess())) return;
  const isNonAdmin = !currentEmployee.isAdmin;
  const targetStore = getActiveProductTargetStore();
  if (!targetStore) {
    showAlertModal('No Store Selected', 'Please select a store first.');
    return;
  }

  const name = document.getElementById('newProductName').value.trim();
  const price = parseFloat(document.getElementById('newProductPrice').value);
  const errorDiv = document.getElementById('addProductError');

  const initialStockInput = document.getElementById('newProductInitialStock');
  const initialStockRaw = initialStockInput ? parseInt(initialStockInput.value || '0', 10) : 0;
  if (isNaN(initialStockRaw) || initialStockRaw < 0) {
    errorDiv.innerText = 'Please enter a valid stock quantity (0 or more).';
    errorDiv.style.display = 'block';
    return;
  }
  const initialStock = initialStockRaw;

  if (!name) {
    errorDiv.innerText = 'Product name is required.';
    errorDiv.style.display = 'block';
    return;
  }
  if (isNaN(price) || price <= 0) {
    errorDiv.innerText = 'Please enter a valid selling price (greater than 0).';
    errorDiv.style.display = 'block';
    return;
  }

  const selectedStores = isNonAdmin ? [targetStore] : getCheckedProductModalStores();
  if (selectedStores.length === 0) {
    errorDiv.innerText = 'Please select at least one store where this product is available.';
    errorDiv.style.display = 'block';
    return;
  }

  const primaryStore = selectedStores.includes(targetStore) ? targetStore : selectedStores[0];

  showLoading('Adding product...');
  try {
    const newProductId = 'PROD-' + Date.now();
    let uploadedPhotoUrl = null;
    let photoSavedWarning = '';

    if (pendingProductPhotoFile) {
      if (productImageColumnSupported === false) {
        photoSavedWarning = '\n\nNote: Product photo was not saved yet because the database needs an image_url column. Run: ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;';
      } else {
        showLoading('Uploading product photo...');
        const uploaded = await uploadProductPhoto(pendingProductPhotoFile, newProductId);
        uploadedPhotoUrl = uploaded.url;
        showLoading('Adding product...');
      }
    }

    const record = {
      id: newProductId,
      name: name,
      price: price,
      category: 'General',
      assigned_store: primaryStore
    };
    if (uploadedPhotoUrl) {
      record.image_url = uploadedPhotoUrl;
    }

    let { error } = await supabase
      .from('products')
      .insert([record]);

    if (error && uploadedPhotoUrl && isMissingImageUrlColumnError(error)) {
      productImageColumnSupported = false;
      delete record.image_url;
      photoSavedWarning = '\n\nNote: Product photo was not saved yet because the database needs an image_url column. Run: ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;';
      ({ error } = await supabase.from('products').insert([record]));
    }

    if (error) throw error;

    // Only create store_inventory rows for the stores where this product is actually enabled
    const inventoryRows = selectedStores.map(storeId => ({
      store_id: storeId,
      product_id: newProductId,
      is_available: true,
      stock: storeId === targetStore ? initialStock : 0
    }));
    const { error: invError } = await upsertStoreInventoryRows(inventoryRows);
    if (invError) throw invError;

    if (initialStock > 0 && selectedStores.includes(targetStore)) {
      logStockChange(newProductId, name, 'General', 0, initialStock, initialStock);
    }

    const generatedCodes = buildProductSkuAndBarcode(
      { id: newProductId, assigned_store: primaryStore },
      new Set(products.map(p => p.barcode).filter(Boolean)),
      new Set(products.map(p => p.sku).filter(Boolean))
    );

    closeAddProductModal();
    const storeDisplayName = getStoreDisplayLabel(primaryStore);
    await showAlertModal(
      'Success',
      `Product "${name}" added to ${storeDisplayName} (Stock: ${initialStock}).\nSKU: ${generatedCodes.sku} · Barcode: ${generatedCodes.barcode}${photoSavedWarning}`
    );

    await fetchProductsFromSheet(true);
    renderProductGrid();
  } catch (err) {
    console.error(err);
    errorDiv.innerText = 'Failed to add product: ' + err.message;
    errorDiv.style.display = 'block';
  } finally {
    hideLoading();
  }
}

async function updateProduct() {
  if (!currentEmployee || (!currentEmployee.isAdmin && !ensureCurrentStoreInventoryAccess())) return;
  const isNonAdmin = !currentEmployee.isAdmin;
  const targetStore = getActiveProductTargetStore();
  const productId = document.getElementById('editProductSelect').value;
  const errorDiv = document.getElementById('addProductError');

  if (!productId) {
    errorDiv.innerText = 'Please select a product to edit.';
    errorDiv.style.display = 'block';
    return;
  }

  const originalProduct = products.find(p => p.id == productId);
  if (!originalProduct) {
    errorDiv.innerText = 'Product not found.';
    errorDiv.style.display = 'block';
    return;
  }

  if (isNonAdmin && !isProductAvailableAtStore(originalProduct, targetStore)) {
    errorDiv.innerText = 'You can only edit products belonging to your assigned store.';
    errorDiv.style.display = 'block';
    return;
  }

  const nameInput = document.getElementById('newProductName');
  const priceInput = document.getElementById('newProductPrice');
  const stockInput = document.getElementById('newProductInitialStock');

  const name = nameInput ? nameInput.value.trim() : '';
  const price = parseFloat(priceInput ? priceInput.value : 0);
  const newStock = stockInput ? parseInt(stockInput.value || '0', 10) : originalProduct.stock;

  if (!name) {
    errorDiv.innerText = 'Product name is required.';
    errorDiv.style.display = 'block';
    return;
  }
  if (isNaN(price) || price <= 0) {
    errorDiv.innerText = 'Please enter a valid selling price (greater than 0).';
    errorDiv.style.display = 'block';
    return;
  }
  if (isNaN(newStock) || newStock < 0) {
    errorDiv.innerText = 'Please enter a valid stock quantity (0 or more).';
    errorDiv.style.display = 'block';
    return;
  }

  const hasTargetEntry = originalProduct.inventory && Object.prototype.hasOwnProperty.call(originalProduct.inventory, targetStore);
  const oldStock = hasTargetEntry
    ? getProductStockAtStore(originalProduct, targetStore)
    : (parseInt(originalProduct.stock, 10) || 0);

  const selectedStores = isNonAdmin ? null : getCheckedProductModalStores();
  if (!isNonAdmin && selectedStores.length === 0) {
    errorDiv.innerText = 'Please select at least one store (or click Remove Product instead).';
    errorDiv.style.display = 'block';
    return;
  }

  const nameChanged = originalProduct.name !== name;
  const priceChanged = Math.abs(originalProduct.price - price) > 0.001;
  const stockChanged = newStock !== oldStock;
  const photoUploadRequested = !!pendingProductPhotoFile;
  const photoRemoveRequested = pendingProductPhotoRemove && !!originalProduct.image_url;
  const photoChanged = photoUploadRequested || photoRemoveRequested;
  let availabilityChanged = false;

  const updateData = {
    name: name,
    price: price,
    category: originalProduct.category || 'General'
  };

  const invUpdates = [];
  if (stockChanged) {
    invUpdates.push({
      store_id: targetStore,
      product_id: String(productId),
      stock: newStock
    });
  }

  if (!isNonAdmin) {
    const storeList = (stores || []).filter(s => s.is_active !== false);
    storeList.forEach(s => {
      const shouldAvail = selectedStores.includes(s.store_id);
      const wasAvail = isProductAvailableAtStore(originalProduct, s.store_id);
      if (shouldAvail !== wasAvail) {
        availabilityChanged = true;
        invUpdates.push({
          store_id: s.store_id,
          product_id: String(productId),
          is_available: shouldAvail
        });
      }
    });
    if (originalProduct.assigned_store && !selectedStores.includes(originalProduct.assigned_store)) {
      updateData.assigned_store = selectedStores[0];
    } else if (!originalProduct.assigned_store && selectedStores.length === 1) {
      updateData.assigned_store = selectedStores[0];
    }
  }

  if (!nameChanged && !priceChanged && !stockChanged && !availabilityChanged && !photoChanged) {
    errorDiv.innerText = 'No changes detected.';
    errorDiv.style.display = 'block';
    return;
  }

  showLoading('Updating product...');

  try {
    let photoSaved = false;
    let photoRemoved = false;
    let photoWarning = '';

    if (photoUploadRequested) {
      if (productImageColumnSupported === false) {
        photoWarning = '\n\nNote: Photo was not saved yet because the database needs an image_url column. Run: ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;';
      } else {
        showLoading('Uploading product photo...');
        const uploaded = await uploadProductPhoto(pendingProductPhotoFile, productId);
        updateData.image_url = uploaded.url;
        photoSaved = true;
        showLoading('Updating product...');
      }
    } else if (photoRemoveRequested) {
      if (productImageColumnSupported !== false) {
        updateData.image_url = null;
        photoRemoved = true;
      }
    }

    const shouldUpdateProductsRow = nameChanged || priceChanged || updateData.assigned_store !== undefined || Object.prototype.hasOwnProperty.call(updateData, 'image_url');
    if (shouldUpdateProductsRow) {
      let { error } = await supabase
        .from('products')
        .update(updateData)
        .eq('id', productId);

      if (error && Object.prototype.hasOwnProperty.call(updateData, 'image_url') && isMissingImageUrlColumnError(error)) {
        productImageColumnSupported = false;
        delete updateData.image_url;
        photoSaved = false;
        photoRemoved = false;
        photoWarning = '\n\nNote: Photo was not saved yet because the database needs an image_url column. Run: ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT;';
        if (nameChanged || priceChanged || updateData.assigned_store !== undefined) {
          ({ error } = await supabase.from('products').update(updateData).eq('id', productId));
        } else {
          error = null;
        }
      }

      if (error) throw error;
    }

    if (invUpdates.length > 0) {
      const { error: invErr } = await upsertStoreInventoryRows(invUpdates);
      if (invErr) throw invErr;
    }

    if (stockChanged) {
      logStockChange(productId, name, originalProduct.category || 'General', oldStock, newStock, newStock - oldStock);
    }

    closeAddProductModal();

    const changes = [];
    if (nameChanged) changes.push(`📝 Name: "${originalProduct.name}" → "${name}"`);
    if (priceChanged) changes.push(`💰 Price: RM ${originalProduct.price.toFixed(2)} → RM ${price.toFixed(2)}`);
    if (stockChanged) changes.push(`📦 Stock (${getStoreDisplayLabel(targetStore)}): ${oldStock} → ${newStock}`);
    if (availabilityChanged) changes.push(`🏪 Store availability updated`);
    if (photoSaved) changes.push(`📷 Product photo updated`);
    if (photoRemoved) changes.push(`🗑️ Product photo removed`);

    await showAlertModal('✅ Product Updated',
      `Product "${name}" updated successfully!\n\n${changes.map(c => `• ${c}`).join('\n')}${photoWarning}`
    );

    await fetchProductsFromSheet(true);
    renderProductGrid();
    populateEditProductSelect();
  } catch (err) {
    console.error('❌ Update error:', err);
    errorDiv.innerText = 'Failed to update product: ' + err.message;
    errorDiv.style.display = 'block';
  } finally {
    hideLoading();
  }
}

function clearAllProductCaches(deletedProductId = null) {
  preloadedDataMap = {};
  Object.keys(localStorage)
    .filter(key => key.startsWith('products_') || key.startsWith('products_hash_'))
    .forEach(key => localStorage.removeItem(key));

  if (deletedProductId != null) {
    const targetId = String(deletedProductId);
    products = products.filter(p => String(p.id) !== targetId);
    cart = cart.filter(item => String(item.product.id) !== targetId);
    stockHistory = stockHistory.filter(entry => String(entry.productId) !== targetId);
    if (stockTakeData && stockTakeData[deletedProductId]) {
      delete stockTakeData[deletedProductId];
    }
  }
}

function showDeleteScopeChoiceModal(productName, targetStoreName, otherStoreNames) {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modal-container" style="max-width: 440px;">
        <div class="modal-title">🗑️ Remove "${escapeHtml(productName)}"</div>
        <div class="modal-message" style="text-align: left; line-height: 1.5;">
          This product is currently enabled at <strong>${escapeHtml(targetStoreName)}</strong> and also at:
          <div style="margin: 6px 0 12px; padding: 8px 12px; background: #f8fafc; border-radius: 8px; font-size: 0.85rem; color: #334155;">
            🏪 ${escapeHtml(otherStoreNames)}
          </div>
          Choose how you want to remove it:
        </div>
        <div class="modal-buttons" style="flex-direction: column; gap: 8px;">
          <button id="deleteEverywhereBtn" class="modal-btn" style="background: #dc2626; color: white; width: 100%;">🗑️ Delete Permanently from Database (All Stores)</button>
          <button id="removeStoreOnlyBtn" class="modal-btn" style="background: #f59e0b; color: white; width: 100%;">🏪 Remove from ${escapeHtml(targetStoreName)} Only</button>
          <button id="cancelDeleteScopeBtn" class="modal-btn modal-btn-secondary" style="width: 100%;">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const cleanup = (choice) => {
      modal.remove();
      resolve(choice);
    };

    modal.querySelector('#deleteEverywhereBtn').addEventListener('click', () => cleanup('hard_delete'));
    modal.querySelector('#removeStoreOnlyBtn').addEventListener('click', () => cleanup('unlink_store'));
    modal.querySelector('#cancelDeleteScopeBtn').addEventListener('click', () => cleanup(null));
  });
}

async function hardDeleteProductFromDatabase(productId) {
  let { data: deletedRows, error: deleteErr } = await supabase
    .from('products')
    .delete()
    .eq('id', productId)
    .select('id');

  if (deleteErr) {
    // Clean up referencing stock_history records if a foreign key constraint blocked deletion
    const { error: stockHistErr } = await supabase
      .from('stock_history')
      .delete()
      .eq('product_id', productId);

    if (stockHistErr) {
      console.warn('⚠️ Could not clear stock_history rows for product:', stockHistErr);
    }

    const retryRes = await supabase
      .from('products')
      .delete()
      .eq('id', productId)
      .select('id');

    deletedRows = retryRes.data;
    deleteErr = retryRes.error;
  } else {
    // Best-effort cleanup of orphaned stock_history rows for deleted product
    const { error: histCleanupErr } = await supabase
      .from('stock_history')
      .delete()
      .eq('product_id', productId);
    if (histCleanupErr) {
      console.warn('⚠️ Non-blocking stock_history cleanup notice:', histCleanupErr);
    }
  }

  if (deleteErr) {
    throw deleteErr;
  }

  // Verify the row is truly gone from the database (catches silent RLS 0-row deletes)
  if (!deletedRows || deletedRows.length === 0) {
    const { data: remainingRow, error: verifyErr } = await supabase
      .from('products')
      .select('id')
      .eq('id', productId)
      .maybeSingle();

    if (verifyErr) throw verifyErr;
    if (remainingRow) {
      throw new Error('Database refused to delete this product row (check Supabase DELETE policy on the products table).');
    }
  }
}

async function deleteProductFromStore(productId) {
  if (!currentEmployee || (!currentEmployee.isAdmin && !ensureCurrentStoreInventoryAccess())) return;
  if (!productId) {
    await showAlertModal('Select Product', 'Please select a product to remove.');
    return;
  }

  const isNonAdmin = !currentEmployee.isAdmin;
  const targetStore = getActiveProductTargetStore();
  const targetStoreName = getStoreDisplayLabel(targetStore);
  const product = products.find(p => p.id == productId);
  if (!product) {
    await showAlertModal('Not Found', 'Product not found.');
    return;
  }

  if (isNonAdmin && !isProductAvailableAtStore(product, targetStore)) {
    await showAlertModal('Access Denied', 'You can only remove products from your assigned store.');
    return;
  }

  showLoading('Checking product record...');
  let liveProduct = null;
  let liveInventoryRows = [];
  try {
    const [prodRes, invRes] = await Promise.all([
      supabase
        .from('products')
        .select(PRODUCT_BASE_COLUMNS)
        .eq('id', productId)
        .maybeSingle(),
      supabase
        .from('store_inventory')
        .select('store_id,is_available')
        .eq('product_id', String(productId))
    ]);
    if (prodRes.error) throw prodRes.error;
    if (invRes.error) throw invRes.error;
    liveProduct = prodRes.data;
    liveInventoryRows = invRes.data || [];
  } catch (err) {
    hideLoading();
    console.error('❌ Failed to inspect product before delete:', err);
    await showAlertModal('Error', 'Failed to verify product in database: ' + err.message);
    return;
  }
  hideLoading();

  if (!liveProduct) {
    clearAllProductCaches(productId);
    updateCartUI();
    closeAddProductModal();
    await fetchProductsFromSheet(true);
    renderProductGrid();
    populateEditProductSelect();
    await showAlertModal('Removed', `"${product.name}" was already deleted from the database.`);
    return;
  }

  const liveAvailMap = {};
  liveInventoryRows.forEach(r => {
    liveAvailMap[r.store_id] = r.is_available !== false;
  });

  const otherActiveStores = stores.filter(s => {
    if (s.store_id === targetStore) return false;
    return liveAvailMap[s.store_id] === true || liveProduct.assigned_store === s.store_id;
  });

  let action = null;
  if (otherActiveStores.length === 0) {
    const confirmed = await showConfirmModal(
      '🗑️ Delete Product',
      `Permanently delete "${product.name}" from ${targetStoreName} and remove it completely from the database?`
    );
    if (!confirmed) return;
    action = 'hard_delete';
  } else if (!isNonAdmin) {
    const otherStoreNames = otherActiveStores.map(s => s.name || s.store_id).join(', ');
    action = await showDeleteScopeChoiceModal(product.name, targetStoreName, otherStoreNames);
    if (!action) return;
  } else {
    const confirmed = await showConfirmModal(
      '🗑️ Remove Product',
      `Remove "${product.name}" from ${targetStoreName}?\n\nThis product is also active in other stores and will remain available there.`
    );
    if (!confirmed) return;
    action = 'unlink_store';
  }

  showLoading(action === 'hard_delete' ? 'Deleting product from database...' : `Removing from ${targetStoreName}...`);
  try {
    if (action === 'hard_delete') {
      await hardDeleteProductFromDatabase(productId);
      clearAllProductCaches(productId);
    } else {
      const { error: invErr } = await upsertStoreInventoryRows([
        { store_id: targetStore, product_id: String(productId), is_available: false, stock: 0 }
      ]);
      if (invErr) throw invErr;

      if (liveProduct.assigned_store === targetStore) {
        const { error: updateErr } = await supabase
          .from('products')
          .update({ assigned_store: otherActiveStores[0].store_id })
          .eq('id', productId);
        if (updateErr) throw updateErr;
      }

      clearAllProductCaches(null);
      cart = cart.filter(item => String(item.product.id) !== String(productId));
    }

    updateCartUI();
    closeAddProductModal();
    await fetchProductsFromSheet(true);
    renderProductGrid();
    populateEditProductSelect();

    if (action === 'hard_delete') {
      await showAlertModal('🗑️ Product Deleted', `"${product.name}" has been permanently deleted from the database.`);
    } else {
      await showAlertModal('🗑️ Product Removed', `"${product.name}" has been removed from ${targetStoreName}.`);
    }
  } catch (err) {
    console.error('❌ Delete error:', err);
    await showAlertModal('Delete Failed', 'Could not cleanly remove product from the database:\n' + err.message);
  } finally {
    hideLoading();
  }
}

async function loadStockHistoryFromSheet() {
  if (!ensureCurrentStoreInventoryAccess()) return;
  showLoading('Loading saved stock history...');
  try {
    const { data, error } = await supabase
      .from('stock_history')
      .select('*')
      .eq('store', currentStore)
      .order('timestamp_ms', { ascending: false })
      .limit(100);
    
    if (error) throw error;
    
    if (data && data.length > 0) {
      stockHistory = data.map(entry => ({
        productId: entry.product_id,
        productName: entry.product_name,
        category: entry.category,
        oldStock: entry.old_stock,
        newStock: entry.new_stock,
        delta: entry.delta,
        timestamp: new Date(entry.timestamp).toLocaleString(),
        timestampMs: entry.timestamp_ms
      }));
      renderStockHistory();
    } else {
      stockHistory = [];
      renderStockHistory();
    }
  } catch (err) {
    console.error(err);
    await showAlertModal('Error', 'Failed to load saved stock history.');
  } finally {
    hideLoading();
  }
}

async function scheduleStockUpdate(productId, newStock) {
  if (updateStockTimeout) clearTimeout(updateStockTimeout);
  updateStockTimeout = setTimeout(() => {
    updateStockOnServer(productId, newStock);
  }, 500);
}
// ============================================================
// GET STORE PREFIX FOR TRANSACTION NUMBERS
// ============================================================

async function getStorePrefix(storeId) {
  try {
    // Find the store in the stores array
    const store = stores.find(s => s.store_id === storeId);
    
    if (store && store.prefix) {
      console.log(`📋 Using store prefix: ${store.prefix} for ${storeId}`);
      return store.prefix;
    }
    
    // If store not found or no prefix, generate one based on store ID
    console.log(`⚠️ No prefix found for ${storeId}, generating one...`);
    
    // Generate a prefix from store ID (first 3 letters + 2 digits)
    const base = storeId.substring(0, 3).toUpperCase();
    const hash = storeId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const num = String(hash % 90 + 10).padStart(2, '0');
    const prefix = `${base}${num}`;
    
    // If the store exists but has no prefix, update it in the database
    if (store) {
      const { error } = await supabase
        .from('stores')
        .update({ prefix: prefix })
        .eq('store_id', storeId);
      
      if (error) {
        console.warn('Failed to update store prefix:', error);
      } else {
        console.log(`✅ Generated and saved prefix: ${prefix} for ${storeId}`);
        // Update the local store object
        store.prefix = prefix;
      }
    }
    
    return prefix;
  } catch (err) {
    console.error('Error getting store prefix:', err);
    // Fallback: use store ID first 3 letters + random number
    const fallbackPrefix = storeId.substring(0, 3).toUpperCase() + String(Math.floor(Math.random() * 90 + 10));
    console.log(`⚠️ Using fallback prefix: ${fallbackPrefix}`);
    return fallbackPrefix;
  }
}
async function updateStockOnServer(productId, newStock) {
  if (!ensureCurrentStoreInventoryAccess()) return false;
  try {
    const { error } = await upsertStoreInventoryRows([
      { store_id: currentStore, product_id: String(productId), stock: newStock }
    ]);
    if (error) throw error;
    return true;
  } catch (err) {
    console.error("Error updating stock:", err);
    return false;
  }
}

// ==================== LOGIN ====================

async function finishLoginAfterVerification() {
  // ============================================================
  // ✅ Clear any existing sync interval to avoid duplicates
  // ============================================================
  if (window.autoSyncInterval) clearInterval(window.autoSyncInterval);

  // ============================================================
  // ✅ Refresh category → store mapping after login
  //    Needed so getStoreForCategory() works for checkout immediately
  // ============================================================
  await fetchCategoryStoreMap(true);

  // ============================================================
  // ✅ Force fresh fetch for the (now correctly set) currentStore
  // ============================================================
  await loadInitialData(true);

  // ============================================================
  // ✅ Make sure the sales-person dropdown shows the logged-in user
  // ============================================================
  if (soldBySelectCart && currentEmployee) {
    soldBySelectCart.value = currentEmployee.id;
  }

  // ============================================================
  // ✅ Apply role-based UI
  //    - Admin: store filter OFF → sees ALL products
  //    - Non-admin: locked to their assigned store
  //    - Also calls renderProductGrid() internally
  // ============================================================
  applyRoleBasedUI();

  // ============================================================
  // ✅ Hide payment breakdown rows for non-admin
  // ============================================================
  if (currentEmployee && !currentEmployee.isAdmin) {
    const paymentRowIds = [
      'adminReportCashTotal',
      'adminReportCardTotal',
      'adminReportQRTotal',
      'adminReportAlipayTotal'
    ];
    paymentRowIds.forEach(id => {
      const span = document.getElementById(id);
      if (span && span.parentElement && span.parentElement.classList.contains('stat-item')) {
        span.parentElement.style.display = 'none';
      }
    });
  }

  // ============================================================
  // ✅ Start all background services
  // ============================================================
  startReceiptPolling();
  updateCartUI();
  const hadViewAllBeforeRefresh = canViewAllStoreItems();
  loadMasterLocationConfig(true, 3000).then(() => {
    if (isCurrentUserSuperAdmin() && masterLocationConfig.autoFollow) {
      syncMasterLocationIfAutoFollow(checkoutLocationCache.coords || null);
    }
    updateCartGeoStatusUI();
  }).catch(() => {});
  loadMasterStoreConfig(true, 3000).then(async () => {
    if (currentEmployee && !hadViewAllBeforeRefresh && canViewAllStoreItems()) {
      await fetchProductsFromSheet(true);
      applyRoleBasedUI();
    }
  }).catch(() => {});
  checkNotificationSupport();
  updateStockAlertButtonUI();
  loadPendingSales();
  syncPendingSales();
  preloadSettlement();
  preloadReport();
  enableBarcodeScanner();
  refreshCategoryHighlighting();

  // ============================================================
  // ✅ AUTO-CONNECT TO ESP32 WIFI PRINTER BRIDGE
  //    Runs silently in the background — no user interaction needed
  //    If ESP32 is unreachable, POS still works normally
  // ============================================================
  tryAutoConnectPrinter()
    .then(success => {
      if (success) {
        console.log('✅ WiFi printer auto-connected successfully');
      } else {
        console.log('ℹ️ WiFi printer not available — will retry on manual connect');
      }
    })
    .catch(err => {
      console.log('ℹ️ Printer auto-connect skipped:', err.message);
    });

  // ============================================================
  // ✅ Final safety re-render of the product grid
  //    Ensures filter state is respected after all the above runs
  // ============================================================
  renderProductGrid();

  // ============================================================
  // ✅ Console summary for debugging
  // ============================================================
  console.log('✅ finishLoginAfterVerification complete:', {
    employee: currentEmployee?.name,
    isAdmin: currentEmployee?.isAdmin,
    currentStore: currentStore,
    storeFilterActive: storeFilterActive,
    showAllProductsInInventory: showAllProductsInInventory,
    productsLoaded: products.length,
    categoryStoreMapEntries: Object.keys(categoryStoreMap || {}).length,
    esp32PrinterUrl: ESP32_PRINTER_URL,
    printerConnected: isPrinterConnected
  });
}
async function loadInitialData(force = false) {
  try {
    const success = await fetchProductsFromSheet(force); // ✅ pass force through
    if (!success) throw new Error('Failed to load products');
    
    const employees = await loadAndCacheEmployees(force);
    populateSoldBySelect(employees);
    return true;
  } catch (err) {
    console.error(err);
    await showAlertModal('Error', 'Failed to load initial data.');
    return false;
  }
}

function enableBarcodeScanner() {
  scannerActive = true;
  const statusSpan = document.getElementById('barcodeStatus');
  if (statusSpan) {
    statusSpan.innerText = '📷 Barcode ready';
    statusSpan.style.background = '#e8f5e9';
  }
}

function disableBarcodeScanner() {
  scannerActive = false;
  resetBarcodeBuffer();
  const statusSpan = document.getElementById('barcodeStatus');
  if (statusSpan) {
    statusSpan.innerText = '⏸ Barcode off';
    statusSpan.style.background = '#f5f5f5';
  }
}

// ==================== PRELOAD ====================

async function preloadAllStoresData() {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  // ✅ Use dynamic stores from Supabase
  const storesList = await fetchStores();
  storesList.forEach(store => {
    preloadProductsForStore(store.store_id).catch(err => console.warn(`Preload failed for ${store.store_id}:`, err));
  });
}

async function preloadProductsForStore(store) {
  if (!currentEmployee || !currentEmployee.isAdmin) return;
  try {
    const cacheKey = `products_${store}`;
    const now = Date.now();
    const cached = localStorage.getItem(cacheKey);
    
    if (cached) {
      const { timestamp, products: cachedProducts } = JSON.parse(cached);
      if (now - timestamp < 60 * 1000) {
        let employees = cachedEmployees;
        if (employees.length === 0) {
          const empData = await loadAndCacheEmployees();
          employees = empData || [];
        }
        preloadedDataMap[store] = {
          products: cachedProducts,
          employees: employees
        };
        return;
      }
    }
    
    // ✅ Load products and this store's normalized store_inventory rows
    const [productsRes, invRows] = await Promise.all([
      fetchProductsRowsWithOptionalImage(),
      fetchAllStoreInventoryRows(store)
    ]);

    if (productsRes.error) throw productsRes.error;

    const invByProduct = buildInventoryByProductMap(invRows);
    const products = (productsRes.data || [])
      .map(p => {
        const rawInv = invByProduct.get(String(p.id)) || {};
        const storeInv = rawInv[store];
        return {
          id: p.id,
          name: p.name,
          price: parseFloat(p.price),
          stock: storeInv ? (parseInt(storeInv.stock, 10) || 0) : 0,
          category: p.category || "General",
          image_url: isSafeImageUrl(p.image_url) ? p.image_url.trim() : null,
          assigned_store: p.assigned_store || null,
          inventory: storeInv
            ? { [store]: { stock: parseInt(storeInv.stock, 10) || 0, is_available: storeInv.is_available !== false } }
            : {}
        };
      })
      .filter(p => isProductAvailableAtStore(p, store));
    
    let employees = cachedEmployees;
    if (employees.length === 0) {
      const empData = await loadAndCacheEmployees();
      employees = empData || [];
    }
    
    if (products) {
      const sortedProducts = products.sort((a, b) => a.name.localeCompare(b.name));
      preloadedDataMap[store] = {
        products: sortedProducts,
        employees: employees
      };
      localStorage.setItem(cacheKey, JSON.stringify({ 
        timestamp: now, 
        products: sortedProducts 
      }));
    }
  } catch (err) {
    console.error(`Preload failed for ${store}:`, err);
  }
}

async function preloadSettlement() {
  if (!currentEmployee) return; 
  try {
    const store = currentEmployee && !currentEmployee.isAdmin && currentEmployee.store ? currentEmployee.store : currentStore;
    currentStore = store;
    const storeSelectEl = document.getElementById('storeSelect');
    if (storeSelectEl && currentEmployee && !currentEmployee.isAdmin) storeSelectEl.value = store;
    const todayStr = getLocalDateString(new Date());
    const alreadySettled = await checkSettlementStatus(store, todayStr);
    if (!alreadySettled) {
      await refreshSettlementTotals(store, true);
    }
  } catch (err) {
    console.error('Preload settlement failed:', err);
  }
}

async function preloadReport() {
  if (!currentEmployee) return;   
  try {
    const todayStr = getLocalDateString(new Date());
    let store, employeeId;
    if (currentEmployee.isAdmin) {
      store = 'all';
      employeeId = 'all';
    } else {
      store = 'all';
      employeeId = currentEmployee.id;
    }
    const totals = await fetchSalesReport(store, employeeId, todayStr, todayStr, false, true);
    if (!totals) return;
    const chartData = await fetchSalesChartData(store, employeeId, todayStr, todayStr);
    const productData = await fetchProductSalesReport(store, employeeId, todayStr, todayStr);
    let employeeSalesData = null;
    if (currentEmployee.isAdmin) {
      const empData = await fetchEmployeeSalesData(store, todayStr, todayStr);
      if (empData) employeeSalesData = empData;
    }
    preloadedReportCache = {
      store,
      employeeId,
      from: todayStr,
      to: todayStr,
      totals: {
        totalSales: totals.totalSales,
        cashTotal: totals.cashTotal,
        cardTotal: totals.cardTotal,
        otherTotal: totals.otherTotal,
        alipayTotal: totals.alipayTotal,
        refundTotal: totals.refundTotal,
        refundedTransactionCount: totals.refundedTransactionCount,
        transactionCount: totals.transactionCount,
        totalItems: totals.totalItems
      },
      productDetails: productData,
      chartData: { ...chartData, employeeSales: employeeSalesData }
    };
    lastProductData = productData;

    if (currentEmployee.isAdmin) {
      try {
        const activeStoreIds = (stores || []).filter(s => s.is_active !== false).map(s => s.store_id);
        for (const storeName of activeStoreIds) {
          const [salesReport, empData] = await Promise.all([
            fetchSalesReport(storeName, 'all', todayStr, todayStr, false, true),
            fetchEmployeeSalesData(storeName, todayStr, todayStr)
          ]);
          if (salesReport) {
            setCachedStoreReport(storeName, todayStr, todayStr, { salesReport, employeeData: empData });
          }
        }
      } catch (err) {
        console.warn('Preload store breakdown failed:', err);
      }
    }

  } catch (err) {
    console.error('Preload report failed:', err);
  }
}

// ==================== BACKGROUND SYNC ====================

async function backgroundSync(force = false) {
  // ✅ ONLY sync if forced, or if we have pending sales, or if explicitly called
  if (!force) {
    // Check if there are pending sales that need syncing
    const pending = localStorage.getItem('pendingSales');
    if (!pending || JSON.parse(pending).length === 0) {
      console.log('⏸️ No pending sales to sync, skipping...');
      return;
    }
    console.log('📤 Found pending sales, syncing...');
  }
  
  if (syncInProgress) return;
  syncInProgress = true;
  try {
    if (stockTakeMode) {
      console.log('⏸️ Background sync paused - Stock Take mode active');
      syncInProgress = false;
      return;
    }
    
    const isNonAdmin = !!currentEmployee && !currentEmployee.isAdmin;
    if (isNonAdmin && !currentEmployee.store) {
      syncInProgress = false;
      return;
    }

    const store = isNonAdmin ? currentEmployee.store : currentStore;
    currentStore = store;
    const storeSelectEl = document.getElementById('storeSelect');
    if (storeSelectEl && isNonAdmin) storeSelectEl.value = store;
    const cacheKey = `products_${store}`;
    const hashKey = `products_hash_${store}`;
    const cached = localStorage.getItem(cacheKey);
    
    if (!cached) {
      const wasInStockTakeMode = stockTakeMode;
      await fetchProductsFromSheet(false);
      if (wasInStockTakeMode && !stockTakeMode) {
        stockTakeMode = true;
        renderStockTakeProductGrid();
      }
      return;
    }
    
    const { hash: cachedHash } = JSON.parse(cached);
    
    const invRows = await fetchAllStoreInventoryRows(store);
    const newHash = JSON.stringify(
      invRows
        .map(r => ({ id: r.product_id, stock: r.stock, avail: r.is_available }))
        .sort((a, b) => String(a.id).localeCompare(String(b.id)))
    );
    
    if (newHash !== cachedHash) {
      console.log("Hash mismatch, updating products...");
      const wasInStockTakeMode = stockTakeMode;
      await fetchProductsFromSheet(true);
      if (wasInStockTakeMode && !stockTakeMode) {
        stockTakeMode = true;
        renderStockTakeProductGrid();
      }
    } else {
      updateSyncStatus(true, Date.now());
      if (!stockTakeMode) {
        renderProductGrid();
      }
    }
  } catch (err) {
    console.warn("Background sync failed:", err);
    updateSyncStatus(false);
  } finally {
    syncInProgress = false;
  }
}

function updateSyncStatus(success, timestampMs) {
  const statusDiv = document.getElementById('syncStatus');
  if (!statusDiv) return;
  if (success && timestampMs) {
    lastSyncTimestamp = timestampMs;
    const date = new Date(timestampMs);
    const timeStr = date.toLocaleTimeString();
    statusDiv.innerHTML = `<i class="fas fa-check-circle"></i> <span>Synced ${timeStr}</span>`;
    statusDiv.className = 'sync-status';
    statusDiv.title = `Last sync: ${date.toLocaleString()}`;
  } else if (success && lastSyncTimestamp) {
    const date = new Date(lastSyncTimestamp);
    const timeStr = date.toLocaleTimeString();
    statusDiv.innerHTML = `<i class="fas fa-check-circle"></i> <span>Synced ${timeStr}</span>`;
    statusDiv.className = 'sync-status';
  } else {
    statusDiv.innerHTML = `<i class="fas fa-exclamation-triangle"></i> <span>Sync error</span>`;
    statusDiv.className = 'sync-status error';
  }
}

// ==================== RECEIPT POLLING ====================

function startReceiptPolling() {
  if (receiptPollingInterval) clearInterval(receiptPollingInterval);
  
  // ✅ First fetch with current filters
  fetchAndCacheReceipts();
  
  // ⚠️ Consider increasing interval or only polling when receipts modal is open
  receiptPollingInterval = setInterval(() => {
    // Only poll if receipts modal is open or if there are pending changes
    const modal = document.getElementById('receiptsModal');
    if (modal && modal.style.display === 'flex') {
      console.log('🔄 Auto-refresh receipts...');
      fetchAndCacheReceipts();
    }
  }, 30000);
}

function stopReceiptPolling() {
  if (receiptPollingInterval) {
    clearInterval(receiptPollingInterval);
    receiptPollingInterval = null;
  }
  cachedReceipts = null;
}
// ==================== RECORD SETTLEMENT ====================

async function recordSettlement(store, date, pettyCashFloat, cashSystem, cardSystem, qrSystem, alipaySystem, refundSystem, cashActual, cardActual, qrActual, alipayActual) {
  try {
    console.log('📝 Recording settlement for:', { store, date });
    
    // ✅ Get the store name dynamically
    const storeObj = stores.find(s => s.store_id === store);
    const storeName = storeObj ? storeObj.name : store.charAt(0).toUpperCase() + store.slice(1).replace('_', ' ');
    
    // ✅ FIRST: Check if settlement already exists and is collected
    const status = await checkSettlementStatus(store, date);
    
    if (status.exists && status.isCollected) {
      console.warn('⚠️ Settlement already collected for this date!');
      return { 
        success: false, 
        error: 'This settlement has already been collected and cannot be settled again.' 
      };
    }
    
    // ✅ Check if there are unsettled transactions
    const unsettledCount = await getUnsettledTransactionCount(store, date);
    
    if (unsettledCount === 0) {
      console.log('ℹ️ No unsettled transactions found for this date');
      return { 
        success: false, 
        error: 'No unsettled transactions found for this date.' 
      };
    }
    
    // ✅ Check if settlement already exists (but not collected yet)
    const { data: existing, error: checkError } = await supabase
      .from('settlements')
      .select('*')
      .eq('store', store)
      .eq('date', date)
      .maybeSingle();
    
    let result;
    
    if (existing) {
      // ✅ UPDATE existing settlement (only if not collected)
      if (existing.collected === true) {
        return { 
          success: false, 
          error: 'This settlement has already been collected and cannot be modified.' 
        };
      }
      
      console.log('⚠️ Settlement exists but not collected, updating...');
      
      const { data, error } = await supabase
        .from('settlements')
        .update({
          timestamp: new Date().toISOString(),
          employee_id: currentEmployee?.id || 'EMP001',
          employee_name: currentEmployee?.name || 'Unknown',
          petty_cash_float: parseFloat(pettyCashFloat) || 0,
          cash_system: parseFloat(cashSystem) || 0,
          card_system: parseFloat(cardSystem) || 0,
          qr_system: parseFloat(qrSystem) || 0,
          alipay_system: parseFloat(alipaySystem) || 0,
          refund_system: parseFloat(refundSystem) || 0,
          cash_actual: parseFloat(cashActual) || 0,
          card_actual: parseFloat(cardActual) || 0,
          qr_actual: parseFloat(qrActual) || 0,
          alipay_actual: parseFloat(alipayActual) || 0,
          status: 'recorded',
          collected: false,
          collected_by: null,
          collected_at: null
        })
        .eq('store', store)
        .eq('date', date)
        .select();
      
      if (error) {
        console.error('❌ Settlement update error:', error);
        return { success: false, error: error.message };
      }
      
      result = { success: true, data: data, updated: true };
      console.log('✅ Settlement updated successfully:', data);
      
    } else {
      // ✅ Insert new settlement
      const { data, error } = await supabase
        .from('settlements')
        .insert([{
          timestamp: new Date().toISOString(),
          employee_id: currentEmployee?.id || 'EMP001',
          employee_name: currentEmployee?.name || 'Unknown',
          store: store,
          petty_cash_float: parseFloat(pettyCashFloat) || 0,
          date: date,
          cash_system: parseFloat(cashSystem) || 0,
          card_system: parseFloat(cardSystem) || 0,
          qr_system: parseFloat(qrSystem) || 0,
          alipay_system: parseFloat(alipaySystem) || 0,
          refund_system: parseFloat(refundSystem) || 0,
          cash_actual: parseFloat(cashActual) || 0,
          card_actual: parseFloat(cardActual) || 0,
          qr_actual: parseFloat(qrActual) || 0,
          alipay_actual: parseFloat(alipayActual) || 0,
          status: 'recorded',
          collected: false,
          collected_by: null,
          collected_at: null
        }])
        .select();
      
      if (error) {
        console.error('❌ Settlement insert error:', error);
        return { success: false, error: error.message };
      }
      
      result = { success: true, data: data, updated: false };
      console.log('✅ Settlement recorded successfully:', data);
    }
    
    // ✅ Mark ALL transactions for this store and date as settled
    const startDate = new Date(date + 'T00:00:00+08:00');
    const endDate = new Date(date + 'T23:59:59+08:00');
    
    const { error: updateError } = await supabase
      .from('transactions')
      .update({ 
        settled: true 
      })
      .eq('store', store)
      .gte('timestamp', startDate.toISOString())
      .lte('timestamp', endDate.toISOString())
      .eq('settled', false);
    
    if (updateError) {
      console.warn('⚠️ Error updating unsettled transactions:', updateError);
    } else {
      console.log(`✅ Marked ${unsettledCount} transactions as settled for ${store} on ${date}`);
    }
    
    // ✅ Send Telegram notification with store name
    if (telegramAccounts) {
      const totalActual = (parseFloat(cashActual) || 0) + (parseFloat(cardActual) || 0) + 
                         (parseFloat(qrActual) || 0) + (parseFloat(alipayActual) || 0);
      
      const message = `💰 SETTLEMENT RECORDED\n` +
                     `🏪 Store: ${storeName}\n` +
                     `📅 Date: ${date}\n` +
                     `👤 By: ${currentEmployee?.name || 'Unknown'}\n` +
                     `💵 Cash: RM ${(parseFloat(cashActual) || 0).toFixed(2)}\n` +
                     `💳 Card: RM ${(parseFloat(cardActual) || 0).toFixed(2)}\n` +
                     `📱 QR Pay: RM ${(parseFloat(qrActual) || 0).toFixed(2)}\n` +
                     `💸 Alipay: RM ${(parseFloat(alipayActual) || 0).toFixed(2)}\n` +
                     `━━━━━━━━━━━━━━━━━━\n` +
                     `💰 TOTAL: RM ${totalActual.toFixed(2)}`;
      
      sendTelegramMessage(message);
    }
    
    return result;
    
  } catch (err) {
    console.error('❌ recordSettlement error:', err);
    return { success: false, error: err.message };
  }
}
// ==================== PENDING SALES ====================

let pendingSales = [];

function loadPendingSales() {
  const stored = localStorage.getItem('pendingSales');
  if (stored) pendingSales = JSON.parse(stored);
}

async function syncPendingSales() {
  if (!navigator.onLine) return;
  if (pendingSales.length === 0) return;

  console.log(`🔄 Syncing ${pendingSales.length} pending sales...`);
  
  const failed = [];
  for (const sale of pendingSales) {
    // ✅ Check if transaction already exists before trying to save
    const { data: existing, error: checkError } = await supabase
      .from('transactions')
      .select('transaction_id')
      .eq('transaction_id', sale.transaction_id)
      .maybeSingle();
    
    if (checkError) {
      console.error('Error checking existing transaction:', checkError);
      failed.push(sale);
      continue;
    }
    
    if (existing) {
      console.log(`⚠️ Transaction ${sale.transaction_id} already exists, skipping...`);
      continue;
    }
    
    const success = await saveTransactionToSheet(sale);
    if (!success) {
      failed.push(sale);
    }
  }
  
  if (failed.length === 0) {
    pendingSales = [];
    localStorage.removeItem('pendingSales');
    console.log('✅ All pending sales synced successfully');
  } else {
    pendingSales = failed;
    localStorage.setItem('pendingSales', JSON.stringify(pendingSales));
    console.log(`⚠️ ${failed.length} sale(s) failed. Will retry later.`);
  }
  hideLoading();
}

window.addEventListener('online', syncPendingSales);

// ==================== BARCODE SCANNER ====================

let barcodeBuffer = '';
let barcodeTimer = null;
let scannerActive = false;

function resetBarcodeBuffer() {
  barcodeBuffer = '';
  if (barcodeTimer) clearTimeout(barcodeTimer);
  barcodeTimer = null;
}

async function processBarcode() {
  if (!scannerActive) return;
  const code = barcodeBuffer.trim();
  if (code === '') return;
  
  let isEmployee = false;
  showLoading("🔍 Verifying PIN...");
  try {
    const employee = findEmployeeByPin(code);
    if (employee) {
      isEmployee = true;
      await switchToEmployee(employee);
    }
  } finally {
    hideLoading();
  }
  
  if (isEmployee) {
    resetBarcodeBuffer();
    return;
  }
  
  const codeLower = code.toLowerCase();
  const product = products.find(p =>
    String(p.id) === code ||
    (p.barcode && String(p.barcode).toLowerCase() === codeLower) ||
    (p.sku && String(p.sku).toLowerCase() === codeLower)
  );
  if (!product) {
    showAlertModal('Barcode not found', `Product with Barcode/SKU ${code} does not exist.`);
    resetBarcodeBuffer();
    return;
  }

  if (currentEmployee && !currentEmployee.isAdmin && !isProductAvailableAtStore(product, currentStore)) {
    showAlertModal('Barcode not found', `Product with Barcode/SKU ${code} does not exist.`);
    resetBarcodeBuffer();
    return;
  }
  if (inventoryMode) {
    updateStockForProduct(product.id, product.stock + 1, 1);
    const statusSpan = document.getElementById('barcodeStatus');
    if (statusSpan) {
      statusSpan.style.background = '#c8e6c9';
      setTimeout(() => { statusSpan.style.background = '#e8f5e9'; }, 200);
    }
  } else {
    addToCart(product);
    const statusSpan = document.getElementById('barcodeStatus');
    if (statusSpan) {
      statusSpan.style.background = '#c8e6c9';
      setTimeout(() => { statusSpan.style.background = '#e8f5e9'; }, 200);
    }
  }
  resetBarcodeBuffer();
}

// ==================== EVENT LISTENERS ====================

document.addEventListener('DOMContentLoaded', function() {
 restoreCustomerFromSession();
  // Store select
  if (storeSelect) {
    storeSelect.addEventListener('change', async () => {
      if (currentEmployee && !currentEmployee.isAdmin) { storeSelect.value = currentEmployee.store || currentStore; currentStore = currentEmployee.store || currentStore; return; }
      if (!storeSelect.disabled) {
        await selectStoreAsAdminCategory(storeSelect.value);
      }
    });
  }

  // Search and filter
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimeout);
      searchTimeout = setTimeout(renderProductGrid, 300);
    });
  }

  if (categorySelect) {
    categorySelect.addEventListener('change', async () => {
      if (currentEmployee && canViewAllStoreItems()) {
        await selectStoreAsAdminCategory(categorySelect.value);
      } else {
        renderProductGrid();
      }
    });
  }

  // View toggle
  document.getElementById('gridViewBtn').addEventListener('click', () => setViewMode('grid'));
  document.getElementById('listViewBtn').addEventListener('click', () => setViewMode('list'));

  document.getElementById('refreshProductsPanelBtn').addEventListener('click', async () => {
  localStorage.removeItem(`products_${currentStore}`);
  await fetchProductsFromSheet(true);
  renderProductGrid();
  
  // ✅ Also sync pending sales
  await syncPendingSales();
  
  await showAlertModal('✅ Synced', 'Products and pending sales synced successfully.');
});
// ==================== FINGERPRINT MAPPING EVENT LISTENERS ====================

// Open the add-mapping modal
// ==================== FINGERPRINT ENROLLMENT FLOW ====================

  // Low stock toggle
  document.getElementById('lowStockToggleBtn').addEventListener('click', toggleLowStockFilter);

  // Cart buttons
  document.getElementById('clearCartBtn').addEventListener('click', clearCart);
  document.getElementById('checkoutBtn').addEventListener('click', startCheckout);
  document.getElementById('claimPrizeBtn').addEventListener('click', showClaimPrizeModal);
  document.getElementById('specialPromoBtn').addEventListener('click', showSpecialPromoModal);
// ✅ Stock History buttons
  document.getElementById('saveStockHistoryBtn').addEventListener('click', saveStockHistoryToSheet);
  document.getElementById('clearStockHistoryBtn').addEventListener('click', clearStockHistory);
  // Customer modal
  document.getElementById('customerBtn').addEventListener('click', showCustomerModal);
  document.getElementById('findCustomerBtn').addEventListener('click', findCustomer);
  document.getElementById('saveCustomerBtn').addEventListener('click', saveCustomerFromModal);
  document.getElementById('cancelCustomerStep1Btn').addEventListener('click', () => document.getElementById('customerModal').style.display = 'none');
  document.getElementById('cancelCustomerStep2Btn').addEventListener('click', () => document.getElementById('customerModal').style.display = 'none');
  document.getElementById('closeCustomerModal').addEventListener('click', () => document.getElementById('customerModal').style.display = 'none');

  // Claim prize modal
  document.getElementById('closeClaimPrizeModal').addEventListener('click', () => {
    document.getElementById('claimPrizeModal').style.display = 'none';
    resetClaimBarcodeBuffer();
  });
  document.getElementById('cancelClaimBtn').addEventListener('click', () => {
    document.getElementById('claimPrizeModal').style.display = 'none';
    resetClaimBarcodeBuffer();
  });
  document.getElementById('cancelClaimStep2Btn').addEventListener('click', () => {
    document.getElementById('claimPrizeModal').style.display = 'none';
    resetClaimBarcodeBuffer();
  });
  document.getElementById('applyPrizeBtn').addEventListener('click', applyPrizeToCart);
  document.getElementById('checkReceiptBtn').addEventListener('click', checkReceiptForClaim);

  // Special promo modal
  document.getElementById('closeSpecialPromoModal').addEventListener('click', () => document.getElementById('specialPromoModal').style.display = 'none');
  document.getElementById('closeSpecialPromoModalBtn').addEventListener('click', () => document.getElementById('specialPromoModal').style.display = 'none');
  document.getElementById('applyCustomPercentPromoBtn').addEventListener('click', applyCustomPercentDiscount);
  document.getElementById('applyCustomPromoBtn').addEventListener('click', applyCustomDiscount);
  document.getElementById('promoStaffPurchase').addEventListener('click', applyStaffDiscount);

  // Add / Edit / Remove product
  document.getElementById('editProductHeaderBtn').addEventListener('click', function() {
    showAddProductModal();
  });
  document.getElementById('confirmAddProductBtn').addEventListener('click', function() {
    if (productEditMode) {
      updateProduct();
    } else {
      addNewProduct();
    }
  });
  document.getElementById('deleteProductBtn')?.addEventListener('click', function() {
    const productId = document.getElementById('editProductSelect')?.value;
    deleteProductFromStore(productId);
  });
  document.getElementById('cancelAddProductBtn').addEventListener('click', closeAddProductModal);
  document.getElementById('closeAddProductModal').addEventListener('click', closeAddProductModal);
  document.getElementById('newProductCategorySelect').addEventListener('change', toggleNewCategoryInput);

  // Product photo upload & remove controls
  document.getElementById('uploadProductPhotoBtn')?.addEventListener('click', () => {
    document.getElementById('productPhotoInput')?.click();
  });
  document.getElementById('productPhotoPreview')?.addEventListener('click', () => {
    document.getElementById('productPhotoInput')?.click();
  });
  document.getElementById('productPhotoInput')?.addEventListener('change', function() {
    const file = this.files && this.files[0];
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      showAlertModal('Invalid File', 'Please select a valid image file (JPG, PNG, or WebP).');
      this.value = '';
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      showAlertModal('File Too Large', 'Please choose an image smaller than 12 MB.');
      this.value = '';
      return;
    }
    revokePendingProductPhotoObjectUrl();
    pendingProductPhotoFile = file;
    pendingProductPhotoRemove = false;
    pendingProductPhotoPreviewUrl = URL.createObjectURL(file);
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const hint = productImageColumnSupported === false
      ? `Selected: ${file.name}. Note: Run ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url TEXT; to save.`
      : `Ready to upload: ${file.name} (${sizeKb} KB, auto-resized on save).`;
    setProductPhotoPreview(pendingProductPhotoPreviewUrl, hint);
  });
  document.getElementById('removeProductPhotoBtn')?.addEventListener('click', () => {
    revokePendingProductPhotoObjectUrl();
    pendingProductPhotoFile = null;
    pendingProductPhotoRemove = true;
    const fileInput = document.getElementById('productPhotoInput');
    if (fileInput) fileInput.value = '';
    setProductPhotoPreview('', 'Photo will be removed when you save.');
  });

  // Barcode labels modal events
  document.getElementById('printBarcodesBtn')?.addEventListener('click', () => {
    if (!hasPermission('barcodes')) {
      showAlertModal('Access Denied', 'Barcode printing is restricted for your account.');
      return;
    }
    const storeProducts = products.filter(p => !storeFilterActive || isProductAvailableAtStore(p, currentStore));
    openBarcodeLabelsModal(storeProducts);
  });
  document.getElementById('barcodeCopiesInput')?.addEventListener('input', renderBarcodeLabelGrid);
  document.getElementById('printBarcodeLabelsConfirmBtn')?.addEventListener('click', printBarcodeLabelsFromModal);
  document.getElementById('closeBarcodeLabelModal')?.addEventListener('click', () => {
    document.getElementById('barcodeLabelModal').style.display = 'none';
  });
  document.getElementById('closeBarcodeLabelFooterBtn')?.addEventListener('click', () => {
    document.getElementById('barcodeLabelModal').style.display = 'none';
  });
  document.getElementById('barcodeLabelModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'barcodeLabelModal') {
      document.getElementById('barcodeLabelModal').style.display = 'none';
    }
  });

  // Side menu (Report button removed)
  document.getElementById('sideReportBtn')?.addEventListener('click', wrapMenuAction(openReportsModal));
  document.getElementById('sideDashboardBtn')?.addEventListener('click', wrapMenuAction(() => {
    if (!hasPermission('dashboard')) {
      showAlertModal('Access Denied', 'Sales Dashboard is restricted for your account.');
      return;
    }
    const savedSession = currentEmployee ? savePosAuthSession(currentEmployee) : null;
    writeNavHandoff('to_dashboard', savedSession);
    let dashUrl = './dashboard.html?from=pos#from=pos';
    try {
      const target = new URL('dashboard.html', window.location.href);
      target.search = 'from=pos';
      target.hash = 'from=pos';
      dashUrl = target.href;
    } catch (e) {}
    window.location.href = dashUrl;
  }));
  document.getElementById('sideSettlementBtn').addEventListener('click', wrapMenuAction(() => { openSettlementModal(); }));
  document.getElementById('sideCollectionBtn').addEventListener('click', wrapMenuAction(() => { openCollectionModal(); }));
  document.getElementById('sideInventoryBtn').addEventListener('click', wrapMenuAction(() => { toggleInventoryMode(); }));
 // ==================== OPEN RECEIPTS MODAL ====================

document.getElementById('sideReceiptsBtn').addEventListener('click', wrapMenuAction(async () => {
  if (!hasPermission('receipts')) {
    await showAlertModal('Access Denied', 'Receipts access is restricted for your account.');
    return;
  }
  const modal = document.getElementById('receiptsModal');
  if (modal) {
    modal.style.display = 'flex';
    
    // Check if we have cached receipts
    const cached = localStorage.getItem('cachedReceipts');
    if (cached) {
      try {
        const { timestamp, receipts } = JSON.parse(cached);
        if (Date.now() - timestamp < 5 * 60 * 1000) {
          cachedReceipts = receipts;
          renderReceiptsList(cachedReceipts);
          const msg = document.getElementById('receiptsLoadingMsg');
          if (msg) msg.style.display = 'none';
        }
      } catch(e) { 
        console.warn('Cache read error:', e); 
      }
    }

    // Show loading message
    let loadingMsg = document.getElementById('receiptsLoadingMsg');
    if (!loadingMsg) {
      loadingMsg = document.createElement('div');
      loadingMsg.id = 'receiptsLoadingMsg';
      loadingMsg.style.textAlign = 'center';
      loadingMsg.style.padding = '20px';
      loadingMsg.style.background = '#f8fafc';
      loadingMsg.style.borderRadius = '12px';
      loadingMsg.style.margin = '10px 0';
      loadingMsg.innerText = 'Loading receipts...';
      const receiptsList = document.getElementById('receiptsList');
      if (receiptsList) receiptsList.insertAdjacentElement('beforebegin', loadingMsg);
    }
    loadingMsg.style.display = 'block';
  }

  // ✅ Handle Admin vs Non-Admin UI
  if (currentEmployee?.isAdmin) {
    // ADMIN: Show store and employee filters (enabled)
    const receiptsEmpFilter = document.getElementById('receiptsEmployeeFilter');
    const receiptsStoreFilter = document.getElementById('receiptsStoreFilterGroup');
    if (receiptsEmpFilter) receiptsEmpFilter.style.display = 'flex';
    if (receiptsStoreFilter) receiptsStoreFilter.style.display = 'flex';
    
    // Populate employee dropdown
    const employees = await fetchEmployees();
    const receiptsEmpSelect = document.getElementById('receiptsEmployeeSelect');
    if (receiptsEmpSelect) {
      receiptsEmpSelect.innerHTML = '<option value="all">All Employees</option>';
      employees.forEach(emp => {
        const opt = document.createElement('option');
        opt.value = emp.id;
        opt.textContent = `${emp.name} (ID: ${emp.id})`;
        receiptsEmpSelect.appendChild(opt);
      });
    }
    
    // ✅ Enable store select for admin and set default
    const receiptsStore = document.getElementById('receiptsStoreSelect');
    if (receiptsStore) {
      receiptsStore.disabled = false;
      // ✅ If there's a saved filter, use it
      if (currentReceiptFilters.store && currentReceiptFilters.store !== 'all') {
        receiptsStore.value = currentReceiptFilters.store;
      }
    }
    
  } else {
    // NON-ADMIN: Hide employee filter (only show store filter)
    const receiptsEmpFilter = document.getElementById('receiptsEmployeeFilter');
    if (receiptsEmpFilter) receiptsEmpFilter.style.display = 'none';
    
    const receiptsStoreFilter = document.getElementById('receiptsStoreFilterGroup');
    if (receiptsStoreFilter) receiptsStoreFilter.style.display = 'flex';
    
    const receiptsStore = document.getElementById('receiptsStoreSelect');
    if (receiptsStore) {
      receiptsStore.value = currentStore;
      receiptsStore.disabled = true;  // Non-admin cannot change store
    }
  }

  // ✅ Populate store dropdowns
  populateStoreSelects();

  // ✅ If admin and no filters set, default to 'all'
  if (currentEmployee?.isAdmin && !currentReceiptFilters.store) {
    currentReceiptFilters.store = 'all';
    currentReceiptFilters.employee = 'all';
  }

  // If we have cached receipts, display them
  if (cachedReceipts) {
    renderReceiptsList(cachedReceipts);
    const msg = document.getElementById('receiptsLoadingMsg');
    if (msg) msg.style.display = 'none';
  }
  
  // Update receipts with filters
  updateReceipts();
}));
  document.getElementById('sideDrawerBtn').addEventListener('click', wrapMenuAction(async () => {
    if (!hasPermission('drawer')) {
      await showAlertModal('Access Denied', 'Cash drawer access is restricted for your account.');
      return;
    }
    if (!window.printerAPI || !window.printerAPI.isConnected) {
      await showAlertModal('Printer not connected', 'Please connect a printer first using the printer icon.');
    } else {
      await window.printerAPI.openDrawer();
    }
  }));
  document.getElementById('sideStockAlertBtn').addEventListener('click', wrapMenuAction(async () => {
    if (!hasPermission('stock_alerts')) return;
    if (!notificationsEnabled) await enableStockNotifications();
    else disableStockNotifications();
    updateStockAlertButtonUI();
  }));
  document.getElementById('sideTelegramBtn').addEventListener('click', wrapMenuAction(() => { showTelegramModal(); }));
  document.getElementById('sideWhatsAppBtn')?.addEventListener('click', wrapMenuAction(() => { showWhatsAppModal(); }));
  document.getElementById('sideMasterLocationBtn')?.addEventListener('click', wrapMenuAction(() => {
    openStoreManagementModal();
    const card = document.getElementById('masterLocationCard');
    if (card && typeof card.scrollIntoView === 'function') {
      setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }
  }));
  document.getElementById('sideStockTakeBtn').addEventListener('click', wrapMenuAction(() => {
    if (!hasPermission('stock_take')) {
      showAlertModal('Access Denied', 'Stock Take access is restricted for your account.');
      return;
    }
    toggleStockTakeMode();
  }));
  document.getElementById('sideStockTakeApprovalBtn').addEventListener('click', wrapMenuAction(openStockTakeApprovalModal));

  // Stock take buttons
  document.getElementById('submitStockTakeBtn').addEventListener('click', submitStockTake);

  // Report modal
  document.getElementById('closeAdminReportBtn').addEventListener('click', () => {
    document.getElementById('adminReportModal').style.display = 'none';
  });
  document.getElementById('closeAdminReportModal').addEventListener('click', () => {
    document.getElementById('adminReportModal').style.display = 'none';
  });
  document.getElementById('adminReportStoreSelect').addEventListener('change', () => updateAdminReport(true));
  document.getElementById('adminReportEmployeeSelect').addEventListener('change', () => updateAdminReport(true));
  document.getElementById('adminReportDateRangeSelect').addEventListener('change', (e) => {
    const customRange = document.getElementById('adminReportCustomDateRange');
    if (customRange) customRange.style.display = e.target.value === 'custom' ? 'flex' : 'none';
    updateAdminReport(true);
  });
  document.getElementById('adminReportFromDate').addEventListener('change', () => updateAdminReport(true));
  document.getElementById('adminReportToDate').addEventListener('change', () => updateAdminReport(true));

  // Receipts modal
  document.getElementById('closeReceiptsBtn').addEventListener('click', () => document.getElementById('receiptsModal').style.display = 'none');
  document.getElementById('closeReceiptsModal').addEventListener('click', () => document.getElementById('receiptsModal').style.display = 'none');
  document.getElementById('receiptsStoreSelect').addEventListener('change', updateReceipts);
  document.getElementById('receiptsEmployeeSelect').addEventListener('change', updateReceipts);
  document.getElementById('receiptsDateRangeSelect').addEventListener('change', (e) => {
    const customRange = document.getElementById('receiptsCustomDateRange');
    if (customRange) customRange.style.display = e.target.value === 'custom' ? 'flex' : 'none';
    updateReceipts();
  });
  document.getElementById('receiptsFromDate').addEventListener('change', updateReceipts);
  document.getElementById('receiptsToDate').addEventListener('change', updateReceipts);
  document.getElementById('receiptsSearch').addEventListener('input', updateReceipts);

  // Settlement modal
  document.getElementById('closeSettlementModal').addEventListener('click', () => document.getElementById('settlementModal').style.display = 'none');
  document.getElementById('closeSettlementModalBtn').addEventListener('click', () => document.getElementById('settlementModal').style.display = 'none');
  document.getElementById('settlementStoreSelect').addEventListener('change', async () => {
    if (currentEmployee?.isAdmin) {
      const newStore = document.getElementById('settlementStoreSelect').value;
      await refreshSettlementTotals(newStore);
    }
  });

document.getElementById('checkSettlementBtn').addEventListener('click', async () => {
  const errorFields = ['actualCash', 'actualCard', 'actualQR', 'actualAlipay'];
  errorFields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('error-field');
  });

  const actualCash = parseFloat(document.getElementById('actualCash').value);
  const actualCard = parseFloat(document.getElementById('actualCard').value);
  const actualQR = parseFloat(document.getElementById('actualQR').value);
  const actualAlipay = parseFloat(document.getElementById('actualAlipay').value);

  if (isNaN(actualCash) || isNaN(actualCard) || isNaN(actualQR) || isNaN(actualAlipay)) {
    document.getElementById('settlementError').innerHTML = '❌ Please fill in all actual settlement amounts.';
    document.getElementById('settlementError').style.display = 'block';
    return;
  }

  const sysCash = parseFloat(document.getElementById('sysCash').innerText.replace('RM ', '')) || 0;
  const sysCard = parseFloat(document.getElementById('sysCard').innerText.replace('RM ', '')) || 0;
  const sysQR = parseFloat(document.getElementById('sysQR').innerText.replace('RM ', '')) || 0;
  const sysAlipay = parseFloat(document.getElementById('sysAlipay').innerText.replace('RM ', '')) || 0;
  const sysRefund = parseFloat(document.getElementById('sysRefund').innerText.replace('RM ', '')) || 0;

  let errors = [];
  let wrongFields = [];

  if (Math.abs(actualCash - sysCash) > 0.01) {
    errors.push(`Cash: system RM ${sysCash.toFixed(2)} vs actual RM ${actualCash.toFixed(2)}`);
    wrongFields.push('actualCash');
  }
  if (Math.abs(actualCard - sysCard) > 0.01) {
    errors.push(`Card: system RM ${sysCard.toFixed(2)} vs actual RM ${actualCard.toFixed(2)}`);
    wrongFields.push('actualCard');
  }
  if (Math.abs(actualQR - sysQR) > 0.01) {
    errors.push(`QR Pay: system RM ${sysQR.toFixed(2)} vs actual RM ${actualQR.toFixed(2)}`);
    wrongFields.push('actualQR');
  }
  if (Math.abs(actualAlipay - sysAlipay) > 0.01) {
    errors.push(`Alipay: system RM ${sysAlipay.toFixed(2)} vs actual RM ${actualAlipay.toFixed(2)}`);
    wrongFields.push('actualAlipay');
  }

  wrongFields.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('error-field');
  });

  if (errors.length > 0) {
    document.getElementById('settlementError').innerHTML = errors.join('<br>');
    document.getElementById('settlementError').style.display = 'block';
    document.getElementById('recordSettlementBtn').style.display = 'none';
    document.getElementById('checkSettlementBtn').style.display = 'block';
    return;
  }

  // ✅ Get the date from window._settlementData if it exists (for past date settlement)
  const store = document.getElementById('settlementStoreSelect').value;
  const date = window._settlementData?.date || getLocalDateString(new Date());
  
  const status = await checkSettlementStatus(store, date);
  
  if (status.exists && status.isCollected) {
    document.getElementById('settlementError').innerHTML = `
      ❌ This settlement has already been collected and cannot be settled again.<br>
      <span style="font-size: 0.85rem; color: #64748b;">
        Collected on: ${new Date(status.settlement.collected_at).toLocaleString()}<br>
        Collected by: ${status.settlement.collected_by || 'Unknown'}
      </span>
    `;
    document.getElementById('settlementError').style.display = 'block';
    document.getElementById('recordSettlementBtn').style.display = 'none';
    document.getElementById('checkSettlementBtn').style.display = 'block';
    return;
  }

  // ✅ All good - show record button
  document.getElementById('settlementError').style.display = 'none';
  document.getElementById('checkSettlementBtn').style.display = 'none';
  document.getElementById('recordSettlementBtn').style.display = 'block';
  
  // Update the settlement data with the checked values
  window._settlementData = {
    ...(window._settlementData || {}),
    store: store,
    date: date,
    pettyCashFloat: parseFloat(document.getElementById('pettyCashFloat').value) || 0,
    cashSystem: sysCash,
    cardSystem: sysCard,
    qrSystem: sysQR,
    alipaySystem: sysAlipay,
    refundSystem: sysRefund,
    cashActual: actualCash,
    cardActual: actualCard,
    qrActual: actualQR,
    alipayActual: actualAlipay
  };
  
  console.log('✅ Settlement check passed. Ready to record:', window._settlementData);
});
 document.getElementById('recordSettlementBtn').addEventListener('click', async () => {
  if (!window._settlementData) {
    await showAlertModal('Error', 'No settlement data found. Please check again.');
    return;
  }
  
  showLoading('Recording settlement...');
  
  try {
    const data = window._settlementData;
    
    const result = await recordSettlement(
      data.store,
      data.date,
      data.pettyCashFloat,
      data.cashSystem,
      data.cardSystem,
      data.qrSystem,
      data.alipaySystem,
      data.refundSystem,
      data.cashActual,
      data.cardActual,
      data.qrActual,
      data.alipayActual
    );
    
    if (result.success) {
      const message = result.updated 
        ? `Settlement for ${data.store} on ${data.date} has been updated successfully.`
        : `Settlement for ${data.store} on ${data.date} has been recorded successfully.`;
      
      await showAlertModal('✅ Settlement Complete', message);
      
      // ✅ AUTO-PRINT SETTLEMENT REPORT
      console.log('🖨️ Auto-printing settlement report...');
      
      // Check if printer is connected
      if (!isPrinterConnected) {
        const connectNow = await showConfirmModal(
          '🖨️ Printer Not Connected',
          'Would you like to connect a printer to print the settlement report?'
        );
        if (connectNow) {
          showLoading('Opening Bluetooth selection...');
          try {
            await connectPrinter();
            hideLoading();
          } catch (err) {
            hideLoading();
            await showAlertModal('Connection Failed', 'Could not connect to printer. You can print later from Settlement History.');
          }
        } else {
          await showAlertModal('📋 Reminder', 'Settlement report was not printed. You can reprint later from Settlement History.');
        }
      }
      
           // Print the settlement report if printer is connected
      if (isPrinterConnected) {
        const printed = await printSettlementReportWithAnimation(
          data.store,
          data.date,
          {
            cashSystem: data.cashSystem,
            cardSystem: data.cardSystem,
            qrSystem: data.qrSystem,
            alipaySystem: data.alipaySystem,
            refundSystem: data.refundSystem,
            cashActual: data.cashActual,
            cardActual: data.cardActual,
            qrActual: data.qrActual,
            alipayActual: data.alipayActual,
            pettyCash: data.pettyCashFloat
          }
        );
        
        if (printed) {
          await showAlertModal('✅ Settlement Printed', 'Settlement report has been printed successfully.');
        } else {
          await showAlertModal('⚠️ Print Failed', 'Settlement recorded but print failed. You can reprint later from Settlement History.');
        }
      }
      
      // Close modal and refresh
      document.getElementById('settlementModal').style.display = 'none';
      await refreshSettlementTotals(data.store);
      
    } else {
      throw new Error(result.error || 'Unknown error');
    }
    
  } catch (err) {
    console.error('Settlement error:', err);
    await showAlertModal('Error', '❌ Failed to record settlement: ' + err.message);
  } finally {
    hideLoading();
    window._settlementData = null;
  }
});

  // Reprint settlement
  document.getElementById('reprintSettlementBtn').addEventListener('click', () => {
    const settlementModal = document.getElementById('settlementModal');
    if (settlementModal) settlementModal.style.display = 'none';
    showReprintSettlementModal();
  });
  document.getElementById('closeReprintModal').addEventListener('click', () => {
    document.getElementById('reprintSettlementModal').style.display = 'none';
    openSettlementModal();
  });
  document.getElementById('cancelReprintSettlementBtn').addEventListener('click', () => {
    document.getElementById('reprintSettlementModal').style.display = 'none';
    openSettlementModal();
  });
  document.getElementById('confirmReprintSettlementBtn').addEventListener('click', reprintSelectedSettlement);

  // Collection modal
  document.getElementById('closeCollectionModal').addEventListener('click', () => document.getElementById('collectionModal').style.display = 'none');
  document.getElementById('closeCollectionModalBtn').addEventListener('click', () => document.getElementById('collectionModal').style.display = 'none');
  document.getElementById('collectionStoreSelect').addEventListener('change', filterCollectionTable);
  document.getElementById('selectAllCheckbox').addEventListener('change', (e) => {
    document.querySelectorAll('.collection-checkbox').forEach(cb => cb.checked = e.target.checked);
    updateCollectionButtonState();
  });
 // Inside the collectSelectedBtn click handler
document.getElementById('collectSelectedBtn').addEventListener('click', async () => {
  const selectedIds = Array.from(document.querySelectorAll('.collection-checkbox:checked')).map(cb => cb.value);
  if (selectedIds.length === 0) return;
  
  showLoading('Marking as collected...');
  try {
    // ✅ First, check if any selected are already collected
    const { data: checkData, error: checkError } = await supabase
      .from('settlements')
      .select('id, collected, store, cash_actual, card_actual, qr_actual, alipay_actual, date')
      .in('id', selectedIds);
    
    if (checkError) throw checkError;
    
    const alreadyCollected = checkData.filter(s => s.collected === true);
    if (alreadyCollected.length > 0) {
      await showAlertModal('⚠️ Already Collected', 
        `${alreadyCollected.length} settlement(s) are already marked as collected.\n` +
        `Please refresh and try again.`
      );
      hideLoading();
      await loadAllUnsettledCash();
      return;
    }
    
    // ✅ Update the settlements table
    const { error } = await supabase
      .from('settlements')
      .update({ 
        collected: true, 
        collected_by: currentEmployee?.name || 'Unknown',
        collected_at: new Date().toISOString()
      })
      .in('id', selectedIds)
      .eq('collected', false);
    
    if (error) throw error;
    
    // ✅ Send Telegram notification with store names
    if (telegramAccounts && checkData.length > 0) {
      // Group by store
      const storeGroups = {};
      checkData.forEach(item => {
        const storeName = getStoreName(item.store);
        if (!storeGroups[storeName]) {
          storeGroups[storeName] = { total: 0, count: 0, items: [] };
        }
        const total = (parseFloat(item.cash_actual) || 0) + (parseFloat(item.card_actual) || 0) + 
                     (parseFloat(item.qr_actual) || 0) + (parseFloat(item.alipay_actual) || 0);
        storeGroups[storeName].total += total;
        storeGroups[storeName].count++;
        storeGroups[storeName].items.push(item);
      });
      
      let message = `✅ CASH COLLECTED\n`;
      message += `👤 By: ${currentEmployee?.name || 'Unknown'}\n`;
      message += `🕐 Time: ${new Date().toLocaleString()}\n━━━━━━━━━━━━━━━━━━\n`;
      
      let grandTotal = 0;
      for (const [storeName, data] of Object.entries(storeGroups)) {
        message += `🏪 ${storeName}: RM ${data.total.toFixed(2)} (${data.count} settlements)\n`;
        grandTotal += data.total;
      }
      message += `━━━━━━━━━━━━━━━━━━\n`;
      message += `💰 GRAND TOTAL: RM ${grandTotal.toFixed(2)}`;
      
      sendTelegramMessage(message);
    }
    
    await showAlertModal('Success', `${selectedIds.length} settlement(s) marked as collected.`);
    await loadAllUnsettledCash();
  } catch (err) {
    console.error(err);
    await showAlertModal('Error', 'Failed to mark as collected: ' + err.message);
  } finally {
    hideLoading();
  }
});

  // Collection history filters
  document.getElementById('historyDateRangeSelect').addEventListener('change', () => {
    const isCustom = document.getElementById('historyDateRangeSelect').value === 'custom';
    document.getElementById('historyCustomDateRange').style.display = isCustom ? 'flex' : 'none';
  });
  document.getElementById('applyHistoryFilterBtn').addEventListener('click', async () => {
    const range = document.getElementById('historyDateRangeSelect').value;
    let from = null, to = null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (range === 'today') {
      from = to = getLocalDateString(today);
    } else if (range === 'week') {
      const end = new Date(today);
      const start = new Date(today);
      start.setDate(start.getDate() - 6);
      from = getLocalDateString(start);
      to = getLocalDateString(end);
    } else if (range === 'month') {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      from = getLocalDateString(start);
      const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      to = getLocalDateString(end);
    } else if (range === 'custom') {
      from = document.getElementById('historyFromDate').value;
      to = document.getElementById('historyToDate').value;
      if (!from || !to) return;
    }
    await loadCollectionHistory(from, to);
  });

  // Toggle product details
  document.getElementById('toggleProductDetailsBtn').addEventListener('click', async () => {
    productDetailsVisible = !productDetailsVisible;
    if (productDetailsVisible) {
      document.getElementById('productDetailsContainer').style.display = 'block';
      document.getElementById('toggleProductDetailsBtn').innerText = '📦 Hide Product Details';
      
      if (currentEmployee && !currentEmployee.isAdmin) {
        setTimeout(() => {
          hidePaymentRowsForNonAdmin();
        }, 100);

        const rangeSelect = document.getElementById('nonAdminDateRangeSelect');
        const customDiv = document.getElementById('nonAdminCustomDateRange');
        const fromDate = document.getElementById('nonAdminFromDate');
        const toDate = document.getElementById('nonAdminToDate');
        let from, to;
        
        const range = rangeSelect.value;
        const now = new Date();
        
        if (range === 'today') {
          from = to = getLocalDateString(now);
        } else if (range === 'week') {
          const start = new Date(now);
          const dayOfWeek = now.getDay();
          const diffToMonday = (dayOfWeek === 0 ? 6 : dayOfWeek - 1);
          start.setDate(now.getDate() - diffToMonday);
          from = getLocalDateString(start);
          const end = new Date(start);
          end.setDate(start.getDate() + 6);
          to = getLocalDateString(end);
        } else if (range === 'month') {
          const start = new Date(now.getFullYear(), now.getMonth(), 1);
          from = getLocalDateString(start);
          const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          to = getLocalDateString(end);
        } else if (range === 'year') {
          const start = new Date(now.getFullYear(), 0, 1);
          from = getLocalDateString(start);
          const end = new Date(now.getFullYear(), 11, 31);
          to = getLocalDateString(end);
        } else if (range === 'custom') {
          from = fromDate.value;
          to = toDate.value;
          if (!from || !to) {
            from = to = getLocalDateString(now);
          }
        }
        
        if (from && to) {
          const productData = await fetchProductSalesReport(currentStore, currentEmployee.id, from, to);
          renderProductDetails(productData);
        }
      } else {
        await updateAdminReport(true);
      }
    } else {
      document.getElementById('productDetailsContainer').style.display = 'none';
      document.getElementById('toggleProductDetailsBtn').innerText = '📦 Show Product Details';
    }
  });

  // Telegram modal
  document.getElementById('saveTelegramSettingsBtn').addEventListener('click', saveTelegramSettings);
  document.getElementById('closeTelegramModal').addEventListener('click', () => document.getElementById('telegramModal').style.display = 'none');
  document.getElementById('closeTelegramModalBtn').addEventListener('click', () => document.getElementById('telegramModal').style.display = 'none');

  // WhatsApp modal
  document.getElementById('checkWhatsAppEdgeBtn')?.addEventListener('click', () => checkWhatsAppEdgeStatus(true));
  document.getElementById('listGreenApiGroupsBtn')?.addEventListener('click', loadGreenApiGroups);
  document.getElementById('connectWhatsAppQrBtn')?.addEventListener('click', connectWhatsAppQr);
  document.getElementById('disconnectWhatsAppBtn')?.addEventListener('click', disconnectWhatsAppLink);
  document.getElementById('saveWhatsAppSettingsBtn')?.addEventListener('click', saveWhatsAppSettings);
  document.getElementById('sendLowStockWhatsAppNowBtn')?.addEventListener('click', sendLowStockSummaryToWhatsApp);
  document.getElementById('closeWhatsAppModal')?.addEventListener('click', closeWhatsAppModal);
  document.getElementById('closeWhatsAppModalBtn')?.addEventListener('click', closeWhatsAppModal);

  // Login modal
  document.getElementById('closeLoginModal').addEventListener('click', resetLoginBarcodeBuffer);

  // Printer
  // Printer icon → open modal
const printerIconBtn = document.getElementById('printerIconBtn');
if (printerIconBtn) printerIconBtn.addEventListener('click', openPrinterModal);

// Close printer modal
const closePrinterModal = document.getElementById('closePrinterModal');
if (closePrinterModal) closePrinterModal.addEventListener('click', () => {
  document.getElementById('printerModal').style.display = 'none';
});

const closePrinterModalBtn = document.getElementById('closePrinterModalBtn');
if (closePrinterModalBtn) closePrinterModalBtn.addEventListener('click', () => {
  document.getElementById('printerModal').style.display = 'none';
});

  // Change PIN (3-step flow with numeric keypad)
  let changePinStep = 1;
  let changePinBusy = false;

  const getActiveChangePinInput = () => {
    if (changePinStep === 1) return document.getElementById('currentPinInput');
    if (changePinStep === 2) return document.getElementById('newPinInput');
    return document.getElementById('confirmPinInput');
  };

  const setChangePinError = (msg) => {
    const errEl = document.getElementById('changePinError');
    if (!errEl) return;
    if (msg) {
      errEl.textContent = msg;
      errEl.style.display = 'block';
    } else {
      errEl.textContent = '';
      errEl.style.display = 'none';
    }
  };

  const setChangePinStep = (step) => {
    changePinStep = step;
    document.getElementById('changePinStep1').style.display = step === 1 ? 'block' : 'none';
    document.getElementById('changePinStep2').style.display = step === 2 ? 'block' : 'none';
    document.getElementById('changePinStep3').style.display = step === 3 ? 'block' : 'none';
    const labelEl = document.getElementById('changePinStepLabel');
    if (labelEl) {
      labelEl.textContent = step === 1
        ? 'Step 1 of 3 · Enter Current PIN'
        : step === 2
          ? 'Step 2 of 3 · Enter New 4-Digit PIN'
          : 'Step 3 of 3 · Confirm New PIN';
    }
    const backBtn = document.getElementById('changePinBackBtn');
    if (backBtn) backBtn.style.display = step > 1 ? 'inline-block' : 'none';
    setChangePinError('');
  };

  const closeChangePinModal = () => {
    document.getElementById('changePinModal').style.display = 'none';
    changePinBusy = false;
  };

  const submitChangePinStep = async () => {
    if (changePinBusy || !currentEmployee) return;
    const currentInput = document.getElementById('currentPinInput');
    const newInput = document.getElementById('newPinInput');
    const confirmInput = document.getElementById('confirmPinInput');

    if (changePinStep === 1) {
      const val = (currentInput.value || '').trim();
      if (!/^\d{4}$/.test(val)) {
        setChangePinError('Enter your 4-digit current PIN.');
        return;
      }
      if (val !== String(currentEmployee.pin)) {
        setChangePinError('Incorrect current PIN.');
        currentInput.value = '';
        return;
      }
      newInput.value = '';
      setChangePinStep(2);
      return;
    }

    if (changePinStep === 2) {
      const val = (newInput.value || '').trim();
      if (!/^\d{4}$/.test(val)) {
        setChangePinError('New PIN must be 4 digits.');
        return;
      }
      if (val === String(currentEmployee.pin)) {
        setChangePinError('New PIN must be different from current PIN.');
        newInput.value = '';
        return;
      }
      changePinBusy = true;
      setChangePinError('');
      try {
        await loadAndCacheEmployees(true);
        const dup = (cachedEmployees || []).find(
          e => String(e.pin) === val && String(e.id) !== String(currentEmployee.id)
        );
        if (dup) {
          setChangePinError('That PIN is already used. Choose another 4-digit PIN.');
          newInput.value = '';
          return;
        }
        confirmInput.value = '';
        setChangePinStep(3);
      } catch (err) {
        setChangePinError('Could not verify PIN availability. Try again.');
      } finally {
        changePinBusy = false;
      }
      return;
    }

    // Step 3: confirm & save
    const newPin = (newInput.value || '').trim();
    const confirmPin = (confirmInput.value || '').trim();
    if (!/^\d{4}$/.test(confirmPin)) {
      setChangePinError('Confirm your 4-digit new PIN.');
      return;
    }
    if (confirmPin !== newPin) {
      setChangePinError('PINs do not match. Please try again.');
      confirmInput.value = '';
      return;
    }
    changePinBusy = true;
    showLoading('Updating PIN...');
    try {
      const { error } = await supabase
        .from('employees')
        .update({ pin: newPin })
        .eq('id', currentEmployee.id);
      if (error) throw error;
      currentEmployee.pin = newPin;
      await loadAndCacheEmployees(true);
      closeChangePinModal();
      await showAlertModal('✅ PIN Changed', 'Your login PIN has been updated successfully.');
    } catch (err) {
      setChangePinError('Failed to update PIN: ' + (err.message || 'Unknown error'));
    } finally {
      changePinBusy = false;
      hideLoading();
    }
  };

  document.getElementById('sideChangePinBtn').addEventListener('click', wrapMenuAction(() => {
    document.getElementById('currentPinInput').value = '';
    document.getElementById('newPinInput').value = '';
    document.getElementById('confirmPinInput').value = '';
    setChangePinStep(1);
    document.getElementById('changePinModal').style.display = 'flex';
  }));
  document.getElementById('closeChangePinModal').addEventListener('click', closeChangePinModal);
  document.getElementById('changePinCancelBtn').addEventListener('click', closeChangePinModal);
  document.getElementById('changePinBackBtn')?.addEventListener('click', () => {
    if (changePinStep > 1) setChangePinStep(changePinStep - 1);
  });
  document.querySelectorAll('#changePinKeypad .cp-keypad-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (changePinBusy) return;
      const input = getActiveChangePinInput();
      if (!input) return;
      const digit = btn.dataset.digit;
      const action = btn.dataset.action;
      if (digit !== undefined) {
        if (input.value.length < 4) {
          input.value += digit;
          setChangePinError('');
        }
      } else if (action === 'clear') {
        input.value = input.value.slice(0, -1);
        setChangePinError('');
      } else if (action === 'enter') {
        submitChangePinStep();
      }
    });
  });
  document.addEventListener('keydown', (e) => {
    const modal = document.getElementById('changePinModal');
    if (!modal || modal.style.display !== 'flex' || changePinBusy) return;
    const input = getActiveChangePinInput();
    if (!input) return;
    if (/^\d$/.test(e.key)) {
      if (input.value.length < 4) {
        input.value += e.key;
        setChangePinError('');
      }
      e.preventDefault();
    } else if (e.key === 'Backspace') {
      input.value = input.value.slice(0, -1);
      setChangePinError('');
      e.preventDefault();
    } else if (e.key === 'Enter') {
      submitChangePinStep();
      e.preventDefault();
    } else if (e.key === 'Escape') {
      closeChangePinModal();
    }
  });

  // Store card modal
  document.getElementById('closeStoreCardModal').addEventListener('click', closeStoreCardModal);
  document.getElementById('prevCardBtn').addEventListener('click', prevCard);
  document.getElementById('nextCardBtn').addEventListener('click', nextCard);
  document.getElementById('storeCardModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('storeCardModal')) closeStoreCardModal();
  });
  attachSwipeListeners();

  // Logout — clear session and refresh page cleanly
  document.getElementById('logoutHeaderBtn').addEventListener('click', () => {
    if (typeof stopReceiptPolling === 'function') stopReceiptPolling();
    disableBarcodeScanner();
    if (syncInterval) clearInterval(syncInterval);
    if (window.autoSyncInterval) clearInterval(window.autoSyncInterval);

    clearPosAuthSession();
    currentEmployee = null;
    cachedReceipts = null;
    cart = [];
    products = [];
    hasLoadedProductsOnce = false;
    productsLoadError = false;
    adminStoreBrowseMode = false;
    selectedCustomer = null;
    initialDataPromise = null;
    preloadedDataMap = {};
    cachedEmployees = [];
    employeesLastFetched = 0;

    window.location.reload();
  });

  // Back to All Stores (Admin store-category view)
  document.getElementById('backToCategoriesBtn').addEventListener('click', async () => {
    if (currentEmployee && (inventoryMode ? currentEmployee.isAdmin : canViewAllStoreItems())) {
      await selectStoreAsAdminCategory('all');
    } else {
      if (categorySelect) categorySelect.value = 'all';
      renderProductGrid();
    }
  });

  // Cart panel collapse
  const cartPanel = document.querySelector('.cart-panel');
  const cartHandle = document.getElementById('cartHandle');
  if (cartHandle && cartPanel) {
    const iconSpan = cartHandle.querySelector('.cart-handle-icon');
    function updateHandleIcon() {
      if (cartPanel.classList.contains('collapsed')) {
        iconSpan.textContent = '🛒';
      } else {
        iconSpan.textContent = '▶';
      }
    }
    cartHandle.addEventListener('click', () => {
      cartPanel.classList.toggle('collapsed');
      updateHandleIcon();
      localStorage.setItem('cartCollapsed', cartPanel.classList.contains('collapsed'));
    });
    if (localStorage.getItem('cartCollapsed') === 'true') {
      cartPanel.classList.add('collapsed');
    }
    updateHandleIcon();
  }

  // PIN keypad
  const pinInputEl = document.getElementById('pinInput');
  if (pinInputEl) {
    updateLoginPinDots(pinInputEl.value.length);
    document.querySelectorAll('#loginModal .keypad-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const digit = btn.dataset.digit;
        const action = btn.dataset.action;
        if (digit && pinInputEl.value.length < 4) {
          pinInputEl.value += digit;
          document.getElementById('loginError').innerText = '';
          updateLoginPinDots(pinInputEl.value.length);
          if (pinInputEl.value.length === 4) {
            setTimeout(() => verifyEmployeeByPin(pinInputEl.value), 90);
          }
        } else if (action === 'clear') {
          pinInputEl.value = pinInputEl.value.slice(0, -1);
          document.getElementById('loginError').innerText = '';
          updateLoginPinDots(pinInputEl.value.length);
        } else if (action === 'enter') {
          if (pinInputEl.value.length === 4) {
            verifyEmployeeByPin(pinInputEl.value);
          } else {
            document.getElementById('loginError').innerText = 'Please enter 4-digit PIN';
          }
        }
      });
    });
    pinInputEl.addEventListener('input', () => {
      updateLoginPinDots(pinInputEl.value.length);
      if (pinInputEl.value.length === 4) {
        verifyEmployeeByPin(pinInputEl.value);
      }
    });
  }

  // Side menu
  const logo = document.getElementById('logoImage');
  const sideMenuOverlay = document.getElementById('sideMenuOverlay');
  const sideMenuDiv = document.getElementById('sideMenu');
  const closeSideMenuBtn = document.getElementById('closeSideMenuBtn');

 

  if (logo) logo.addEventListener('click', openSideMenu);
  if (closeSideMenuBtn) closeSideMenuBtn.addEventListener('click', closeSideMenu);
  if (sideMenuOverlay) sideMenuOverlay.addEventListener('click', (e) => { if (e.target === sideMenuOverlay) closeSideMenu(); });

  

 

  // Barcode scanner
  document.addEventListener('keydown', (e) => {
    const loginModal = document.getElementById('loginModal');
    if (loginModal && loginModal.style.display === 'flex') {
      if (e.key === 'Enter') {
        e.preventDefault();
        processLoginBarcode();
        return;
      }
      if (e.key.length === 1 && /[a-zA-Z0-9-]/.test(e.key)) {
        if (loginBarcodeTimer) clearTimeout(loginBarcodeTimer);
        loginBarcodeBuffer += e.key;
        loginBarcodeTimer = setTimeout(() => resetLoginBarcodeBuffer(), 100);
      }
      return;
    }

    const claimModal = document.getElementById('claimPrizeModal');
    const claimStep1 = document.getElementById('claimStep1');
    if (claimModal && claimModal.style.display === 'flex' && claimStep1 && claimStep1.style.display !== 'none') {
      if (e.key === 'Enter') {
        e.preventDefault();
        processClaimBarcode();
        return;
      }
      if (e.key.length === 1 && /[a-zA-Z0-9-]/.test(e.key)) {
        if (claimBarcodeTimer) clearTimeout(claimBarcodeTimer);
        claimBarcodeBuffer += e.key;
        claimBarcodeTimer = setTimeout(() => resetClaimBarcodeBuffer(), 100);
      }
      return;
    }

    if (!scannerActive) return;
    const activeTag = document.activeElement.tagName;
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
    
    if (e.key === 'Enter') {
      e.preventDefault();
      processBarcode();
      return;
    }
    
    if (e.key.length === 1 && /[a-zA-Z0-9-]/.test(e.key)) {
      if (barcodeTimer) clearTimeout(barcodeTimer);
      barcodeBuffer += e.key;
      barcodeTimer = setTimeout(() => {
        resetBarcodeBuffer();
      }, 100);
    }
  });

  // Close modals on overlay click
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        overlay.style.display = 'none';
      }
    });
  });
});

// ==================== CATEGORY IMAGES ====================

const categoryImages = {
  "CAR AROMATIC": "https://i.imgur.com/qb8JmQS.jpeg",
  "15ML PERFUME EDP": "https://i.imgur.com/RQyxdci.jpeg",
  "BODY LOTION 300ml": "https://i.imgur.com/Sy30wGF.png",
  "PILLOW MIST 100ml": "https://i.imgur.com/vA0vXry.jpeg",
  "100ML PERFUME EDP": "https://i.imgur.com/SdoyqXs.jpeg",
  "50ML PERFUME EDP": "https://i.imgur.com/glARdD5.jpeg",
  "CANDLE BOUGIE 200g": "https://i.imgur.com/WoJSvEX.jpeg",
  "SMART CAR REILL 150ml": "https://i.imgur.com/Ky0iYlq.jpeg",
  "ESSENTIAL OILS 30ml": "https://i.imgur.com/sPIo4oJ.jpeg",
  "REED DIFFUSER 200ml": "https://i.imgur.com/YnNgpto.jpeg",
  "HAND & BODY WASH 500ml": "https://i.imgur.com/Ay8y7wL.jpeg",
  "HAND SANITIZER GEL 500ML": "https://i.imgur.com/geU2ZqO.jpeg",
  "HUMDIFIER MACHINE": "https://i.imgur.com/MmVhFbE.jpeg",
  "ROOM SPRAY 100ml": "https://i.imgur.com/7dVMBOZ.jpeg",
  "Shipping Fees": "https://i.imgur.com/6QOc0Gz.jpeg",
  "SHIPPING FEES": "https://i.imgur.com/6QOc0Gz.jpeg",
  "shipping fees": "https://i.imgur.com/6QOc0Gz.jpeg",
  "default": "https://i.imgur.com/n3KS0n1.jpeg"
};

// ==================== PROMO VOUCHER ====================

const PROMO_MAP = {
  "A1":  { text: "RM 36 CAR AROMATIC",           value: 36,  kind: "discount_price" },
  "A2":  { text: "RM 67 PERFUME 15ML",           value: 67,  kind: "discount_price" },
  "A3":  { text: "BUY 1 FREE 2 PERFUME",         value: 360, kind: "bogo" },
  "A4":  { text: "BUY 1 FREE 1 SIG PERFUME",     value: 180, kind: "bogo" },
  "A5":  { text: "BUY 1 FREE 1 EXCLUSIFS PERFUME", value: 280, kind: "bogo" },
  "A6":  { text: "LOTION BUY 1 FREE 1",          value: 109, kind: "bogo" },
  "A7":  { text: "ROOM SPRAY BUY 1 FREE 1",      value: 89,  kind: "bogo" },
  "A8":  { text: "PILLOW MIST BUY 1 FREE 1",     value: 75,  kind: "bogo" },
  "A9":  { text: "CAR AROMATIC BUY 1 FREE 1",    value: 38,  kind: "bogo" },
  "A10": { text: "15 ML PERFUME BUY 1 FREE 1",   value: 75,  kind: "bogo" },
  "A11": { text: "CANDLE BUY 1 FREE 1",          value: 109, kind: "bogo" },
  "A12": { text: "BODY WASH BUY 2 FREE 2",       value: 134, kind: "bogo" }
};

let promoModalActive = false;

function openPromoVoucherModal() {
  if (!hasPermission('promo_voucher')) {
    showAlertModal('Access Denied', 'Promo Voucher access is restricted for your account.');
    return;
  }
  promoModalActive = true;
  document.getElementById('promoVoucherModal').style.display = 'flex';
  document.getElementById('promoCodeInput').value = '';
  document.getElementById('promoVoucherError').style.display = 'none';
  document.getElementById('promoCodeInput').focus();
}

function closePromoVoucherModalFunc() {
  promoModalActive = false;
  document.getElementById('promoVoucherModal').style.display = 'none';
}

document.getElementById('promoVoucherBtn').addEventListener('click', openPromoVoucherModal);
document.getElementById('closePromoVoucherModal').addEventListener('click', closePromoVoucherModalFunc);
document.getElementById('cancelPromoVoucherBtn').addEventListener('click', closePromoVoucherModalFunc);
document.getElementById('promoVoucherModal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('promoVoucherModal')) closePromoVoucherModalFunc();
});

async function processPromoBarcode(code) {
  const upperCode = code.trim().toUpperCase();
  const promo = PROMO_MAP[upperCode];
  if (!promo) {
    document.getElementById('promoVoucherError').innerText = `❌ Invalid promo code: ${code}. Use A1 .. A12.`;
    document.getElementById('promoVoucherError').style.display = 'block';
    return;
  }
  const discountValue = promo.value;

  const voucherId = 'PRO' + 
                    Date.now().toString(36).slice(-5).toUpperCase() + 
                    Math.random().toString(36).substring(2,5).toUpperCase();

  const issueDate = new Date();
  const expiryDate = new Date(2026, 5, 7);

  const validFromStr = issueDate.toLocaleDateString();
  const validTillStr = expiryDate.toLocaleDateString();

  if (!window.printerAPI || !window.printerAPI.isConnected) {
    showLoading('Printer not connected. Opening Bluetooth...');
    try {
      await connectPrinter();
      hideLoading();
    } catch (err) {
      hideLoading();
      document.getElementById('promoVoucherError').innerText = 'Printer not connected. Please connect first.';
      document.getElementById('promoVoucherError').style.display = 'block';
      return;
    }
  }

  const printed = await printPromoVoucher(promo.text, voucherId, validFromStr, validTillStr);
  if (printed) {
    await savePromoVoucherToSheet(voucherId, promo.text, discountValue, currentEmployee?.name, issueDate, expiryDate);
    showAlertModal('Voucher Printed', `Promo voucher "${promo.text}" printed successfully.\nValid until ${validTillStr}.`);
    closePromoVoucherModalFunc();
  } else {
    document.getElementById('promoVoucherError').innerText = 'Print failed. Check printer connection.';
    document.getElementById('promoVoucherError').style.display = 'block';
  }
}
async function printSettlementReportWithAnimation(store, date, totals) {
  return new Promise(async (resolve) => {
    if (!isPrinterConnected || !printerCharacteristic) {
      await showAlertModal('Printer not connected', 'Settlement recorded but could not print report. Please connect printer.');
      resolve(false);
      return;
    }
    
    // Show print animation container
    const printContainer = document.createElement('div');
    printContainer.className = 'receipt-print-container';
    printContainer.id = 'settlementPrintContainer';
    printContainer.innerHTML = `
      <div class="printer-icon" id="settlementPrintIcon">🖨️</div>
      <div class="printing-status" id="settlementPrintStatus">🖨️ Printing Settlement Report...</div>
      <div class="printing-subtitle" id="settlementPrintSubtitle">Please wait, paper is feeding out</div>
      <div class="paper-animation">
        <div class="paper-strip" id="settlementPrintPaper">
          <span class="line center bold">═══ SETTLEMENT REPORT ═══</span>
          <span class="line center" id="settlementStoreLine">${store}</span>
          <span class="line center" id="settlementDateLine">${date}</span>
          <span class="line">Cash: RM ${(totals.cashSystem || 0).toFixed(2)}</span>
          <span class="line">Card: RM ${(totals.cardSystem || 0).toFixed(2)}</span>
          <span class="line">QR Pay: RM ${(totals.qrSystem || 0).toFixed(2)}</span>
          <span class="line total">TOTAL: RM ${((totals.cashActual || 0) + (totals.cardActual || 0) + (totals.qrActual || 0) + (totals.alipayActual || 0)).toFixed(2)}</span>
          <span class="line center">Thank you!</span>
        </div>
        <div class="paper-slot"></div>
      </div>
      <div class="progress-wrapper">
        <div class="progress-bar">
          <div class="progress-fill" id="settlementPrintProgress"></div>
        </div>
        <div class="progress-label">
          <span id="settlementPrintProgressText">0%</span>
          <span id="settlementPrintProgressStatus">⏳ Printing...</span>
        </div>
      </div>
      <button class="cancel-print-btn" id="settlementPrintCancel">✕ Cancel</button>
    `;
    document.body.appendChild(printContainer);
    printContainer.style.display = 'flex';
    
    let cancelled = false;
    let progress = 0;
    
    document.getElementById('settlementPrintCancel')?.addEventListener('click', () => {
      cancelled = true;
      printContainer.style.display = 'none';
      printContainer.remove();
      resolve(false);
    });
    
    const paperStrip = document.getElementById('settlementPrintPaper');
    if (paperStrip) {
      paperStrip.classList.add('animating');
    }
    
    try {
      const progressInterval = setInterval(() => {
        if (cancelled) {
          clearInterval(progressInterval);
          return;
        }
        progress += Math.random() * 12 + 3;
        if (progress > 100) progress = 100;
        document.getElementById('settlementPrintProgress').style.width = progress + '%';
        document.getElementById('settlementPrintProgressText').textContent = Math.round(progress) + '%';
        
        const statusEl = document.getElementById('settlementPrintProgressStatus');
        if (statusEl) {
          if (progress < 30) statusEl.textContent = '⏳ Feeding paper...';
          else if (progress < 60) statusEl.textContent = '📝 Printing content...';
          else if (progress < 85) statusEl.textContent = '📄 Almost done...';
          else statusEl.textContent = '✂️ Cutting...';
        }
        
        if (progress >= 100) {
          clearInterval(progressInterval);
        }
      }, 150);
      
      const result = await printSettlementReport(store, date, totals);
      
      clearInterval(progressInterval);
      
      if (!cancelled) {
        document.getElementById('settlementPrintProgress').style.width = '100%';
        document.getElementById('settlementPrintProgressText').textContent = '100%';
        document.getElementById('settlementPrintProgressStatus').textContent = '✅ Done!';
        
        const statusEl = document.getElementById('settlementPrintStatus');
        if (statusEl) {
          statusEl.textContent = '✅ Settlement Printed!';
          statusEl.style.color = '#059669';
        }
        document.getElementById('settlementPrintSubtitle').textContent = 'Paper has been fully fed out';
        
        if (paperStrip) {
          paperStrip.style.height = '75px';
          paperStrip.style.opacity = '1';
        }
        
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        printContainer.style.display = 'none';
        printContainer.remove();
        resolve(true);
      }
    } catch (err) {
      console.error('Print error:', err);
      const statusEl = document.getElementById('settlementPrintStatus');
      if (statusEl) {
        statusEl.textContent = '❌ Print Failed';
        statusEl.style.color = '#ef4444';
      }
      document.getElementById('settlementPrintSubtitle').textContent = 'Please check printer connection';
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      printContainer.style.display = 'none';
      printContainer.remove();
      resolve(false);
    }
  });
}
async function printPromoVoucher(description, voucherId, validFrom, validTill) {
  if (!isPrinterConnected || !printerCharacteristic) return false;

  const encoder = new TextEncoder();
  const maxChars = document.getElementById('paperSizeSelectModal').value === '58' ? 32 : 48;
  const separator = '='.repeat(maxChars);
  const dash = '-'.repeat(maxChars);

  const lines = [
    '',
    'PROMOTIONAL VOUCHER',
    separator,
    `OFFER: ${description}`,
    `CODE: ${voucherId}`,
    dash,
    `VALID FROM: ${validFrom}`,
    `VALID TILL: ${validTill}`,
    separator,
    'TERMS & CONDITIONS',
    '- Present this QR code at checkout',
    '- Not combinable with other promotions',
    '- One time use only',
    separator,
    ''
  ];

  const text = lines.join('\n');

  const commands = [];
  commands.push(0x1B, 0x40);
  commands.push(0x1B, 0x61, 0x01);

  for (let ch of text) commands.push(ch.charCodeAt(0));

  const qrData = voucherId;
  const qrDataLen = qrData.length;

  commands.push(0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00);
  commands.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x43, 0x08);
  commands.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x45, 0x30);
  commands.push(0x1D, 0x28, 0x6B, 0x00, 0x00, 0x31, 0x50, 0x30);
  const qrDataCommand = [0x1D, 0x28, 0x6B, (qrDataLen + 3) & 0xFF, ((qrDataLen + 3) >> 8) & 0xFF, 0x31, 0x50, 0x30];
  for (let i = 0; i < qrDataLen; i++) qrDataCommand.push(qrData.charCodeAt(i));
  commands.push(...qrDataCommand);
  commands.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x51, 0x30);

  commands.push(0x0A, 0x0A);
  commands.push(0x1B, 0x64, 0x03);
  commands.push(0x1D, 0x56, 0x41, 0x00);

  return await sendChunkedData(new Uint8Array(commands), 500);
}

async function savePromoVoucherToSheet(voucherId, promoText, discountValue, employeeName, issueDate, expiryDate) {
  try {
    const { error } = await supabase
      .from('promo_vouchers')
      .insert([{
        voucher_id: voucherId,
        promo_text: promoText,
        discount_value: discountValue,
        employee_name: employeeName || currentEmployee?.name || '',
        issue_date: issueDate.toISOString(),
        expiry_date: expiryDate.toISOString(),
        store: currentStore
      }]);
    
    if (error) console.warn('Failed to save promo voucher:', error);
  } catch (err) {
    console.warn('Failed to save promo voucher:', err);
  }
}

// ==================== BARCODE LOGIN ====================

let loginBarcodeBuffer = '';
let loginBarcodeTimer = null;

function resetLoginBarcodeBuffer() {
  loginBarcodeBuffer = '';
  if (loginBarcodeTimer) {
    clearTimeout(loginBarcodeTimer);
    loginBarcodeTimer = null;
  }
}

function processLoginBarcode() {
  const code = loginBarcodeBuffer.trim();
  if (code === '') return;
  const pinInput = document.getElementById('pinInput');
  if (pinInput) pinInput.value = code.slice(0, 4);
  verifyEmployeeByPin(code.slice(0, 4));
  resetLoginBarcodeBuffer();
}

// ==================== CHANGE PIN ====================
// (Change PIN keypad & 3-step update handler attached during DOM setup above)

// ==================== SHIPPING FEES CATEGORY IMAGE ====================

// Category image mapping already includes shipping fees variations

// ==================== CUSTOMER POINTS ====================

// Customer points functions are already included above

// ==================== STOCK HISTORY SAVE TO SHEET ====================
// ============================================================
// DYNAMIC STORE MANAGEMENT
// ============================================================



async function fetchStores(forceRefresh = false) {
  try {
    const cached = localStorage.getItem('cachedStores');
    if (cached && !forceRefresh) {
      const { timestamp, data } = JSON.parse(cached);
      if (Date.now() - timestamp < 60000) { // 1 minute cache
        stores = sortStoresWithMasterFirst(data);
        updateStoreMaps();
        return stores;
      }
    }
    
    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('is_active', true)
      .order('name');
    
    if (error) throw error;
    
    // ✅ Ensure stores is an array with elected Master Store first
    stores = sortStoresWithMasterFirst(data || []);
    
    // ✅ Generate prefixes for stores that don't have them
    let needsUpdate = false;
    for (const store of stores) {
      if (!store.prefix) {
        const base = store.store_id.substring(0, 3).toUpperCase();
        const hash = store.store_id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const num = String(hash % 90 + 10).padStart(2, '0');
        store.prefix = `${base}${num}`;
        needsUpdate = true;
      }
    }
    
    // If we generated prefixes, update them in the database
    if (needsUpdate) {
      for (const store of stores) {
        if (store.prefix) {
          await supabase
            .from('stores')
            .update({ prefix: store.prefix })
            .eq('store_id', store.store_id);
        }
      }
    }
    
    localStorage.setItem('cachedStores', JSON.stringify({
      timestamp: Date.now(),
      data: stores
    }));
    
    updateStoreMaps();
    return stores;
  } catch (err) {
    console.error('Error fetching stores:', err);
    return [];
  }
}

function updateStoreMaps() {
  storeIdToName = {};
  storeNameToId = {};
  // ✅ Ensure stores is defined and is an array
  if (stores && Array.isArray(stores)) {
    stores.forEach(s => {
      storeIdToName[s.store_id] = s.name;
      storeNameToId[s.name] = s.store_id;
    });
  }
}

function getStoreCoords(storeId) {
  // ✅ Ensure stores is defined and is an array
  if (!stores || !Array.isArray(stores)) return null;
  const store = stores.find(s => s.store_id === storeId);
  if (store) {
    return { lat: store.latitude, lng: store.longitude };
  }
  return null;
}

function populateStoreDropdowns() {
  const isNonAdmin = !!currentEmployee && !currentEmployee.isAdmin;
  const selects = [
    document.getElementById('storeSelect'),
    document.getElementById('settlementStoreSelect'),
    document.getElementById('adminReportStoreSelect'),
    document.getElementById('receiptsStoreSelect'),
    document.getElementById('collectionStoreSelect')
  ];

  // For each select, preserve 'all' option if it exists (admins only)
  selects.forEach(select => {
    if (!select) return;

    if (isNonAdmin) {
      const assignedStoreId = currentEmployee.store || '';
      const assignedStoreObj = stores.find(s => s.store_id === assignedStoreId);
      select.innerHTML = '';
      const opt = document.createElement('option');
      opt.value = assignedStoreId;
      opt.textContent = assignedStoreObj ? assignedStoreObj.name : (assignedStoreId || 'No Store Assigned');
      select.appendChild(opt);
      select.value = assignedStoreId;
      select.disabled = true;
      return;
    }

    // Save current value
    const currentValue = select.value;

    // Clear existing options except 'all'
    const hasAllOption = Array.from(select.options).some(opt => opt.value === 'all');
    select.innerHTML = '';

    if (hasAllOption) {
      const allOpt = document.createElement('option');
      allOpt.value = 'all';
      allOpt.textContent = 'All Stores';
      select.appendChild(allOpt);
    }

    // ✅ Add dynamic stores (elected Master Store first, then slot order)
    sortStoresWithMasterFirst(stores).forEach(store => {
      const option = document.createElement('option');
      option.value = store.store_id;
      option.textContent = store.name;
      select.appendChild(option);
    });

    select.disabled = false;

    // Restore selection if possible
    if (currentValue && Array.from(select.options).some(opt => opt.value === currentValue)) {
      select.value = currentValue;
    }
  });
  if (typeof updateCategoryDropdown === 'function') updateCategoryDropdown();
}
// ============================================================
// RENDER STORE LIST (for management modal)
// ============================================================

function normalizeManagementFeePct(value, fallback = 25) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 100) return fallback;
  return Math.round(num * 100) / 100;
}

function formatManagementFeePct(value) {
  const num = normalizeManagementFeePct(value, 25);
  return String(num);
}

function parseManagementFeeInput(raw) {
  const trimmed = String(raw ?? '').trim();
  if (trimmed === '') return { valid: true, value: 25 };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return { valid: false, value: 25 };
  }
  return { valid: true, value: Math.round(num * 100) / 100 };
}

const DEFAULT_GEOFENCE_RADIUS_METERS = 100;

function normalizeGeofenceRadius(raw, fallback = DEFAULT_GEOFENCE_RADIUS_METERS) {
  const num = parseInt(raw, 10);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(10, Math.min(50000, num));
}

function parseGeofenceRadiusInput(raw) {
  const trimmed = String(raw ?? '').trim();
  if (trimmed === '') return { valid: true, value: DEFAULT_GEOFENCE_RADIUS_METERS };
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 10 || num > 50000) {
    return { valid: false, value: DEFAULT_GEOFENCE_RADIUS_METERS };
  }
  return { valid: true, value: Math.round(num) };
}

function isMissingManagementFeeColumnError(err) {
  const msg = String(err?.message || err?.details || err?.hint || '').toLowerCase();
  return msg.includes('management_fee') && (msg.includes('column') || msg.includes('schema cache'));
}

function isMissingGeofenceRadiusColumnError(err) {
  const msg = String(err?.message || err?.details || err?.hint || '').toLowerCase();
  return msg.includes('geofence_radius') && (msg.includes('column') || msg.includes('schema cache'));
}

function renderStoreList() {
  const container = document.getElementById('storeListContainer');
  if (!container) return;
  
  if (!stores || stores.length === 0) {
    container.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8;">No stores found. Add your first store!</div>';
    return;
  }
  
  let html = '';
  // Sort with elected Master Store first, then by slot number
  const sortedStores = sortStoresWithMasterFirst(stores);
  
  const electedMasterId = String(masterStoreConfig?.storeId || '').trim();
  renderMasterStorePanel();

  sortedStores.forEach(store => {
    const isCurrent = currentStore === store.store_id;
    const isMaster = Boolean(electedMasterId && electedMasterId === store.store_id);
    const productCount = products.filter(p => isProductAvailableAtStore(p, store.store_id)).length;
    
    const slotDisplay = store.slot_number ? `#${String(store.slot_number).padStart(2, '0')}` : 'No slot';
    const feePct = formatManagementFeePct(store.management_fee);
    const hasGps = Number.isFinite(parseFloat(store.latitude)) && Number.isFinite(parseFloat(store.longitude));
    const radiusM = normalizeGeofenceRadius(store.geofence_radius);
    
    html += `
      <div style="background: white; border-radius: 12px; padding: 16px; margin-bottom: 12px; border: 1px solid ${isMaster ? '#a855f7' : (isCurrent ? '#3b82f6' : '#e2e8f0')}; ${isMaster ? 'border-left: 4px solid #7c3aed;' : (isCurrent ? 'border-left: 4px solid #3b82f6;' : '')}">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 8px;">
          <div style="flex: 1;">
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              <strong style="font-size: 1.1rem;">${escapeHtml(store.name)}</strong>
              ${isMaster ? '<span style="background: #7c3aed; color: white; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 700;">👑 MASTER STORE</span>' : ''}
              <span style="background: #f1f5f9; color: #475569; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem;">Slot ${slotDisplay}</span>
              <span style="background: #fef3c7; color: #92400e; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 600;">Fee ${feePct}%</span>
              <span style="background: ${hasGps ? '#dcfce7' : '#f1f5f9'}; color: ${hasGps ? '#166534' : '#64748b'}; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 600;">${hasGps ? `📍 Radius ${radiusM} m` : 'No GPS set'}</span>
              ${isCurrent ? '<span style="background: #3b82f6; color: white; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem;">CURRENT</span>' : ''}
            </div>
            <div style="font-size: 0.85rem; color: #64748b; margin-top: 4px;">${escapeHtml(store.address || 'No address')}</div>
            <div style="font-size: 0.75rem; color: #94a3b8; margin-top: 4px;">
              📍 ${store.latitude || 'N/A'}, ${store.longitude || 'N/A'}
              <span style="margin-left: 12px;">📦 ${productCount} products</span>
            </div>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button class="toggle-master-store-btn" data-store="${store.store_id}" style="background: ${isMaster ? '#ede9fe' : '#f5f3ff'}; color: #6d28d9; border: 1px solid #d8b4fe; border-radius: 20px; padding: 6px 12px; font-size: 0.8rem; font-weight: 600; cursor: pointer;">${isMaster ? '👑 Unset Master' : '👑 Set Master'}</button>
            ${!isCurrent ? `<button class="set-store-btn" data-store="${store.store_id}" style="background: #3b82f6; color: white; border: none; border-radius: 20px; padding: 6px 14px; font-size: 0.8rem; cursor: pointer;">Switch</button>` : ''}
            <button class="edit-store-btn" data-store="${store.store_id}" style="background: #f1f5f9; border: none; border-radius: 20px; padding: 6px 14px; font-size: 0.8rem; cursor: pointer;">✏️ Edit</button>
            <button class="delete-store-btn" data-store="${store.store_id}" style="background: #fee2e2; color: #dc2626; border: none; border-radius: 20px; padding: 6px 14px; font-size: 0.8rem; cursor: pointer;">🗑️ Delete</button>
          </div>
        </div>
      </div>
    `;
  });
  
  container.innerHTML = html;
  
  // Event listeners
  document.querySelectorAll('.toggle-master-store-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const storeId = btn.dataset.store;
      const isAlreadyMaster = String(masterStoreConfig?.storeId || '').trim() === String(storeId || '').trim();
      const targetId = isAlreadyMaster ? '' : storeId;
      btn.disabled = true;
      const res = await saveMasterStoreConfig(targetId);
      const sObj = (stores || []).find(s => s.store_id === storeId);
      const sLabel = sObj ? sObj.name : storeId;
      if (res.ok) {
        setMasterStoreSaveFeedback(
          targetId
            ? `Master Store set to "${sLabel}". Assigned staff now see all store products & report IRS sales.`
            : 'Master Store cleared. Stores now follow standard per-store permissions.',
          false
        );
      } else {
        setMasterStoreSaveFeedback(
          `Saved on this device only${res.error ? ` (${res.error})` : ''}.`,
          true
        );
      }
      renderStoreList();
    });
  });

  document.querySelectorAll('.set-store-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const storeId = btn.dataset.store;
      await switchStore(storeId);
      renderStoreList();
      closeStoreManagementModal();
    });
  });
  
  document.querySelectorAll('.edit-store-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const storeId = btn.dataset.store;
      editStore(storeId);
    });
  });
  
  document.querySelectorAll('.delete-store-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const storeId = btn.dataset.store;
      deleteStore(storeId);
    });
  });
}
// ============================================================
// RENDER STORE SUMMARY CARDS (For Admin Report Modal)
// ============================================================

// ============================================================
// DYNAMIC STORE RENDER FUNCTIONS - ADD AFTER renderStoreList()
// ============================================================
function renderStoreSummaryCards(container) {
  if (!container) {
    console.warn('⚠️ Container for store summary cards not found');
    return;
  }
  
  // ✅ DYNAMIC: Get all active stores (Master Store first)
  const activeStores = sortStoresWithMasterFirst(stores.filter(s => s.is_active !== false));
  
  if (activeStores.length === 0) {
    container.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8;">No active stores available</div>';
    return;
  }
  
  let html = '';
  activeStores.forEach(store => {
    const emoji = getStoreEmoji(store.store_id);
    html += `
      <div class="store-summary-card" data-store="${store.store_id}">
        <div class="store-name">${emoji} ${escapeHtml(store.name)}</div>
        <div class="store-total">Total Sales: RM 0.00</div>
        <div class="store-cash">💵 Cash: RM 0.00</div>
        <div class="store-card">💳 Card: RM 0.00</div>
        <div class="store-qr">📱 QR Pay: RM 0.00</div>
        <div class="store-alipay">💸 Alipay: RM 0.00</div>
        <div class="store-refund">❌ Refunds: RM 0.00</div>
        <div class="store-refunded-bills">📄 Refunded Bills: 0</div>
        <div class="store-transactions">Transactions: 0</div>
        <div class="store-items-sold">Items Sold: 0</div>
        <div class="store-employee-sales">
          <h4>👥 Employee Sales</h4>
          <div class="employee-list"></div>
        </div>
      </div>
    `;
  });
  
  container.innerHTML = html;
}

function renderStoreCashCards(container) {
  if (!container) {
    console.warn('⚠️ Container for store cash cards not found');
    return;
  }

  const activeStores = sortStoresWithMasterFirst((stores || []).filter(s => s.is_active !== false));
  if (activeStores.length === 0) {
    container.innerHTML = '<div style="text-align:center; padding:20px; color:#94a3b8;">No stores available</div>';
    return;
  }

  let html = '';
  activeStores.forEach(store => {
    const emoji = getStoreEmoji(store.store_id);
    html += `
      <div class="store-cash-card" data-store="${escapeHtml(store.store_id)}">
        <div class="store-name">${emoji} ${escapeHtml(store.name)}</div>
        <div class="store-cash-amount">RM 0.00</div>
      </div>
    `;
  });

  container.innerHTML = html;
}

function renderAllDynamicStoreContent() {
  // Update store summary cards
  const summaryContainer = document.getElementById('storeSummaryCardsContainer');
  if (summaryContainer) {
    renderStoreSummaryCards(summaryContainer);
  } else {
    const storeBreakdown = document.getElementById('storeBreakdownContainer');
    if (storeBreakdown) {
      const container = storeBreakdown.querySelector('div[style*="display: flex; flex-wrap: wrap;"]');
      if (container) renderStoreSummaryCards(container);
    }
  }

  // Update store cash cards
  const cashSummary = document.getElementById('storeCashSummary');
  if (cashSummary) renderStoreCashCards(cashSummary);

  // Update store order for swipeable cards
  updateStoreOrder();

  // Update all dropdowns
  populateStoreDropdowns();
}

// ============================================================
// STORE SLOT MANAGEMENT (no hardcoded limit)
// ============================================================

async function getNextAvailableSlot() {
  const { data, error } = await supabase
    .from('stores')
    .select('slot_number')
    .not('slot_number', 'is', null);

  if (error) {
    console.error('Error getting used slots:', error);
    return 1;
  }

  const usedSlots = new Set(
    (data || [])
      .map(s => parseInt(s.slot_number, 10))
      .filter(n => !isNaN(n) && n > 0)
  );

  let slot = 1;
  while (usedSlots.has(slot)) {
    slot++;
  }
  return slot;
}
// ============================================================
// STORE CRUD OPERATIONS
// ============================================================

async function addStore() {
  if (!currentEmployee || !currentEmployee.isAdmin) {
    await showAlertModal('Access Denied', 'Only administrators can manage stores.');
    return;
  }
  // ✅ Create a nice add store modal
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.display = 'flex';
    overlay.style.zIndex = '99999';
    overlay.style.background = 'rgba(0,0,0,0.7)';
    overlay.style.backdropFilter = 'blur(4px)';
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    
    overlay.innerHTML = `
      <div class="modal-container" style="max-width: 600px; width: 95%; max-height: 92vh; display: flex; flex-direction: column; border-radius: 24px; padding: 0; overflow: hidden; z-index: 99999; position: relative; box-shadow: 0 24px 64px rgba(0,0,0,0.4); background: white;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #059669 0%, #047857 100%); padding: 24px 28px; display: flex; align-items: center; gap: 16px; flex-shrink: 0;">
          <div style="background: rgba(255,255,255,0.2); border-radius: 50%; width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; font-size: 2rem; flex-shrink: 0;">
            ➕
          </div>
          <div style="flex: 1;">
            <div style="color: white; font-size: 1.5rem; font-weight: 700;">Add New Store</div>
            <div style="color: rgba(255,255,255,0.8); font-size: 0.9rem; margin-top: 2px;">Create store location & employee PIN login</div>
          </div>
          <button id="closeAddStoreModal" style="background: rgba(255,255,255,0.15); border: none; color: white; width: 40px; height: 40px; border-radius: 50%; font-size: 1.5rem; cursor: pointer; display: flex; align-items: center; justify-content: center;">✕</button>
        </div>
        
        <!-- Body -->
        <div style="padding: 24px 28px 20px 28px; background: #f8fafc; overflow-y: auto; flex: 1;">
          <!-- Store ID -->
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.9rem; margin-bottom: 6px;">
              Store ID <span style="color: #ef4444;">*</span>
              <span style="color: #94a3b8; font-weight: 400; font-size: 0.8rem;">(unique identifier, e.g., klcc)</span>
            </label>
            <input type="text" id="newStoreId" 
                   style="width: 100%; padding: 12px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; background: white; transition: all 0.2s; text-transform: lowercase;"
                   onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
                   onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                   placeholder="e.g., klcc, pavilion, midvalley">
          </div>
          
          <!-- Store Name -->
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.9rem; margin-bottom: 6px;">
              Store Name <span style="color: #ef4444;">*</span>
            </label>
            <input type="text" id="newStoreName" 
                   style="width: 100%; padding: 12px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; background: white; transition: all 0.2s;"
                   onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
                   onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                   placeholder="e.g., KLCC, Pavilion, Mid Valley">
          </div>
          
          <!-- Address -->
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.9rem; margin-bottom: 6px;">
              Address
            </label>
            <input type="text" id="newStoreAddress" 
                   style="width: 100%; padding: 12px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; background: white; transition: all 0.2s;"
                   onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
                   onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                   placeholder="Full address of the store">
          </div>
          
          <!-- Coordinates Row with Detect Location Button -->
          <div style="margin-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <label style="font-weight: 600; color: #1e293b; font-size: 0.9rem;">
                📌 Coordinates
              </label>
              <button id="detectLocationBtn" type="button" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; border: none; border-radius: 20px; padding: 6px 16px; font-size: 0.85rem; font-weight: 500; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.2s; box-shadow: 0 2px 8px rgba(16,185,129,0.3);">
                <span style="font-size: 1rem;">📍</span> Detect Location
              </button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <div>
                <input type="number" id="newStoreLat" step="any"
                       style="width: 100%; padding: 12px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; background: white; transition: all 0.2s;"
                       onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
                       onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                       placeholder="Latitude">
              </div>
              <div>
                <input type="number" id="newStoreLng" step="any"
                       style="width: 100%; padding: 12px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; background: white; transition: all 0.2s;"
                       onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
                       onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                       placeholder="Longitude">
              </div>
            </div>
            <div id="locationStatus" style="margin-top: 8px; font-size: 0.85rem; color: #94a3b8; display: none; align-items: center; gap: 8px;">
              <span id="locationStatusIcon">🔄</span>
              <span id="locationStatusText">Detecting location...</span>
            </div>
            <div style="margin-top: 12px; padding: 12px 14px; background: #f0fdf4; border: 1.5px solid #bbf7d0; border-radius: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px;">
                <label for="newStoreGeofenceRadius" style="font-weight: 700; color: #166534; font-size: 0.88rem;">
                  🛡️ Checkout Geofence Radius (meters)
                </label>
                <span id="newStoreRadiusPreview" style="background: #dcfce7; color: #166534; padding: 2px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 700;">100 m</span>
              </div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <input type="number" id="newStoreGeofenceRadius" min="10" max="50000" step="10" value="100"
                       style="width: 130px; padding: 9px 12px; border-radius: 10px; border: 2px solid #cbd5e1; font-size: 0.95rem; font-weight: 600; background: white;">
                <input type="range" id="newStoreGeofenceRange" min="10" max="1000" step="10" value="100"
                       style="flex: 1; min-width: 140px; accent-color: #059669;">
              </div>
              <div style="margin-top: 6px; font-size: 0.76rem; color: #475569;">
                Non-Super Admin staff must be within this distance from the store GPS coordinates to checkout.
              </div>
            </div>
          </div>

          <!-- Management Fee -->
          <div style="margin-bottom: 16px; background: white; border-radius: 14px; padding: 16px; border: 2px solid #fde68a;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px;">
              <label for="newStoreMgmtFee" style="font-weight: 700; color: #92400e; font-size: 0.92rem;">
                💼 ASF Management Fee (%)
              </label>
              <span id="newStoreMgmtFeePreview" style="background: #fef3c7; color: #92400e; padding: 2px 10px; border-radius: 12px; font-size: 0.78rem; font-weight: 600;">
                Vendor gets 75%
              </span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="number" id="newStoreMgmtFee" min="0" max="100" step="0.1" value="25"
                     style="width: 140px; padding: 11px 14px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; font-weight: 600; background: #f8fafc; transition: all 0.2s;"
                     onfocus="this.style.borderColor='#d97706'; this.style.boxShadow='0 0 0 4px rgba(217,119,6,0.15)'; this.style.background='white';"
                     onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                     placeholder="25">
              <span style="font-size: 1rem; font-weight: 700; color: #475569;">%</span>
            </div>
            <div style="margin-top: 6px; font-size: 0.78rem; color: #64748b;">
              Applied only to ASF On-Behalf sales (0–100%). Leave blank for default 25%. Own Direct Sales remain 0%.
            </div>
          </div>

          <!-- Employee Login Section -->
          <div style="margin-bottom: 16px; background: white; border-radius: 14px; padding: 16px; border: 2px solid #dbeafe;">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
              <span style="font-size: 1.15rem;">👤</span>
              <div>
                <div style="font-weight: 700; color: #1e3a8a; font-size: 0.95rem;">Store Employee Login</div>
                <div style="font-size: 0.78rem; color: #64748b;">Locked to this new store (non-admin)</div>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 1.4fr 1fr; gap: 12px;">
              <div>
                <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.85rem; margin-bottom: 6px;">
                  Employee Name <span style="color: #ef4444;">*</span>
                </label>
                <input type="text" id="newStoreEmployeeName"
                       style="width: 100%; padding: 11px 14px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 0.95rem; background: #f8fafc; transition: all 0.2s;"
                       onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)'; this.style.background='white';"
                       onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                       placeholder="e.g., Ali (KLCC)">
              </div>
              <div>
                <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.85rem; margin-bottom: 6px;">
                  4-Digit PIN <span style="color: #ef4444;">*</span>
                </label>
                <input type="text" id="newStoreEmployeePin" inputmode="numeric" maxlength="4"
                       style="width: 100%; padding: 11px 14px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 0.95rem; font-family: monospace; letter-spacing: 0.2em; background: #f8fafc; transition: all 0.2s;"
                       onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)'; this.style.background='white';"
                       onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                       placeholder="e.g., 1234">
              </div>
            </div>
            <div style="margin-top: 8px; font-size: 0.78rem; color: #64748b;">
              Must be a unique 4-digit numeric PIN for logging into this store.
            </div>
          </div>
          
          <!-- Slot Preview -->
          <div style="margin-bottom: 8px; background: #f1f5f9; border-radius: 12px; padding: 12px 16px; border: 1px solid #e2e8f0;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span style="font-weight: 500; color: #64748b; font-size: 0.85rem;">📦 Starting Products</span>
              <span style="background: #0f172a; color: white; padding: 2px 12px; border-radius: 12px; font-size: 0.8rem; font-weight: 600;">
                Blank (0 products)
              </span>
            </div>
            <div style="margin-top: 4px; font-size: 0.8rem; color: #64748b;">
              The new store starts empty. Add or assign products to it later.
            </div>
          </div>
        </div>
        
        <!-- Footer -->
        <div style="padding: 16px 28px 24px 28px; background: white; border-top: 1px solid #e2e8f0; display: flex; gap: 12px; justify-content: flex-end; flex-shrink: 0;">
          <button id="cancelAddStoreBtn" class="modal-btn modal-btn-secondary" style="padding: 12px 28px; font-size: 1rem; border-radius: 40px; background: #f1f5f9; color: #475569; border: none; cursor: pointer; font-weight: 500; transition: all 0.2s;">
            Cancel
          </button>
          <button id="saveAddStoreBtn" class="modal-btn" style="background: linear-gradient(135deg, #059669 0%, #047857 100%); color: white; padding: 12px 32px; font-size: 1rem; border-radius: 40px; border: none; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(5,150,105,0.3); transition: all 0.2s;">
            ➕ Add Store
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    
    const closeBtn = overlay.querySelector('#closeAddStoreModal');
    const cancelBtn = overlay.querySelector('#cancelAddStoreBtn');
    const saveBtn = overlay.querySelector('#saveAddStoreBtn');
    const storeIdInput = overlay.querySelector('#newStoreId');
    const nameInput = overlay.querySelector('#newStoreName');
    const addressInput = overlay.querySelector('#newStoreAddress');
    const latInput = overlay.querySelector('#newStoreLat');
    const lngInput = overlay.querySelector('#newStoreLng');
    const radiusInput = overlay.querySelector('#newStoreGeofenceRadius');
    const radiusRange = overlay.querySelector('#newStoreGeofenceRange');
    const radiusPreview = overlay.querySelector('#newStoreRadiusPreview');
    const mgmtFeeInput = overlay.querySelector('#newStoreMgmtFee');
    const mgmtFeePreview = overlay.querySelector('#newStoreMgmtFeePreview');
    const empNameInput = overlay.querySelector('#newStoreEmployeeName');
    const empPinInput = overlay.querySelector('#newStoreEmployeePin');
    const detectBtn = overlay.querySelector('#detectLocationBtn');
    const locationStatus = overlay.querySelector('#locationStatus');
    const locationStatusIcon = overlay.querySelector('#locationStatusIcon');
    const locationStatusText = overlay.querySelector('#locationStatusText');
    
    const cleanup = () => {
      overlay.remove();
      resolve();
    };

    const syncAddRadius = (val) => {
      const parsedR = parseGeofenceRadiusInput(val);
      if (!parsedR.valid) {
        if (radiusPreview) {
          radiusPreview.textContent = '10–50000 m';
          radiusPreview.style.background = '#fee2e2';
          radiusPreview.style.color = '#b91c1c';
        }
      } else {
        if (radiusPreview) {
          radiusPreview.textContent = `${parsedR.value} m`;
          radiusPreview.style.background = '#dcfce7';
          radiusPreview.style.color = '#166534';
        }
        if (radiusRange && parsedR.value <= 1000) radiusRange.value = String(parsedR.value);
      }
    };
    radiusInput?.addEventListener('input', () => syncAddRadius(radiusInput.value));
    radiusRange?.addEventListener('input', () => {
      if (radiusInput) radiusInput.value = radiusRange.value;
      syncAddRadius(radiusRange.value);
    });

    const updateMgmtFeePreview = () => {
      const parsed = parseManagementFeeInput(mgmtFeeInput.value);
      if (!parsed.valid) {
        mgmtFeePreview.textContent = 'Enter 0–100%';
        mgmtFeePreview.style.background = '#fee2e2';
        mgmtFeePreview.style.color = '#b91c1c';
      } else {
        const keep = Math.round((100 - parsed.value) * 100) / 100;
        mgmtFeePreview.textContent = `Vendor gets ${keep}%`;
        mgmtFeePreview.style.background = '#fef3c7';
        mgmtFeePreview.style.color = '#92400e';
      }
    };
    mgmtFeeInput.addEventListener('input', updateMgmtFeePreview);

    empPinInput.addEventListener('input', () => {
      empPinInput.value = empPinInput.value.replace(/\D/g, '').slice(0, 4);
    });
    
    // ✅ Detect Location Function
    const detectLocation = () => {
      if (!navigator.geolocation) {
        locationStatus.style.display = 'flex';
        locationStatusIcon.textContent = '❌';
        locationStatusText.textContent = 'Geolocation is not supported by your browser.';
        locationStatus.style.color = '#ef4444';
        return;
      }
      
      locationStatus.style.display = 'flex';
      locationStatusIcon.textContent = '🔄';
      locationStatusText.textContent = 'Detecting location...';
      locationStatus.style.color = '#3b82f6';
      detectBtn.disabled = true;
      detectBtn.style.opacity = '0.6';
      detectBtn.innerHTML = '⏳ Detecting...';
      
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          
          latInput.value = latitude.toFixed(6);
          lngInput.value = longitude.toFixed(6);
          
          latInput.style.borderColor = '#10b981';
          latInput.style.boxShadow = '0 0 0 4px rgba(16,185,129,0.2)';
          lngInput.style.borderColor = '#10b981';
          lngInput.style.boxShadow = '0 0 0 4px rgba(16,185,129,0.2)';
          
          setTimeout(() => {
            latInput.style.borderColor = '#e2e8f0';
            latInput.style.boxShadow = 'none';
            lngInput.style.borderColor = '#e2e8f0';
            lngInput.style.boxShadow = 'none';
          }, 2000);
          
          locationStatusIcon.textContent = '✅';
          locationStatusText.textContent = `Location detected! ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          locationStatus.style.color = '#10b981';
          detectBtn.disabled = false;
          detectBtn.style.opacity = '1';
          detectBtn.innerHTML = '<span style="font-size:1rem;">📍</span> Detect Location';
          
          setTimeout(() => {
            locationStatus.style.display = 'none';
          }, 5000);
        },
        (error) => {
          console.error('Location error:', error);
          let errorMessage = 'Could not detect location. ';
          switch(error.code) {
            case error.PERMISSION_DENIED:
              errorMessage += 'Please allow location access in your browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage += 'Location information is unavailable.';
              break;
            case error.TIMEOUT:
              errorMessage += 'Location request timed out. Please try again.';
              break;
            default:
              errorMessage += 'Unknown error occurred.';
          }
          
          locationStatus.style.display = 'flex';
          locationStatusIcon.textContent = '❌';
          locationStatusText.textContent = errorMessage;
          locationStatus.style.color = '#ef4444';
          detectBtn.disabled = false;
          detectBtn.style.opacity = '1';
          detectBtn.innerHTML = '<span style="font-size:1rem;">📍</span> Detect Location';
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    };
    
    // ✅ Detect Location Button Click
    detectBtn.addEventListener('click', detectLocation);
    
    // Close handlers
    closeBtn.addEventListener('click', cleanup);
    cancelBtn.addEventListener('click', cleanup);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cleanup();
    });
    
    // Keyboard shortcuts
    storeIdInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') nameInput.focus();
      if (e.key === 'Escape') cleanup();
    });
    nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addressInput.focus();
      if (e.key === 'Escape') cleanup();
    });
    addressInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') latInput.focus();
      if (e.key === 'Escape') cleanup();
    });
    latInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') lngInput.focus();
      if (e.key === 'Escape') cleanup();
    });
    lngInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') empNameInput.focus();
      if (e.key === 'Escape') cleanup();
    });
    empNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') empPinInput.focus();
      if (e.key === 'Escape') cleanup();
    });
    empPinInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveBtn.click();
      if (e.key === 'Escape') cleanup();
    });
    
    // Save handler
    saveBtn.addEventListener('click', async () => {
      const storeId = storeIdInput.value.trim().toLowerCase().replace(/\s+/g, '_');
      const name = nameInput.value.trim();
      const address = addressInput.value.trim();
      const lat = parseFloat(latInput.value);
      const lng = parseFloat(lngInput.value);
      const parsedRadius = parseGeofenceRadiusInput(radiusInput ? radiusInput.value : 100);
      const geofenceRadius = parsedRadius.value;
      const parsedFee = parseManagementFeeInput(mgmtFeeInput.value);
      const mgmtFee = parsedFee.value;
      const empName = empNameInput.value.trim();
      const empPin = empPinInput.value.trim();
      
      // Validate store fields
      if (!storeId) {
        storeIdInput.style.borderColor = '#ef4444';
        storeIdInput.style.boxShadow = '0 0 0 4px rgba(239,68,68,0.15)';
        await showAlertModal('Error', 'Store ID is required (e.g., klcc)');
        storeIdInput.focus();
        return;
      }
      
      if (!name) {
        nameInput.style.borderColor = '#ef4444';
        nameInput.style.boxShadow = '0 0 0 4px rgba(239,68,68,0.15)';
        await showAlertModal('Error', 'Store name is required');
        nameInput.focus();
        return;
      }

      if (!parsedRadius.valid) {
        if (radiusInput) {
          radiusInput.style.borderColor = '#ef4444';
          radiusInput.focus();
        }
        await showAlertModal('Error', 'Geofence radius must be between 10 and 50,000 meters.');
        return;
      }

      if (!parsedFee.valid) {
        mgmtFeeInput.style.borderColor = '#ef4444';
        mgmtFeeInput.style.boxShadow = '0 0 0 4px rgba(217,119,6,0.15)';
        await showAlertModal('Error', 'Management fee must be between 0% and 100%.');
        mgmtFeeInput.focus();
        return;
      }
      
      // Check if store ID already exists
      if (stores.find(s => s.store_id === storeId)) {
        storeIdInput.style.borderColor = '#ef4444';
        storeIdInput.style.boxShadow = '0 0 0 4px rgba(239,68,68,0.15)';
        await showAlertModal('Error', `Store ID "${storeId}" already exists!`);
        storeIdInput.focus();
        return;
      }

      // Validate employee login fields BEFORE inserting store
      if (!empName) {
        empNameInput.style.borderColor = '#ef4444';
        empNameInput.style.boxShadow = '0 0 0 4px rgba(239,68,68,0.15)';
        await showAlertModal('Error', 'Employee name is required for the new store login.');
        empNameInput.focus();
        return;
      }

      if (!empPin || !/^\d{4}$/.test(empPin)) {
        empPinInput.style.borderColor = '#ef4444';
        empPinInput.style.boxShadow = '0 0 0 4px rgba(239,68,68,0.15)';
        await showAlertModal('Error', 'Please enter a valid 4-digit numeric PIN for the employee login.');
        empPinInput.focus();
        return;
      }
      
      showLoading('Adding store & employee login...');
      let insertedStore = false;
      
      try {
        // Check fresh employee list for duplicate PIN / name
        await loadAndCacheEmployees(true);
        const dupPin = cachedEmployees.find(e => String(e.pin) === empPin);
        if (dupPin) {
          hideLoading();
          empPinInput.style.borderColor = '#ef4444';
          empPinInput.style.boxShadow = '0 0 0 4px rgba(239,68,68,0.15)';
          await showAlertModal('Error', `PIN "${empPin}" is already assigned to ${dupPin.name}. Please choose another 4-digit PIN.`);
          empPinInput.focus();
          return;
        }
        const dupName = cachedEmployees.find(e => String(e.name || '').toLowerCase() === empName.toLowerCase());
        if (dupName) {
          hideLoading();
          empNameInput.style.borderColor = '#ef4444';
          empNameInput.style.boxShadow = '0 0 0 4px rgba(239,68,68,0.15)';
          await showAlertModal('Error', `Employee name "${empName}" already exists. Please use a different name.`);
          empNameInput.focus();
          return;
        }

        // Get next available slot
        const slotNumber = await getNextAvailableSlot();
        
        if (!slotNumber) {
          await showAlertModal('⚠️ Slot Error', 'Could not assign a slot number for the new store.');
          hideLoading();
          return;
        }
        
        // Generate a prefix for the store
        const base = storeId.substring(0, 3).toUpperCase();
        const hash = storeId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const num = String(hash % 90 + 10).padStart(2, '0');
        const prefix = `${base}${num}`;
        
        console.log(`📌 Assigned slot ${slotNumber} to store "${name}" (using store_inventory, starting blank)`);
        console.log(`📌 Generated prefix: ${prefix}`);
        
        // 1. Add the store
        const baseStoreRow = {
          store_id: storeId,
          name: name,
          address: address || '',
          latitude: isNaN(lat) ? null : lat,
          longitude: isNaN(lng) ? null : lng,
          is_active: true,
          prefix: prefix,
          slot_number: slotNumber
        };
        let mgmtFeeColumnMissing = false;
        let radiusColumnMissing = false;
        let insertRow = { ...baseStoreRow, management_fee: mgmtFee, geofence_radius: geofenceRadius };
        let { data, error } = await supabase
          .from('stores')
          .insert([insertRow])
          .select();

        for (let attempt = 0; attempt < 2 && error; attempt++) {
          let dropped = false;
          if (isMissingManagementFeeColumnError(error) && Object.prototype.hasOwnProperty.call(insertRow, 'management_fee')) {
            mgmtFeeColumnMissing = true;
            delete insertRow.management_fee;
            dropped = true;
          }
          if (isMissingGeofenceRadiusColumnError(error) && Object.prototype.hasOwnProperty.call(insertRow, 'geofence_radius')) {
            radiusColumnMissing = true;
            delete insertRow.geofence_radius;
            dropped = true;
          }
          if (!dropped) break;
          const retry = await supabase.from('stores').insert([insertRow]).select();
          data = retry.data;
          error = retry.error;
        }
        
        if (error) throw error;
        insertedStore = true;
        console.log('✅ Store added:', data);

        // 2. Create employee login locked to the new store
        const { error: empError } = await supabase
          .from('employees')
          .insert([{
            name: empName,
            pin: empPin,
            store: storeId,
            is_admin: false,
            allowed_categories: null
          }])
          .select();

        if (empError) {
          // Best-effort rollback so we don't leave a store without its login
          await supabase.from('stores').delete().eq('store_id', storeId);
          insertedStore = false;
          throw new Error('Could not create employee login: ' + empError.message);
        }
        console.log(`✅ Employee login created for ${empName} @ ${storeId}`);
        
        // 3. Do not insert any rows into store_inventory — new store starts completely empty.
        //    Missing store_inventory rows are treated as unavailable until products are added later.
        console.log(`✅ Store "${storeId}" created with 0 store_inventory rows (blank)`);
        
        cleanup();
        
        // Show success modal
        await showAlertModal('✅ Store & Login Created', 
          `<div style="text-align:left;">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
              <span style="font-size:2rem;">🏪</span>
              <div>
                <div style="font-weight:600; color:#0f172a; font-size:1.1rem;">Store Added Successfully</div>
                <div style="font-size:0.9rem; color:#64748b;">${escapeHtml(name)}</div>
              </div>
            </div>
            <div style="background:#f0fdf4; border-radius:12px; padding:12px 16px; border-left:4px solid #059669;">
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">🆔 Store ID</span>
                <span style="font-weight:500;">${escapeHtml(storeId)}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">📌 Slot</span>
                <span style="font-weight:500; background:#3b82f6; color:white; padding:0 10px; border-radius:12px;">#${String(slotNumber).padStart(2, '0')}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">🔤 Prefix</span>
                <span style="font-weight:500; background:#8b5cf6; color:white; padding:0 10px; border-radius:12px;">${prefix}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">📍 Address</span>
                <span style="font-weight:500;">${escapeHtml(address || 'Not set')}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">📌 Coordinates</span>
                <span style="font-weight:500;">${!isNaN(lat) && !isNaN(lng) ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : 'Not set'}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">🛡️ Geofence Radius</span>
                <span style="font-weight:600; color:#166534;">${radiusColumnMissing ? 'Default 100 m (column missing)' : `${geofenceRadius} m`}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">💼 Management Fee</span>
                <span style="font-weight:600; color:#92400e;">${mgmtFeeColumnMissing ? 'Default 25% (column missing)' : `${formatManagementFeePct(mgmtFee)}%`}</span>
              </div>
            </div>
            ${radiusColumnMissing ? `<div style="margin-top:12px; padding:10px 14px; background:#fffbeb; border:1px solid #fcd34d; border-radius:8px; color:#92400e; font-size:0.82rem;">⚠️ Add the <code>geofence_radius</code> column in Supabase first so custom radii save: <code>ALTER TABLE stores ADD COLUMN IF NOT EXISTS geofence_radius INTEGER DEFAULT 100;</code></div>` : ''}
            ${mgmtFeeColumnMissing ? `<div style="margin-top:12px; padding:10px 14px; background:#fffbeb; border:1px solid #fcd34d; border-radius:8px; color:#92400e; font-size:0.82rem;">⚠️ Add the <code>management_fee</code> column in Supabase first so custom fees save: <code>ALTER TABLE stores ADD COLUMN IF NOT EXISTS management_fee NUMERIC(5,2) DEFAULT 25;</code></div>` : ''}
            <div style="margin-top:12px; background:#eff6ff; border-radius:12px; padding:12px 16px; border-left:4px solid #3b82f6;">
              <div style="font-weight:600; color:#1e3a8a; font-size:0.9rem; margin-bottom:6px;">👤 Employee Login Details</div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">Name</span>
                <span style="font-weight:600; color:#0f172a;">${escapeHtml(empName)}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">PIN</span>
                <span style="font-weight:700; font-family:monospace; letter-spacing:0.15em; color:#1d4ed8;">${escapeHtml(empPin)}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">Assigned Store</span>
                <span style="font-weight:500; color:#0f172a;">${escapeHtml(name)}</span>
              </div>
            </div>
            <div style="margin-top:12px; padding:10px 16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; color:#334155; font-size:0.85rem;">
              📦 This store starts <strong>blank (0 products)</strong>. Add new products or tick existing ones in Inventory Mode whenever you're ready.
            </div>
          </div>`
        );
        
        // Refresh stores, employees, and UI
        await fetchStores(true);
        const refreshedEmployees = await loadAndCacheEmployees(true);
        populateSoldBySelect(refreshedEmployees);
        renderStoreList();
        populateStoreDropdowns();
        renderAllDynamicStoreContent();
        
        // Refresh products
        await fetchProductsFromSheet(true);
        renderProductGrid();
        
      } catch (err) {
        console.error('Error adding store:', err);
        await showAlertModal('Error', (insertedStore ? 'Store created, but follow-up step failed: ' : 'Failed to add store: ') + err.message);
      } finally {
        hideLoading();
      }
    });
    
    // Focus the store ID input
    setTimeout(() => storeIdInput.focus(), 300);
  });
}

async function editStore(storeId) {
  if (!currentEmployee || !currentEmployee.isAdmin) {
    await showAlertModal('Access Denied', 'Only administrators can edit stores.');
    return;
  }
  const store = stores.find(s => s.store_id === storeId);
  if (!store) {
    await showAlertModal('Error', 'Store not found.');
    return;
  }
  
  // ✅ Create a nice edit modal
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.style.display = 'flex';
    overlay.style.zIndex = '99999';
    overlay.style.background = 'rgba(0,0,0,0.7)';
    overlay.style.backdropFilter = 'blur(4px)';
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.padding = '16px';
    
    overlay.innerHTML = `
      <div class="modal-container" style="max-width: 600px; width: 95%; max-height: 92vh; display: flex; flex-direction: column; border-radius: 24px; padding: 0; overflow: hidden; z-index: 99999; position: relative; box-shadow: 0 24px 64px rgba(0,0,0,0.4); background: white;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); padding: 24px 28px; display: flex; align-items: center; gap: 16px; flex-shrink: 0;">
          <div style="background: rgba(255,255,255,0.2); border-radius: 50%; width: 56px; height: 56px; display: flex; align-items: center; justify-content: center; font-size: 2rem; flex-shrink: 0;">
            🏪
          </div>
          <div style="flex: 1;">
            <div style="color: white; font-size: 1.5rem; font-weight: 700;">Edit Store</div>
            <div style="color: rgba(255,255,255,0.8); font-size: 0.9rem; margin-top: 2px;">Update store details</div>
          </div>
          <button id="closeEditStoreModal" style="background: rgba(255,255,255,0.15); border: none; color: white; width: 40px; height: 40px; border-radius: 50%; font-size: 1.5rem; cursor: pointer; display: flex; align-items: center; justify-content: center;">✕</button>
        </div>
        
        <!-- Body -->
        <div style="padding: 24px 28px 20px 28px; background: #f8fafc; overflow-y: auto; flex: 1; min-height: 0; -webkit-overflow-scrolling: touch;">
          <!-- Store ID (read-only) -->
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.9rem; margin-bottom: 6px;">
              Store ID <span style="color: #94a3b8; font-weight: 400;">(read-only)</span>
            </label>
            <div style="background: #f1f5f9; border-radius: 12px; padding: 12px 16px; border: 1px solid #e2e8f0; color: #64748b; font-weight: 500;">
              ${escapeHtml(store.store_id)}
            </div>
          </div>
          
          <!-- Store Name -->
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.9rem; margin-bottom: 6px;">
              Store Name <span style="color: #ef4444;">*</span>
            </label>
            <input type="text" id="editStoreName" value="${escapeHtml(store.name)}" 
                   style="width: 100%; padding: 12px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; background: white; transition: all 0.2s;"
                   onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
                   onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                   placeholder="Enter store name">
          </div>
          
          <!-- Address -->
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.9rem; margin-bottom: 6px;">
              Address
            </label>
            <input type="text" id="editStoreAddress" value="${escapeHtml(store.address || '')}" 
                   style="width: 100%; padding: 12px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; background: white; transition: all 0.2s;"
                   onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
                   onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                   placeholder="Full address of the store">
          </div>
          
          <!-- Coordinates Row with Detect Location Button -->
          <div style="margin-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <label style="font-weight: 600; color: #1e293b; font-size: 0.9rem;">
                📌 Coordinates
              </label>
              <button id="detectLocationBtn" type="button" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; border: none; border-radius: 20px; padding: 6px 16px; font-size: 0.85rem; font-weight: 500; cursor: pointer; display: flex; align-items: center; gap: 6px; transition: all 0.2s; box-shadow: 0 2px 8px rgba(16,185,129,0.3);">
                <span style="font-size: 1rem;">📍</span> Detect Location
              </button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <div>
                <input type="number" id="editStoreLat" value="${store.latitude || ''}" step="any"
                       style="width: 100%; padding: 12px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; background: white; transition: all 0.2s;"
                       onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
                       onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                       placeholder="Latitude">
              </div>
              <div>
                <input type="number" id="editStoreLng" value="${store.longitude || ''}" step="any"
                       style="width: 100%; padding: 12px 16px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; background: white; transition: all 0.2s;"
                       onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 4px rgba(59,130,246,0.15)';"
                       onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                       placeholder="Longitude">
              </div>
            </div>
            <div id="locationStatus" style="margin-top: 8px; font-size: 0.85rem; color: #94a3b8; display: none; align-items: center; gap: 8px;">
              <span id="locationStatusIcon">🔄</span>
              <span id="locationStatusText">Detecting location...</span>
            </div>
            <div style="margin-top: 12px; padding: 12px 14px; background: #f0fdf4; border: 1.5px solid #bbf7d0; border-radius: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px;">
                <label for="editStoreGeofenceRadius" style="font-weight: 700; color: #166534; font-size: 0.88rem;">
                  🛡️ Checkout Geofence Radius (meters)
                </label>
                <span id="editStoreRadiusPreview" style="background: #dcfce7; color: #166534; padding: 2px 10px; border-radius: 12px; font-size: 0.75rem; font-weight: 700;">${normalizeGeofenceRadius(store.geofence_radius)} m</span>
              </div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <input type="number" id="editStoreGeofenceRadius" min="10" max="50000" step="10" value="${normalizeGeofenceRadius(store.geofence_radius)}"
                       style="width: 130px; padding: 9px 12px; border-radius: 10px; border: 2px solid #cbd5e1; font-size: 0.95rem; font-weight: 600; background: white;">
                <input type="range" id="editStoreGeofenceRange" min="10" max="1000" step="10" value="${Math.min(1000, normalizeGeofenceRadius(store.geofence_radius))}"
                       style="flex: 1; min-width: 140px; accent-color: #059669;">
              </div>
              <div style="margin-top: 6px; font-size: 0.76rem; color: #475569;">
                Non-Super Admin staff must be within this distance from the store GPS coordinates to checkout.
              </div>
            </div>
          </div>
          
          <!-- Management Fee -->
          <div style="margin-bottom: 16px; background: white; border-radius: 14px; padding: 14px 16px; border: 2px solid #fde68a;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px;">
              <label for="editStoreMgmtFee" style="font-weight: 700; color: #92400e; font-size: 0.9rem;">
                💼 ASF Management Fee (%)
              </label>
              <span id="editStoreMgmtFeePreview" style="background: #fef3c7; color: #92400e; padding: 2px 10px; border-radius: 12px; font-size: 0.78rem; font-weight: 600;">
                Vendor gets ${Math.round((100 - normalizeManagementFeePct(store.management_fee, 25)) * 100) / 100}%
              </span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="number" id="editStoreMgmtFee" min="0" max="100" step="0.1" value="${formatManagementFeePct(store.management_fee)}"
                     style="width: 140px; padding: 11px 14px; border-radius: 12px; border: 2px solid #e2e8f0; font-size: 1rem; font-weight: 600; background: #f8fafc; transition: all 0.2s;"
                     onfocus="this.style.borderColor='#d97706'; this.style.boxShadow='0 0 0 4px rgba(217,119,6,0.15)'; this.style.background='white';"
                     onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='none';"
                     placeholder="25">
              <span style="font-size: 1rem; font-weight: 700; color: #475569;">%</span>
            </div>
            <div style="margin-top: 6px; font-size: 0.78rem; color: #64748b;">
              Applied only to ASF On-Behalf sales (0–100%). Own Direct Sales remain 0%.
            </div>
          </div>
          
          <!-- Slot Number (read-only) -->
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.9rem; margin-bottom: 6px;">
              Slot Number <span style="color: #94a3b8; font-weight: 400;">(read-only)</span>
            </label>
            <div style="background: #f1f5f9; border-radius: 12px; padding: 12px 16px; border: 1px solid #e2e8f0; color: #64748b; font-weight: 500; display: flex; align-items: center; gap: 8px;">
              <span style="background: #3b82f6; color: white; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 600;">SLOT</span>
              ${store.slot_number ? `#${String(store.slot_number).padStart(2, '0')}` : 'Not assigned'}
            </div>
          </div>
          
          <!-- Prefix (read-only) -->
          <div style="margin-bottom: 8px;">
            <label style="display: block; font-weight: 600; color: #1e293b; font-size: 0.9rem; margin-bottom: 6px;">
              Transaction Prefix <span style="color: #94a3b8; font-weight: 400;">(read-only)</span>
            </label>
            <div style="background: #f1f5f9; border-radius: 12px; padding: 12px 16px; border: 1px solid #e2e8f0; color: #64748b; font-weight: 500; display: flex; align-items: center; gap: 8px;">
              <span style="background: #8b5cf6; color: white; padding: 2px 10px; border-radius: 12px; font-size: 0.7rem; font-weight: 600;">PREFIX</span>
              ${store.prefix || 'Not assigned'}
            </div>
          </div>
        </div>
        
        <!-- Footer -->
        <div style="padding: 16px 28px 24px 28px; background: white; border-top: 1px solid #e2e8f0; display: flex; gap: 12px; justify-content: flex-end; flex-shrink: 0;">
          <button id="cancelEditStoreBtn" class="modal-btn modal-btn-secondary" style="padding: 12px 28px; font-size: 1rem; border-radius: 40px; background: #f1f5f9; color: #475569; border: none; cursor: pointer; font-weight: 500; transition: all 0.2s;">
            Cancel
          </button>
          <button id="saveEditStoreBtn" class="modal-btn" style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); color: white; padding: 12px 32px; font-size: 1rem; border-radius: 40px; border: none; cursor: pointer; font-weight: 600; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 12px rgba(59,130,246,0.3); transition: all 0.2s;">
            💾 Save Changes
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    
    const closeBtn = overlay.querySelector('#closeEditStoreModal');
    const cancelBtn = overlay.querySelector('#cancelEditStoreBtn');
    const saveBtn = overlay.querySelector('#saveEditStoreBtn');
    const nameInput = overlay.querySelector('#editStoreName');
    const addressInput = overlay.querySelector('#editStoreAddress');
    const latInput = overlay.querySelector('#editStoreLat');
    const lngInput = overlay.querySelector('#editStoreLng');
    const radiusInput = overlay.querySelector('#editStoreGeofenceRadius');
    const radiusRange = overlay.querySelector('#editStoreGeofenceRange');
    const radiusPreview = overlay.querySelector('#editStoreRadiusPreview');
    const mgmtFeeInput = overlay.querySelector('#editStoreMgmtFee');
    const mgmtFeePreview = overlay.querySelector('#editStoreMgmtFeePreview');
    const detectBtn = overlay.querySelector('#detectLocationBtn');
    const locationStatus = overlay.querySelector('#locationStatus');
    const locationStatusIcon = overlay.querySelector('#locationStatusIcon');
    const locationStatusText = overlay.querySelector('#locationStatusText');
    
    const cleanup = () => {
      overlay.remove();
      resolve();
    };

    const syncEditRadius = (val) => {
      const parsedR = parseGeofenceRadiusInput(val);
      if (!parsedR.valid) {
        if (radiusPreview) {
          radiusPreview.textContent = '10–50000 m';
          radiusPreview.style.background = '#fee2e2';
          radiusPreview.style.color = '#b91c1c';
        }
      } else {
        if (radiusPreview) {
          radiusPreview.textContent = `${parsedR.value} m`;
          radiusPreview.style.background = '#dcfce7';
          radiusPreview.style.color = '#166534';
        }
        if (radiusRange && parsedR.value <= 1000) radiusRange.value = String(parsedR.value);
      }
    };
    radiusInput?.addEventListener('input', () => syncEditRadius(radiusInput.value));
    radiusRange?.addEventListener('input', () => {
      if (radiusInput) radiusInput.value = radiusRange.value;
      syncEditRadius(radiusRange.value);
    });

    const updateEditFeePreview = () => {
      const parsed = parseManagementFeeInput(mgmtFeeInput.value);
      if (!parsed.valid) {
        mgmtFeePreview.textContent = 'Enter 0–100%';
        mgmtFeePreview.style.background = '#fee2e2';
        mgmtFeePreview.style.color = '#b91c1c';
      } else {
        const keep = Math.round((100 - parsed.value) * 100) / 100;
        mgmtFeePreview.textContent = `Vendor gets ${keep}%`;
        mgmtFeePreview.style.background = '#fef3c7';
        mgmtFeePreview.style.color = '#92400e';
      }
    };
    mgmtFeeInput.addEventListener('input', updateEditFeePreview);
    
    // ✅ Detect Location Function
    const detectLocation = () => {
      // Check if geolocation is supported
      if (!navigator.geolocation) {
        locationStatus.style.display = 'flex';
        locationStatusIcon.textContent = '❌';
        locationStatusText.textContent = 'Geolocation is not supported by your browser.';
        locationStatus.style.color = '#ef4444';
        return;
      }
      
      // Show status
      locationStatus.style.display = 'flex';
      locationStatusIcon.textContent = '🔄';
      locationStatusText.textContent = 'Detecting location...';
      locationStatus.style.color = '#3b82f6';
      detectBtn.disabled = true;
      detectBtn.style.opacity = '0.6';
      detectBtn.textContent = '⏳ Detecting...';
      
      // Get current position
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          
          // Fill in the coordinates
          latInput.value = latitude.toFixed(6);
          lngInput.value = longitude.toFixed(6);
          
          // Highlight the fields briefly
          latInput.style.borderColor = '#10b981';
          latInput.style.boxShadow = '0 0 0 4px rgba(16,185,129,0.2)';
          lngInput.style.borderColor = '#10b981';
          lngInput.style.boxShadow = '0 0 0 4px rgba(16,185,129,0.2)';
          
          setTimeout(() => {
            latInput.style.borderColor = '#e2e8f0';
            latInput.style.boxShadow = 'none';
            lngInput.style.borderColor = '#e2e8f0';
            lngInput.style.boxShadow = 'none';
          }, 2000);
          
          // Update status
          locationStatusIcon.textContent = '✅';
          locationStatusText.textContent = `Location detected! ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          locationStatus.style.color = '#10b981';
          detectBtn.disabled = false;
          detectBtn.style.opacity = '1';
          detectBtn.innerHTML = '<span style="font-size:1rem;">📍</span> Detect Location';
          
          // Auto-hide status after 5 seconds
          setTimeout(() => {
            locationStatus.style.display = 'none';
          }, 5000);
        },
        (error) => {
          console.error('Location error:', error);
          let errorMessage = 'Could not detect location. ';
          switch(error.code) {
            case error.PERMISSION_DENIED:
              errorMessage += 'Please allow location access in your browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              errorMessage += 'Location information is unavailable.';
              break;
            case error.TIMEOUT:
              errorMessage += 'Location request timed out. Please try again.';
              break;
            default:
              errorMessage += 'Unknown error occurred.';
          }
          
          locationStatus.style.display = 'flex';
          locationStatusIcon.textContent = '❌';
          locationStatusText.textContent = errorMessage;
          locationStatus.style.color = '#ef4444';
          detectBtn.disabled = false;
          detectBtn.style.opacity = '1';
          detectBtn.innerHTML = '<span style="font-size:1rem;">📍</span> Detect Location';
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    };
    
    // ✅ Detect Location Button Click
    detectBtn.addEventListener('click', detectLocation);
    
    // Close handlers
    closeBtn.addEventListener('click', cleanup);
    cancelBtn.addEventListener('click', cleanup);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) cleanup();
    });
    
    // Keyboard shortcuts
    nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveBtn.click();
      if (e.key === 'Escape') cleanup();
    });
    addressInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveBtn.click();
      if (e.key === 'Escape') cleanup();
    });
    latInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveBtn.click();
      if (e.key === 'Escape') cleanup();
    });
    lngInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveBtn.click();
      if (e.key === 'Escape') cleanup();
    });
    mgmtFeeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveBtn.click();
      if (e.key === 'Escape') cleanup();
    });
    
    // Save handler
    saveBtn.addEventListener('click', async () => {
      const name = nameInput.value.trim();
      const address = addressInput.value.trim();
      const lat = parseFloat(latInput.value);
      const lng = parseFloat(lngInput.value);
      const parsedRadius = parseGeofenceRadiusInput(radiusInput ? radiusInput.value : store.geofence_radius);
      const geofenceRadius = parsedRadius.value;
      const prevRadius = normalizeGeofenceRadius(store.geofence_radius);
      const parsedFee = parseManagementFeeInput(mgmtFeeInput.value);
      const mgmtFee = parsedFee.value;
      const prevFee = normalizeManagementFeePct(store.management_fee, 25);
      
      // Validate
      if (!name) {
        nameInput.style.borderColor = '#ef4444';
        nameInput.style.boxShadow = '0 0 0 4px rgba(239,68,68,0.15)';
        await showAlertModal('Error', 'Store name is required.');
        nameInput.focus();
        return;
      }

      if (!parsedRadius.valid) {
        if (radiusInput) {
          radiusInput.style.borderColor = '#ef4444';
          radiusInput.focus();
        }
        await showAlertModal('Error', 'Geofence radius must be between 10 and 50,000 meters.');
        return;
      }

      if (!parsedFee.valid) {
        mgmtFeeInput.style.borderColor = '#ef4444';
        mgmtFeeInput.style.boxShadow = '0 0 0 4px rgba(239,68,68,0.15)';
        await showAlertModal('Error', 'Management fee must be between 0% and 100%.');
        mgmtFeeInput.focus();
        return;
      }
      
      // Check if anything changed
      if (name === store.name && address === (store.address || '') && 
          (isNaN(lat) ? null : lat) === (store.latitude || null) && 
          (isNaN(lng) ? null : lng) === (store.longitude || null) &&
          geofenceRadius === prevRadius &&
          store.geofence_radius !== undefined && store.geofence_radius !== null &&
          mgmtFee === prevFee &&
          store.management_fee !== undefined && store.management_fee !== null) {
        await showAlertModal('No Changes', 'No changes were made to the store.');
        cleanup();
        return;
      }
      
      showLoading('Updating store...');
      
      try {
        const baseUpdateData = {
          name: name,
          address: address || '',
          latitude: isNaN(lat) ? null : lat,
          longitude: isNaN(lng) ? null : lng
        };
        let mgmtFeeColumnMissing = false;
        let radiusColumnMissing = false;
        let updateRow = { ...baseUpdateData, management_fee: mgmtFee, geofence_radius: geofenceRadius };
        let { error } = await supabase
          .from('stores')
          .update(updateRow)
          .eq('store_id', storeId);

        for (let attempt = 0; attempt < 2 && error; attempt++) {
          let dropped = false;
          if (isMissingManagementFeeColumnError(error) && Object.prototype.hasOwnProperty.call(updateRow, 'management_fee')) {
            mgmtFeeColumnMissing = true;
            delete updateRow.management_fee;
            dropped = true;
          }
          if (isMissingGeofenceRadiusColumnError(error) && Object.prototype.hasOwnProperty.call(updateRow, 'geofence_radius')) {
            radiusColumnMissing = true;
            delete updateRow.geofence_radius;
            dropped = true;
          }
          if (!dropped) break;
          const retry = await supabase.from('stores').update(updateRow).eq('store_id', storeId);
          error = retry.error;
        }
        
        if (error) throw error;
        
        cleanup();
        await showAlertModal('✅ Store Updated', 
          `<div style="text-align:left;">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
              <span style="font-size:2rem;">🏪</span>
              <div>
                <div style="font-weight:600; color:#0f172a; font-size:1.1rem;">Store Updated Successfully</div>
                <div style="font-size:0.9rem; color:#64748b;">${escapeHtml(name)}</div>
              </div>
            </div>
            <div style="background:#f0fdf4; border-radius:12px; padding:12px 16px; border-left:4px solid #059669;">
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">📝 Name</span>
                <span style="font-weight:500;">${escapeHtml(name)}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">📍 Address</span>
                <span style="font-weight:500;">${escapeHtml(address || 'Not set')}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">📌 Coordinates</span>
                <span style="font-weight:500;">${!isNaN(lat) && !isNaN(lng) ? `${lat.toFixed(6)}, ${lng.toFixed(6)}` : 'Not set'}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">🛡️ Geofence Radius</span>
                <span style="font-weight:600; color:#166534;">${radiusColumnMissing ? 'Default 100 m (column missing)' : `${geofenceRadius} m`}</span>
              </div>
              <div style="display:flex; justify-content:space-between; padding:2px 0;">
                <span style="color:#64748b;">💼 Management Fee</span>
                <span style="font-weight:600; color:#92400e;">${mgmtFeeColumnMissing ? 'Default 25% (column missing)' : `${formatManagementFeePct(mgmtFee)}%`}</span>
              </div>
            </div>
            ${radiusColumnMissing ? `<div style="margin-top:12px; padding:10px 14px; background:#fffbeb; border:1px solid #fcd34d; border-radius:8px; color:#92400e; font-size:0.82rem;">⚠️ Add the <code>geofence_radius</code> column in Supabase first so custom radii save: <code>ALTER TABLE stores ADD COLUMN IF NOT EXISTS geofence_radius INTEGER DEFAULT 100;</code></div>` : ''}
            ${mgmtFeeColumnMissing ? `<div style="margin-top:12px; padding:10px 14px; background:#fffbeb; border:1px solid #fcd34d; border-radius:8px; color:#92400e; font-size:0.82rem;">⚠️ Add the <code>management_fee</code> column in Supabase first so custom fees save: <code>ALTER TABLE stores ADD COLUMN IF NOT EXISTS management_fee NUMERIC(5,2) DEFAULT 25;</code></div>` : ''}
          </div>`
        );
        
        // Refresh stores and UI
        await fetchStores(true);
        renderStoreList();
        populateStoreDropdowns();
        renderAllDynamicStoreContent();
        
        // If this was the current store, update the header
        if (currentStore === storeId) {
          document.getElementById('storeSelect').value = storeId;
        }
        
      } catch (err) {
        console.error('Error updating store:', err);
        await showAlertModal('Error', 'Failed to update store: ' + err.message);
      } finally {
        hideLoading();
      }
    });
    
    // Focus the name input
    setTimeout(() => nameInput.focus(), 300);
  });
}
async function deleteStore(storeId) {
  if (!currentEmployee || !currentEmployee.isAdmin) {
    await showAlertModal('Access Denied', 'Only administrators can delete stores.');
    return;
  }
  // Prevent deleting current store
  if (currentStore === storeId) {
    await showAlertModal('Cannot Delete', 'You cannot delete the currently active store. Please switch to another store first.');
    return;
  }
  
  const store = stores.find(s => s.store_id === storeId);
  if (!store) {
    await showAlertModal('Error', 'Store not found.');
    return;
  }
  
  // Check if store has products
  const productCount = products.filter(p => isProductAvailableAtStore(p, storeId)).length;
  
  let warningMsg = `Are you sure you want to permanently delete store "${store.name}"?`;
  warningMsg += `\n\n📌 Slot ${store.slot_number || 'N/A'} will be released.`;
  
  if (productCount > 0) {
    warningMsg += `\n\n⚠️ This store has ${productCount} products assigned to it. They will still exist but won't be visible for this store.`;
  }
  
  const confirmed = await showConfirmModal('Delete Store', warningMsg);
  if (!confirmed) return;
  
  showLoading('Deleting store...');
  
  try {
    // ✅ STEP 1: Release the slot number first
    if (store.slot_number) {
      const { error: releaseError } = await supabase
        .from('stores')
        .update({ slot_number: null })
        .eq('store_id', storeId);
      
      if (releaseError) {
        console.warn('Failed to release slot:', releaseError);
        // Continue anyway
      } else {
        console.log(`✅ Slot ${store.slot_number} released from store "${store.name}"`);
      }
    }

    // ✅ STEP 1b: Remove normalized store_inventory rows for this store
    const { error: invDelError } = await supabase
      .from('store_inventory')
      .delete()
      .eq('store_id', storeId);
    if (invDelError) {
      console.warn('⚠️ Could not delete store_inventory rows for store:', invDelError);
    }
    
    // ✅ STEP 2: Actually DELETE the store from the table
    const { error: deleteError } = await supabase
      .from('stores')
      .delete()
      .eq('store_id', storeId);
    
    if (deleteError) {
      console.error('Delete error:', deleteError);
      
      // If delete fails, try soft delete as fallback
      console.log('⚠️ Hard delete failed, trying soft delete...');
      const { error: softError } = await supabase
        .from('stores')
        .update({ 
          is_active: false,
          slot_number: null
        })
        .eq('store_id', storeId);
      
      if (softError) throw softError;
      
      await showAlertModal('⚠️ Store Deactivated', 
        `Store "${store.name}" has been deactivated (soft delete).\n\n` +
        `The store will no longer appear in the list.\n` +
        `Slot ${store.slot_number} has been released.`
      );
    } else {
      await showAlertModal('✅ Store Deleted', 
        `Store "${store.name}" has been permanently deleted.\n\n` +
        `📌 Slot ${store.slot_number || 'N/A'} has been released and is now available for reuse.`
      );
    }
    
    // ✅ STEP 3: Refresh everything
    await fetchStores(true);
    renderStoreList();
    populateStoreDropdowns();
    renderAllDynamicStoreContent();
    
    // ✅ STEP 4: If the deleted store was the current store, switch to first available
    if (currentStore === storeId && stores.length > 0) {
      await switchStore(stores[0].store_id);
    }
    
    // ✅ STEP 5: Refresh products
    await fetchProductsFromSheet(true);
    renderProductGrid();
    
  } catch (err) {
    console.error('Error deleting store:', err);
    await showAlertModal('Error', 'Failed to delete store: ' + err.message);
  } finally {
    hideLoading();
  }
}

// ============================================================
// SWITCH STORE
// ============================================================

async function switchStore(storeId) {
  if (currentEmployee && !currentEmployee.isAdmin && storeId !== currentEmployee.store) { showAlertModal('Access Denied', 'You can only access your assigned store.'); return; }
  if (storeId === currentStore) return;
  
  const store = stores.find(s => s.store_id === storeId);
  if (!store) return;
  
  const confirmed = await showConfirmModal('Switch Store', `Switch to "${store.name}"? This will reload products for this store.`);
  if (!confirmed) return;
  
  currentStore = storeId;
  document.getElementById('storeSelect').value = storeId;
  
  // Clear cart
  clearCart();
  discountAmount = 0;
  buy2Free1Discount = 0;
  buy3Free1Discount = 0;
  customDiscount = 0;
  customPercentDiscount = 0;
  staffDiscountActive = false;
  staffDiscount = 0;
  selectedCustomer = null;
  updateCustomerDisplay();
  
  // Reload products
  await fetchProductsFromSheet(true);
  renderProductGrid();
  
  await showAlertModal('✅ Store Switched', `Now using "${store.name}"`);
}

// ============================================================
// AUTO-SELECT STORE BY LOCATION (with dynamic stores)
// ============================================================

async function autoSelectStoreByLocationDynamic(options = {}) {
  const withStatus = Boolean(options && options.withStatus);
  const makeResult = (storeId, hasFix, errorReason) =>
    withStatus ? { storeId, hasFix, errorReason } : storeId;

  if (!navigator.geolocation) {
    console.warn("Geolocation not supported");
    return makeResult(null, false, 'unsupported');
  }

  // Fast-detect denied permission without hanging on iOS/Chrome
  try {
    if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      const perm = await navigator.permissions.query({ name: 'geolocation' });
      if (perm && perm.state === 'denied') {
        console.warn("Geolocation permission denied");
        return makeResult(null, false, 'denied');
      }
    }
  } catch (e) {}

  // Fetch stores from Supabase
  let storesList = [];
  try {
    storesList = await fetchStores();
  } catch (e) {
    console.warn("Could not fetch stores for location match:", e);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (storeId, hasFix, errorReason) => {
      if (settled) return;
      settled = true;
      clearTimeout(hardTimer);
      resolve(makeResult(storeId, hasFix, errorReason));
    };

    const hardTimer = setTimeout(() => {
      console.warn("Geolocation timed out (safety timer).");
      finish(null, false, 'timeout');
    }, 10500);

    try {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          recordDetectedUserLocation(position.coords);
          const { latitude, longitude } = position.coords;
          let closestStore = null;
          let minDistance = Infinity;

          for (const store of (storesList || [])) {
            if (!store.latitude || !store.longitude) continue;
            const dist = getDistanceFromLatLon(
              latitude, longitude,
              store.latitude, store.longitude
            );
            if (dist < minDistance) {
              minDistance = dist;
              closestStore = store.store_id;
            }
          }
          finish(closestStore, true, null);
        },
        (error) => {
          console.warn("Location error:", error && error.message ? error.message : error);
          let reason = 'unavailable';
          if (error && error.code === error.PERMISSION_DENIED) reason = 'denied';
          else if (error && error.code === error.TIMEOUT) reason = 'timeout';
          finish(null, false, reason);
        },
        { enableHighAccuracy: true, timeout: 9500, maximumAge: 0 }
      );
    } catch (e) {
      console.warn("Geolocation threw synchronously:", e);
      finish(null, false, 'unavailable');
    }
  });
}

// ============================================================
// STORE MANAGEMENT MODAL
// ============================================================

let storeManagementModalOpen = false;

function openStoreManagementModal() {
  if (!currentEmployee || !currentEmployee.isAdmin) {
    showAlertModal('Access Denied', 'Only administrators can manage stores.');
    return;
  }
  storeManagementModalOpen = true;
  bindMasterLocationControls();
  bindMasterStoreControls();
  renderMasterLocationPanel();
  renderMasterStorePanel();
  document.getElementById('storeManagementModal').style.display = 'flex';
  renderStoreList();
  loadMasterLocationConfig(true, 4000).then(() => renderMasterLocationPanel()).catch(() => {});
  loadMasterStoreConfig(true, 4000).then(() => { renderMasterStorePanel(); renderStoreList(); }).catch(() => {});
}

function closeStoreManagementModal() {
  storeManagementModalOpen = false;
  document.getElementById('storeManagementModal').style.display = 'none';
}

// ============================================================
// INITIALIZE DYNAMIC STORES
// ============================================================

// ============================================================
// INITIALIZE DYNAMIC STORES
// ============================================================

async function initializeStores() {
  // Load Master Store config before sorting fetched stores
  await loadMasterStoreConfig(false, 2500).catch(() => {});

  // Fetch stores from Supabase (force refresh)
  await fetchStores(true);

  // ✅ Fetch category → store mapping from Supabase
  await fetchCategoryStoreMap(true);

  // Populate all dropdowns with dynamic stores
  populateStoreDropdowns();

  // ✅ RENDER DYNAMIC STORE CARDS (report summary + collection cash cards)
  renderAllDynamicStoreContent();

  // Auto-select store by location
  const closest = await autoSelectStoreByLocationDynamic();
  if (closest) {
    const store = stores.find(s => s.store_id === closest);
    if (store) {
      currentStore = closest;
      document.getElementById('storeSelect').value = closest;
      document.getElementById('selectedStoreDisplay').innerText = store.name;
      console.log(`📍 Auto-selected store by GPS: ${store.name}`);
    }
  } else if (stores.length > 0) {
    // Default to first store if GPS fails
    currentStore = stores[0].store_id;
    document.getElementById('storeSelect').value = stores[0].store_id;
    document.getElementById('selectedStoreDisplay').innerText = stores[0].name;
    console.log(`📍 Defaulted to first store: ${stores[0].name}`);
  }

  // Load products for the selected store
  await fetchProductsFromSheet(true);

  console.log('✅ Stores initialized. Category→Store map:', categoryStoreMap);
}

// ============================================================
// EVENT LISTENERS
// ============================================================

// Store Management Button (in Inventory Mode)
document.getElementById('manageStoresBtn').addEventListener('click', openStoreManagementModal);
document.getElementById('closeStoreManagementModal').addEventListener('click', closeStoreManagementModal);
document.getElementById('closeStoreManagementBtn').addEventListener('click', closeStoreManagementModal);
bindMasterLocationControls();
bindMasterStoreControls();

// Add Store
// Add Store - The button inside the modal is "saveAddStoreBtn"
// The "Add New Store" button that opens the modal is "openAddStoreBtn"
document.getElementById('openAddStoreBtn')?.addEventListener('click', function() {
    // Close the store management modal first
    closeStoreManagementModal();
    // Open the add store modal
    addStore();
});

// Store modal overlay click to close
document.getElementById('storeManagementModal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('storeManagementModal')) {
    closeStoreManagementModal();
  }
});

// ============================================================
// UPDATE INVENTORY MODE TO SHOW STORE MANAGEMENT BUTTON
// ============================================================

// Modify toggleInventoryMode to show/hide Manage Stores button (Admin only)
const originalToggleInventoryMode = toggleInventoryMode;
toggleInventoryMode = function() {
  originalToggleInventoryMode();
  
  const manageStoresBtn = document.getElementById('manageStoresBtn');
  if (manageStoresBtn) {
    manageStoresBtn.style.display = (currentEmployee && currentEmployee.isAdmin && inventoryMode) ? 'inline-flex' : 'none';
  }
};

// Call this after DOM load
document.addEventListener('DOMContentLoaded', function() {
  // Initialize stores
  initializeStores();
});
async function saveStockHistoryToSheet() {
  if (!ensureCurrentStoreInventoryAccess()) return;
  if (stockHistory.length === 0) {
    await showAlertModal('No History', 'There is no stock adjustment history to save.');
    return;
  }
  showLoading('Saving stock history...');
  try {
    const entries = stockHistory.map(entry => ({
      store: currentStore,
      product_id: entry.productId,
      product_name: entry.productName,
      category: entry.category,
      old_stock: entry.oldStock,
      new_stock: entry.newStock,
      delta: entry.delta,
      timestamp: new Date(entry.timestampMs).toISOString(),
      timestamp_ms: entry.timestampMs,
      employee_id: currentEmployee.id,
      employee_name: currentEmployee.name
    }));
    
    const { error } = await supabase
      .from('stock_history')
      .insert(entries);
    
    if (error) throw error;
    
    await showAlertModal('Saved', `Stock history (${stockHistory.length} entries) saved.`);
  } catch (err) {
    console.error(err);
    await showAlertModal('Error', 'Failed to save stock history: ' + err.message);
  } finally {
    hideLoading();
  }
}

// ==================== INITIALIZATION ====================

// Load saved paper size
const savedSize = localStorage.getItem('printerPaperSize') || '58';
if (document.getElementById('paperSizeSelectModal')) {
  document.getElementById('paperSizeSelectModal').value = savedSize;
}

// Initialize printer API
window.printerAPI = { 
  isConnected: false, 
  printReceipt: printReceipt, 
  openDrawer: openCashDrawer, 
  printPrizeVoucher: printPrizeVoucher 
};

console.log('✅ POS system initialized with Supabase');
