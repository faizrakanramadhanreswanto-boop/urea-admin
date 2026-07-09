/**
 * MulyaTani - Sitem Admin Inventaris
 * Core Logic & State Management
 */

// Global State Object
const app = {
    // Database inside memory (linked to LocalStorage)
    products: [],
    
    // Suggested Target Plants
    suggestedPlants: ["Padi", "Jagung", "Cabai", "Sawit", "Tomat", "Kedelai", "Bawang Merah", "Sayuran Hijau"],
    selectedPlants: [],
    
    // Form Multi-Step State
    currentStep: 1,
    
    // Active View state
    activeView: 'dashboard-view',
    
    // Chart instances
    charts: {
        category: null,
        stockValue: null
    },

    // Current Image File Base64 representation
    uploadedImageBase64: null,

    // Initializer
    init() {
        this.loadSettings();
        this.loadDatabase();
        this.initUIEvents();
        this.renderTargetPlantsChips();
        this.updateUI();
        this.initCharts();
    },

    // Load theme setting
    loadSettings() {
        const savedTheme = localStorage.getItem('theme') || 'light-mode';
        document.body.className = savedTheme;
    },

    // Load database from LocalStorage or pre-populate with mock data
    loadDatabase() {
        const stored = localStorage.getItem('gudang_pupuk_db');
        if (stored) {
            this.products = JSON.parse(stored);
        } else {
            // Pre-populate with beautiful demo data
            this.products = [
                {
                    id: "p1",
                    nama: "Pupuk NPK Mutiara 16-16-16",
                    sku: "PUK-NPK-001",
                    kategori: "Kimia/Anorganik",
                    brand: "Meroke Tetap Jaya",
                    nutrisi: { n: 16, p: 16, k: 16 },
                    bentuk: "Butiran (Granule)",
                    tanaman: ["Padi", "Jagung", "Sawit", "Cabai"],
                    hargaModal: 620000,
                    hargaJual: 680000,
                    stok: 8,
                    satuan: "Karung",
                    stokMin: 15,
                    gambar: null // placeholder
                },
                {
                    id: "p2",
                    nama: "Pupuk Urea Prill Non-Subsidi",
                    sku: "PUK-URE-002",
                    kategori: "Kimia/Anorganik",
                    brand: "Pupuk Kaltim",
                    nutrisi: { n: 46, p: 0, k: 0 },
                    bentuk: "Butiran (Granule)",
                    tanaman: ["Padi", "Jagung", "Sayuran Hijau"],
                    hargaModal: 310000,
                    hargaJual: 350000,
                    stok: 45,
                    satuan: "Karung",
                    stokMin: 10,
                    gambar: null
                },
                {
                    id: "p3",
                    nama: "Pupuk Cair Bio-Organik GDM",
                    sku: "PUK-ORG-003",
                    kategori: "Cair",
                    brand: "Lainnya",
                    customBrand: "GDM Indonesia",
                    nutrisi: { n: 1.2, p: 1.5, k: 1.8 },
                    bentuk: "Cair",
                    tanaman: ["Cabai", "Tomat", "Bawang Merah"],
                    hargaModal: 75000,
                    hargaJual: 90000,
                    stok: 4,
                    satuan: "Botol",
                    stokMin: 10,
                    gambar: null
                },
                {
                    id: "p4",
                    nama: "Kompos Humus Super Premium",
                    sku: "PUK-ORG-004",
                    kategori: "Organik",
                    brand: "Saptasari",
                    nutrisi: { n: 2.1, p: 1.0, k: 2.5 },
                    bentuk: "Bubuk",
                    tanaman: ["Tomat", "Cabai", "Sayuran Hijau"],
                    hargaModal: 28000,
                    hargaJual: 35000,
                    stok: 120,
                    satuan: "Kg",
                    stokMin: 30,
                    gambar: null
                }
            ];
            this.saveToStorage();
        }
    },

    saveToStorage() {
        localStorage.setItem('gudang_pupuk_db', JSON.stringify(this.products));
    },

    // Initialize UI event handlers
    initUIEvents() {
        const self = this;

        // Theme Toggle
        document.getElementById('themeToggleBtn').addEventListener('click', () => {
            const isDark = document.body.classList.contains('dark-mode');
            const newTheme = isDark ? 'light-mode' : 'dark-mode';
            document.body.className = newTheme;
            localStorage.setItem('theme', newTheme);
            self.initCharts(); // Redraw charts with new grid colors
        });

        // Sidebar Navigation links
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const target = link.getAttribute('data-target');
                self.navigateTo(target);
            });
        });

        // Mobile Sidebar control
        const menuToggleBtn = document.getElementById('menuToggleBtn');
        const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');
        const sidebar = document.getElementById('sidebar');

        menuToggleBtn.addEventListener('click', () => {
            sidebar.classList.add('open');
        });
        sidebarCloseBtn.addEventListener('click', () => {
            sidebar.classList.remove('open');
        });

        // Close sidebar on navigate (on mobile view)
        document.querySelectorAll('.sidebar-nav a').forEach(a => {
            a.addEventListener('click', () => {
                sidebar.classList.remove('open');
            });
        });

        // Notifications Toggle dropdown
        const notifBtn = document.getElementById('notifBtn');
        const notifDropdown = document.getElementById('notifDropdown');
        
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notifDropdown.classList.toggle('hidden');
        });

        document.getElementById('clearNotifBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            notifDropdown.classList.add('hidden');
        });

        document.addEventListener('click', () => {
            notifDropdown.classList.add('hidden');
        });

        // Currency Formatting Live Keyups
        const hargaModal = document.getElementById('harga-modal');
        const hargaJual = document.getElementById('harga-jual');

        hargaModal.addEventListener('input', function() {
            this.value = self.formatRupiahString(this.value);
        });
        hargaJual.addEventListener('input', function() {
            this.value = self.formatRupiahString(this.value);
        });

        // SKU Autogenerate trigger
        document.getElementById('btn-generate-sku').addEventListener('click', () => {
            self.generateSKUField();
        });

        // Dropdown Brand "Lainnya" handler
        const produsenSelect = document.getElementById('produsen-brand');
        const customBrandInput = document.getElementById('custom-brand');
        produsenSelect.addEventListener('change', function() {
            if (this.value === 'Lainnya') {
                customBrandInput.classList.remove('hidden');
                customBrandInput.setAttribute('required', 'required');
            } else {
                customBrandInput.classList.add('hidden');
                customBrandInput.removeAttribute('required');
            }
        });

        // Target Plant new item trigger
        document.getElementById('btn-add-target-plant').addEventListener('click', () => {
            self.addNewTargetPlantTag();
        });
        document.getElementById('new-target-plant-input').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                self.addNewTargetPlantTag();
            }
        });

        // Dropzone upload actions
        const dropzone = document.getElementById('uploadDropzone');
        const fileInput = document.getElementById('file-gambar');
        const removeImageBtn = document.getElementById('btn-remove-image');

        dropzone.addEventListener('click', (e) => {
            if (e.target.id !== 'btn-remove-image' && !removeImageBtn.contains(e.target)) {
                fileInput.click();
            }
        });

        // Drag events
        ['dragenter', 'dragover'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropzone.classList.add('dragover');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropzone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropzone.classList.remove('dragover');
            }, false);
        });

        dropzone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files.length) {
                fileInput.files = files;
                self.handleImageUpload(files[0]);
            }
        });

        fileInput.addEventListener('change', function() {
            if (this.files.length) {
                self.handleImageUpload(this.files[0]);
            }
        });

        removeImageBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            self.resetImageUpload();
        });

        // Multi-Step Form Navigation Buttons
        document.getElementById('btn-next-step').addEventListener('click', () => {
            self.nextFormStep();
        });
        
        document.getElementById('btn-prev-step').addEventListener('click', () => {
            self.prevFormStep();
        });

        document.getElementById('fertilizer-form').addEventListener('submit', (e) => {
            e.preventDefault();
            self.saveProduct();
        });

        // Search & Filters for Inventory View
        document.getElementById('inventory-search').addEventListener('input', () => {
            self.renderInventoryTable();
        });
        document.getElementById('filter-category').addEventListener('change', () => {
            self.renderInventoryTable();
        });
        document.getElementById('filter-stock-status').addEventListener('change', () => {
            self.renderInventoryTable();
        });
        document.getElementById('btn-reset-filters').addEventListener('click', () => {
            document.getElementById('inventory-search').value = '';
            document.getElementById('filter-category').value = '';
            document.getElementById('filter-stock-status').value = '';
            self.renderInventoryTable();
            self.showToast("Filter Direset", "Menampilkan seluruh daftar produk pupuk.", "info");
        });
    },

    // Navigation flow
    navigateTo(viewId) {
        this.activeView = viewId;
        
        // Toggle view visibility
        document.querySelectorAll('.view-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        const activePanel = document.getElementById(viewId);
        activePanel.classList.add('active');

        // Toggle sidebar links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('data-target') === viewId) {
                link.classList.add('active');
            }
        });

        // Update Breadcrumb
        const pathLabels = {
            'dashboard-view': 'Dashboard',
            'inventory-view': 'Inventaris Pupuk',
            'form-view': 'Tambah Produk'
        };
        const currentLabel = pathLabels[viewId] || 'Dashboard';
        document.getElementById('breadcrumb-current').innerText = currentLabel;

        // Special callbacks on view activation
        if (viewId === 'dashboard-view') {
            this.updateStats();
            this.initCharts();
        } else if (viewId === 'inventory-view') {
            this.renderInventoryTable();
        } else if (viewId === 'form-view') {
            // If the user went to "Tambah Produk" from sidebar and was editing something,
            // we should not carry over editing states unless desired. Let's check if form was empty.
            if (!document.getElementById('form-product-id').value) {
                document.getElementById('form-view-title').innerText = "Input Inventaris Pupuk";
                document.getElementById('form-view-subtitle').innerText = "Lengkapi detail data produk pupuk di bawah ini dengan akurat.";
            }
        }
    },

    // Update global statistics and low stock alerts
    updateStats() {
        const totalProducts = this.products.length;
        let totalStock = 0;
        let lowStockCount = 0;
        let totalAssetValue = 0;
        const lowStockItemsList = [];

        this.products.forEach(p => {
            totalStock += Number(p.stok);
            totalAssetValue += (Number(p.stok) * Number(p.hargaModal));
            
            // Low stock trigger: quantity <= min alert quantity
            if (Number(p.stok) <= Number(p.stokMin)) {
                lowStockCount++;
                lowStockItemsList.push(p);
            }
        });

        // Render stats indicators
        document.getElementById('stat-total-products').innerText = totalProducts;
        document.getElementById('stat-total-stock').innerText = totalStock;
        
        const lowStockCard = document.getElementById('stat-low-stock-card');
        const lowStockDesc = document.getElementById('stat-low-stock-desc');
        document.getElementById('stat-low-stock').innerText = lowStockCount;

        if (lowStockCount > 0) {
            lowStockCard.classList.add('active');
            lowStockDesc.innerText = `${lowStockCount} produk di bawah ambang batas`;
            document.getElementById('low-stock-banner').classList.remove('hidden');
        } else {
            lowStockCard.classList.remove('active');
            lowStockDesc.innerText = "Semua produk dalam batas aman";
            document.getElementById('low-stock-banner').classList.add('hidden');
        }

        document.getElementById('stat-total-value').innerText = this.formatRupiah(totalAssetValue);

        // Update Notification Badge and list
        const notifBadge = document.getElementById('low-stock-count-badge');
        const notifList = document.getElementById('notifList');

        if (lowStockCount > 0) {
            notifBadge.innerText = lowStockCount;
            notifBadge.classList.remove('hidden');

            notifList.innerHTML = lowStockItemsList.map(item => `
                <div class="notif-item" onclick="app.editProduct('${item.id}')">
                    <div class="notif-icon-alert">
                        <i class="ph ph-warning"></i>
                    </div>
                    <div class="notif-content">
                        <p>Stok <strong>${item.nama}</strong> kritis! Sisa ${item.stok} ${item.satuan} (Min: ${item.stokMin}).</p>
                        <span class="notif-time">Klik untuk isi ulang stok</span>
                    </div>
                </div>
            `).join('');
        } else {
            notifBadge.classList.add('hidden');
            notifList.innerHTML = `
                <div class="notif-empty">
                    <i class="ph ph-check-circle"></i>
                    <p>Semua stok aman dan terkendali.</p>
                </div>
            `;
        }
    },

    // Triggered from Low Stock banner
    filterLowStockInInventory() {
        this.navigateTo('inventory-view');
        document.getElementById('filter-stock-status').value = 'kritis';
        this.renderInventoryTable();
    },

    // Render Target plants suggestion tags
    renderTargetPlantsChips() {
        const container = document.getElementById('target-plants-container');
        container.innerHTML = '';

        this.suggestedPlants.forEach(plant => {
            const isSelected = this.selectedPlants.includes(plant);
            const chip = document.createElement('div');
            chip.className = `chip ${isSelected ? 'selected' : ''}`;
            chip.innerHTML = `${plant} ${isSelected ? '<i class="ph ph-check"></i>' : '<i class="ph ph-plus"></i>'}`;
            
            chip.addEventListener('click', () => {
                this.toggleTargetPlantSelection(plant);
            });
            
            container.appendChild(chip);
        });
    },

    // Toggle chip selection
    toggleTargetPlantSelection(plant) {
        const index = this.selectedPlants.indexOf(plant);
        if (index === -1) {
            this.selectedPlants.push(plant);
        } else {
            this.selectedPlants.splice(index, 1);
        }
        this.renderTargetPlantsChips();
    },

    // Add manual custom plant tag
    addNewTargetPlantTag() {
        const input = document.getElementById('new-target-plant-input');
        const val = input.value.trim();
        if (val) {
            // Capitalize first letter
            const formatted = val.charAt(0).toUpperCase() + val.slice(1);
            if (!this.suggestedPlants.includes(formatted)) {
                this.suggestedPlants.push(formatted);
            }
            if (!this.selectedPlants.includes(formatted)) {
                this.selectedPlants.push(formatted);
            }
            input.value = '';
            this.renderTargetPlantsChips();
            this.showToast("Tanaman Sasaran Ditambahkan", `"${formatted}" siap dipilih.`, "success");
        }
    },

    // Dropzone logic
    handleImageUpload(file) {
        const self = this;
        const errorSpan = document.getElementById('error-file-gambar');
        const promptDiv = document.getElementById('dropzonePrompt');
        const previewDiv = document.getElementById('dropzonePreview');
        const previewImg = document.getElementById('img-preview');
        const previewName = document.getElementById('preview-filename');
        const previewSize = document.getElementById('preview-filesize');

        // Validation: Format
        const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
        if (!validTypes.includes(file.type)) {
            errorSpan.innerText = "Format berkas salah! Wajib berformat JPG/PNG.";
            errorSpan.parentElement.classList.add('has-error');
            return;
        }

        // Validation: Size Max 2MB (2 * 1024 * 1024 bytes)
        if (file.size > 2 * 1024 * 1024) {
            errorSpan.innerText = "Ukuran gambar terlalu besar! Maksimal adalah 2MB.";
            errorSpan.parentElement.classList.add('has-error');
            return;
        }

        // Reset errors
        errorSpan.parentElement.classList.remove('has-error');

        // Load file as Base64 to save in storage
        const reader = new FileReader();
        reader.onload = function(e) {
            self.uploadedImageBase64 = e.target.result;
            
            // Set previews
            previewImg.src = e.target.result;
            previewName.innerText = file.name;
            previewSize.innerText = `${(file.size / 1024).toFixed(1)} KB`;
            
            promptDiv.classList.add('hidden');
            previewDiv.classList.remove('hidden');
            self.showToast("Gambar Berhasil Dimuat", "Preview gambar siap ditampilkan.", "success");
        };
        reader.readAsDataURL(file);
    },

    resetImageUpload() {
        this.uploadedImageBase64 = null;
        document.getElementById('file-gambar').value = '';
        document.getElementById('dropzonePrompt').classList.remove('hidden');
        document.getElementById('dropzonePreview').classList.add('hidden');
        document.getElementById('img-preview').src = '';
        document.getElementById('error-file-gambar').parentElement.classList.remove('has-error');
    },

    // Auto-generate SKU
    generateSKUField() {
        const nameVal = document.getElementById('nama-pupuk').value.trim();
        const catVal = document.getElementById('kategori-pupuk').value;
        const brandVal = document.getElementById('produsen-brand').value;

        if (!catVal) {
            this.showToast("Gagal Membuat SKU", "Harap pilih Kategori Pupuk terlebih dahulu.", "warning");
            document.getElementById('kategori-pupuk').focus();
            return;
        }

        // Construct SKU Prefix
        // PUK - CATEGORY - SERIAL
        let catCode = "GEN";
        if (catVal === "Organik") catCode = "ORG";
        else if (catVal === "Kimia/Anorganik") catCode = "NPK";
        else if (catVal === "Cair") catCode = "LIQ";
        else if (catVal === "Mikroba") catCode = "BIO";

        // Generate Random 3 digit suffix or calculate length
        const increment = String(this.products.length + 1).padStart(3, '0');
        const skuString = `PUK-${catCode}-${increment}`;
        
        document.getElementById('sku-produk').value = skuString.toUpperCase();
        this.showToast("SKU Dibuat", `Berhasil menghasilkan SKU: ${skuString}`, "success");
        
        // Remove error states if present
        document.getElementById('error-sku-produk').parentElement.classList.remove('has-error');
    },

    // Step-by-step form controls
    updateStepperProgress() {
        document.querySelectorAll('.step').forEach(stepNode => {
            const stepId = parseInt(stepNode.getAttribute('data-step'));
            stepNode.className = 'step';
            if (stepId < this.currentStep) {
                stepNode.classList.add('completed');
            } else if (stepId === this.currentStep) {
                stepNode.classList.add('active');
            }
        });

        document.querySelectorAll('.step-line').forEach((lineNode, index) => {
            if (index < this.currentStep - 1) {
                lineNode.classList.add('completed');
            } else {
                lineNode.classList.remove('completed');
            }
        });

        // Toggle form step visibility
        document.querySelectorAll('.form-step-content').forEach(content => {
            content.classList.remove('active');
        });
        document.querySelector(`.form-step-content[data-step-content="${this.currentStep}"]`).classList.add('active');

        // Nav Buttons toggle
        const btnPrev = document.getElementById('btn-prev-step');
        const btnNext = document.getElementById('btn-next-step');
        const btnSubmit = document.getElementById('btn-submit-form');

        if (this.currentStep === 1) {
            btnPrev.classList.add('hidden');
            btnNext.classList.remove('hidden');
            btnSubmit.classList.add('hidden');
        } else if (this.currentStep === 2) {
            btnPrev.classList.remove('hidden');
            btnNext.classList.remove('hidden');
            btnSubmit.classList.add('hidden');
        } else if (this.currentStep === 3) {
            btnPrev.classList.remove('hidden');
            btnNext.classList.add('hidden');
            btnSubmit.classList.remove('hidden');
        }
    },

    validateStep(step) {
        let isValid = true;

        if (step === 1) {
            // Validate: Nama Pupuk
            const nama = document.getElementById('nama-pupuk');
            if (!nama.value.trim()) {
                this.setError('nama-pupuk', "Nama pupuk wajib diisi.");
                isValid = false;
            } else {
                this.clearError('nama-pupuk');
            }

            // Validate: SKU
            const sku = document.getElementById('sku-produk');
            const editId = document.getElementById('form-product-id').value;
            if (!sku.value.trim()) {
                this.setError('sku-produk', "SKU / Kode produk wajib diisi.");
                isValid = false;
            } else {
                // Check if SKU exists already (unique check)
                const skuUpper = sku.value.trim().toUpperCase();
                const exists = this.products.some(p => p.sku === skuUpper && p.id !== editId);
                if (exists) {
                    this.setError('sku-produk', "SKU sudah digunakan oleh produk lain.");
                    isValid = false;
                } else {
                    this.clearError('sku-produk');
                }
            }

            // Validate: Kategori
            const kategori = document.getElementById('kategori-pupuk');
            if (!kategori.value) {
                this.setError('kategori-pupuk', "Pilih salah satu kategori pupuk.");
                isValid = false;
            } else {
                this.clearError('kategori-pupuk');
            }

            // Validate: Brand
            const brand = document.getElementById('produsen-brand');
            const customBrand = document.getElementById('custom-brand');
            if (!brand.value) {
                this.setError('produsen-brand', "Pilih produsen atau brand pupuk.");
                isValid = false;
            } else if (brand.value === 'Lainnya' && !customBrand.value.trim()) {
                this.setError('produsen-brand', "Masukkan nama produsen lokal/lainnya.");
                isValid = false;
            } else {
                this.clearError('produsen-brand');
            }
        } 
        
        else if (step === 2) {
            // Validate: Nutrisi (N, P, K must be between 0 and 100 if filled)
            const n = document.getElementById('nutrisi-n').value;
            const p = document.getElementById('nutrisi-p').value;
            const k = document.getElementById('nutrisi-k').value;
            const nutrisiError = document.getElementById('error-nutrisi');

            let checkN = (n === "" || (Number(n) >= 0 && Number(n) <= 100));
            let checkP = (p === "" || (Number(p) >= 0 && Number(p) <= 100));
            let checkK = (k === "" || (Number(k) >= 0 && Number(k) <= 100));

            if (!checkN || !checkP || !checkK) {
                nutrisiError.innerText = "Komposisi nutrisi harus bernilai antara 0% hingga 100%.";
                nutrisiError.parentElement.classList.add('has-error');
                isValid = false;
            } else {
                nutrisiError.parentElement.classList.remove('has-error');
            }

            // Validate: Tanaman Sasaran (must select at least one)
            const plantsError = document.getElementById('error-tanaman-sasaran');
            if (this.selectedPlants.length === 0) {
                plantsError.innerText = "Pilih minimal satu tanaman sasaran untuk pupuk ini.";
                plantsError.parentElement.classList.add('has-error');
                isValid = false;
            } else {
                plantsError.parentElement.classList.remove('has-error');
            }
        } 
        
        else if (step === 3) {
            // Validate: Harga Modal
            const modalStr = document.getElementById('harga-modal').value;
            const modalVal = this.parseRupiah(modalStr);
            if (isNaN(modalVal) || modalVal <= 0) {
                this.setError('harga-modal', "Harga modal harus bernilai lebih dari 0.");
                isValid = false;
            } else {
                this.clearError('harga-modal');
            }

            // Validate: Harga Jual
            const jualStr = document.getElementById('harga-jual').value;
            const jualVal = this.parseRupiah(jualStr);
            if (isNaN(jualVal) || jualVal <= 0) {
                this.setError('harga-jual', "Harga jual harus bernilai lebih dari 0.");
                isValid = false;
            } else if (jualVal <= modalVal) {
                this.setError('harga-jual', "Harga jual harus lebih tinggi daripada harga modal (Keuntungan wajib positif).");
                isValid = false;
            } else {
                this.clearError('harga-jual');
            }

            // Validate: Stok Awal
            const stokVal = document.getElementById('stok-awal').value;
            if (stokVal === "" || Number(stokVal) < 0) {
                this.setError('stok-awal', "Stok awal tidak boleh kosong atau negatif.");
                isValid = false;
            } else {
                this.clearError('stok-awal');
            }

            // Validate: Satuan Ukur
            const satuan = document.getElementById('satuan-ukur');
            if (!satuan.value) {
                this.setError('satuan-ukur', "Pilih satuan ukur.");
                isValid = false;
            } else {
                this.clearError('satuan-ukur');
            }

            // Validate: Batas Stok Minimum
            const minStokVal = document.getElementById('stok-minimum').value;
            if (minStokVal === "" || Number(minStokVal) < 0) {
                this.setError('stok-minimum', "Batas stok minimum wajib diisi.");
                isValid = false;
            } else {
                this.clearError('stok-minimum');
            }
        }

        return isValid;
    },

    setError(id, message) {
        const input = document.getElementById(id);
        if (input) {
            const group = input.closest('.form-group');
            group.classList.add('has-error');
            const errorSpan = group.querySelector('.error-message');
            if (errorSpan) errorSpan.innerText = message;
        }
    },

    clearError(id) {
        const input = document.getElementById(id);
        if (input) {
            const group = input.closest('.form-group');
            group.classList.remove('has-error');
        }
    },

    nextFormStep() {
        if (this.validateStep(this.currentStep)) {
            this.currentStep++;
            this.updateStepperProgress();
        } else {
            this.showToast("Validasi Gagal", "Harap periksa form kembali sebelum melanjutkan.", "danger");
        }
    },

    prevFormStep() {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.updateStepperProgress();
        }
    },

    // Save product (Insert or Update)
    saveProduct() {
        if (!this.validateStep(3)) {
            this.showToast("Gagal Menyimpan", "Periksa kembali kelengkapan stok dan harga.", "danger");
            return;
        }

        const editId = document.getElementById('form-product-id').value;
        const brandSelect = document.getElementById('produsen-brand').value;

        const productData = {
            id: editId || 'p_' + Date.now(),
            nama: document.getElementById('nama-pupuk').value.trim(),
            sku: document.getElementById('sku-produk').value.trim().toUpperCase(),
            kategori: document.getElementById('kategori-pupuk').value,
            brand: brandSelect,
            customBrand: brandSelect === 'Lainnya' ? document.getElementById('custom-brand').value.trim() : '',
            nutrisi: {
                n: document.getElementById('nutrisi-n').value !== "" ? parseFloat(document.getElementById('nutrisi-n').value) : 0,
                p: document.getElementById('nutrisi-p').value !== "" ? parseFloat(document.getElementById('nutrisi-p').value) : 0,
                k: document.getElementById('nutrisi-k').value !== "" ? parseFloat(document.getElementById('nutrisi-k').value) : 0
            },
            bentuk: document.querySelector('input[name="bentuk-pupuk"]:checked').value,
            tanaman: [...this.selectedPlants],
            hargaModal: this.parseRupiah(document.getElementById('harga-modal').value),
            hargaJual: this.parseRupiah(document.getElementById('harga-jual').value),
            stok: parseInt(document.getElementById('stok-awal').value),
            satuan: document.getElementById('satuan-ukur').value,
            stokMin: parseInt(document.getElementById('stok-minimum').value),
            gambar: this.uploadedImageBase64
        };

        if (editId) {
            // Update
            const index = this.products.findIndex(p => p.id === editId);
            if (index !== -1) {
                // If no new image was loaded, preserve the old image
                if (!productData.gambar) {
                    productData.gambar = this.products[index].gambar;
                }
                this.products[index] = productData;
                this.showToast("Produk Diupdate", `Sukses memperbarui data "${productData.nama}".`, "success");
            }
        } else {
            // Insert
            this.products.unshift(productData);
            this.showToast("Produk Ditambahkan", `Berhasil mendaftarkan "${productData.nama}" ke gudang.`, "success");
        }

        this.saveToStorage();
        this.resetForm();
        this.navigateTo('inventory-view');
    },

    cancelForm() {
        this.resetForm();
        this.navigateTo('inventory-view');
    },

    resetForm() {
        document.getElementById('fertilizer-form').reset();
        document.getElementById('form-product-id').value = '';
        this.selectedPlants = [];
        this.resetImageUpload();
        this.currentStep = 1;
        this.updateStepperProgress();
        this.renderTargetPlantsChips();
        
        // Hide custom brand input
        document.getElementById('custom-brand').classList.add('hidden');
        document.getElementById('custom-brand').removeAttribute('required');

        // Clear error states
        document.querySelectorAll('.form-group').forEach(group => {
            group.classList.remove('has-error');
        });
    },

    // Populate form for Editing
    editProduct(id) {
        const p = this.products.find(item => item.id === id);
        if (!p) return;

        this.resetForm();
        
        document.getElementById('form-view-title').innerText = "Edit Inventaris Pupuk";
        document.getElementById('form-view-subtitle').innerText = `Sedang mengedit data produk: ${p.nama}`;

        document.getElementById('form-product-id').value = p.id;
        document.getElementById('nama-pupuk').value = p.nama;
        document.getElementById('sku-produk').value = p.sku;
        document.getElementById('kategori-pupuk').value = p.kategori;
        document.getElementById('produsen-brand').value = p.brand;
        
        if (p.brand === 'Lainnya') {
            const customBrandInput = document.getElementById('custom-brand');
            customBrandInput.classList.remove('hidden');
            customBrandInput.value = p.customBrand || '';
            customBrandInput.setAttribute('required', 'required');
        }

        // Step 2
        document.getElementById('nutrisi-n').value = p.nutrisi.n || '';
        document.getElementById('nutrisi-p').value = p.nutrisi.p || '';
        document.getElementById('nutrisi-k').value = p.nutrisi.k || '';
        
        // Select bentuk radio
        const radio = document.querySelector(`input[name="bentuk-pupuk"][value="${p.bentuk}"]`);
        if (radio) radio.checked = true;

        this.selectedPlants = [...p.tanaman];
        this.renderTargetPlantsChips();

        // Step 3
        document.getElementById('harga-modal').value = this.formatRupiah(p.hargaModal).replace('Rp ', '');
        document.getElementById('harga-jual').value = this.formatRupiah(p.hargaJual).replace('Rp ', '');
        document.getElementById('stok-awal').value = p.stok;
        document.getElementById('satuan-ukur').value = p.satuan;
        document.getElementById('stok-minimum').value = p.stokMin;

        // Image loading
        if (p.gambar) {
            this.uploadedImageBase64 = p.gambar;
            document.getElementById('img-preview').src = p.gambar;
            document.getElementById('preview-filename').innerText = "Gambar_Tersimpan.png";
            document.getElementById('preview-filesize').innerText = "Disimpan di database";
            document.getElementById('dropzonePrompt').classList.add('hidden');
            document.getElementById('dropzonePreview').classList.remove('hidden');
        }

        this.currentStep = 1;
        this.updateStepperProgress();
        this.navigateTo('form-view');
    },

    // Confirm and Delete product
    deleteProduct(id, name) {
        if (confirm(`Apakah Anda yakin ingin menghapus "${name}" dari sistem inventaris?`)) {
            this.products = this.products.filter(p => p.id !== id);
            this.saveToStorage();
            this.renderInventoryTable();
            this.showToast("Produk Dihapus", `"${name}" berhasil dikeluarkan dari sistem.`, "warning");
        }
    },

    // Render Data Table in Inventory View
    renderInventoryTable() {
        const query = document.getElementById('inventory-search').value.toLowerCase().trim();
        const categoryFilter = document.getElementById('filter-category').value;
        const stockStatusFilter = document.getElementById('filter-stock-status').value;
        
        const tbody = document.getElementById('inventory-table-body');
        const emptyState = document.getElementById('table-empty-state');
        tbody.innerHTML = '';

        // Filter products
        const filtered = this.products.filter(p => {
            // Search filter
            const matchSearch = p.nama.toLowerCase().includes(query) || p.sku.toLowerCase().includes(query);
            
            // Category filter
            const matchCategory = !categoryFilter || p.kategori === categoryFilter;

            // Stock status filter
            let matchStock = true;
            if (stockStatusFilter === 'kritis') {
                matchStock = Number(p.stok) <= Number(p.stokMin) && Number(p.stok) > 0;
            } else if (stockStatusFilter === 'habis') {
                matchStock = Number(p.stok) === 0;
            } else if (stockStatusFilter === 'aman') {
                matchStock = Number(p.stok) > Number(p.stokMin);
            }

            return matchSearch && matchCategory && matchStock;
        });

        if (filtered.length === 0) {
            emptyState.classList.remove('hidden');
            document.getElementById('inventory-table').classList.add('hidden');
        } else {
            emptyState.classList.add('hidden');
            document.getElementById('inventory-table').classList.remove('hidden');

            filtered.forEach(p => {
                const tr = document.createElement('tr');
                
                // Formulate stock badge status
                let stockBadgeClass = 'status-ok';
                let stockStatusText = 'Aman';
                let stockIcon = 'check-circle';
                if (Number(p.stok) === 0) {
                    stockBadgeClass = 'status-empty';
                    stockStatusText = 'Habis';
                    stockIcon = 'x-circle';
                } else if (Number(p.stok) <= Number(p.stokMin)) {
                    stockBadgeClass = 'status-warn';
                    stockStatusText = 'Kritis';
                    stockIcon = 'warning-circle';
                }

                // Render brand
                const brandDisplay = p.brand === 'Lainnya' ? p.customBrand : p.brand;

                // Render image
                const imageSrc = p.gambar ? p.gambar : 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="%2394a3b8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>';

                // Render NPK Nutrisi chips
                const nText = p.nutrisi.n > 0 ? `<span class="nutrisi-tag n">N:${p.nutrisi.n}%</span>` : '';
                const pText = p.nutrisi.p > 0 ? `<span class="nutrisi-tag p">P:${p.nutrisi.p}%</span>` : '';
                const kText = p.nutrisi.k > 0 ? `<span class="nutrisi-tag k">K:${p.nutrisi.k}%</span>` : '';
                
                const chipsHtml = (nText || pText || kText) 
                    ? `<div class="table-nutrisi-chips">${nText} ${pText} ${kText}</div>`
                    : '<div style="font-size:12px;color:var(--text-muted)">Tanpa NPK</div>';

                // Target plants tags
                const plantsHtml = p.tanaman.map(t => `<span class="tanaman-tag">${t}</span>`).join('');

                tr.innerHTML = `
                    <td>
                        <img src="${imageSrc}" class="table-product-thumb" alt="${p.nama}">
                    </td>
                    <td>
                        <div class="table-product-cell">
                            <div class="table-product-info">
                                <span class="table-product-name">${p.nama}</span>
                                <span class="table-product-sku">${p.sku}</span>
                            </div>
                        </div>
                    </td>
                    <td>
                        <span class="table-badge category">${p.kategori}</span>
                        <div class="table-brand-text">${brandDisplay}</div>
                    </td>
                    <td>
                        <div class="table-stock-status">
                            <span class="table-stock-qty">${p.stok} <span style="font-size:12px;color:var(--text-muted);font-weight:normal">${p.satuan}</span></span>
                            <span class="table-stock-badge ${stockBadgeClass}">
                                <i class="ph-bold ph-${stockIcon}"></i> ${stockStatusText}
                            </span>
                        </div>
                    </td>
                    <td>
                        ${chipsHtml}
                        <div class="table-bentuk-text">Bentuk: ${p.bentuk}</div>
                        <div class="table-tanaman-chips">
                            ${plantsHtml}
                        </div>
                    </td>
                    <td>
                        <div class="table-price-grid">
                            <span class="price-jual-val">${this.formatRupiah(p.hargaJual)}</span>
                            <span class="price-modal-val">Modal: ${this.formatRupiah(p.hargaModal)}</span>
                        </div>
                    </td>
                    <td>
                        <div class="table-actions">
                            <button class="action-btn edit" onclick="app.editProduct('${p.id}')" title="Edit Data">
                                <i class="ph ph-pencil-simple"></i>
                            </button>
                            <button class="action-btn delete" onclick="app.deleteProduct('${p.id}', '${p.nama}')" title="Hapus Produk">
                                <i class="ph ph-trash"></i>
                            </button>
                        </div>
                    </td>
                `;

                tbody.appendChild(tr);
            });
        }
    },

    // Chart.js initialization
    initCharts() {
        const self = this;
        
        // Destruct existing charts to redraw cleanly
        if (this.charts.category) this.charts.category.destroy();
        if (this.charts.stockValue) this.charts.stockValue.destroy();

        const canvasCategory = document.getElementById('categoryChart');
        const canvasStock = document.getElementById('stockValueChart');
        if (!canvasCategory || !canvasStock) return;

        // Compile data for charts
        const categories = ["Organik", "Kimia/Anorganik", "Cair", "Mikroba"];
        const counts = [0, 0, 0, 0];
        const values = [0, 0, 0, 0];

        this.products.forEach(p => {
            const idx = categories.indexOf(p.kategori);
            if (idx !== -1) {
                counts[idx]++;
                values[idx] += (Number(p.stok) * Number(p.hargaModal));
            }
        });

        // Theme variables from DOM styles for axes/text contrast
        const isDark = document.body.classList.contains('dark-mode');
        const textColor = isDark ? '#94a3b8' : '#475569';
        const gridColor = isDark ? '#223049' : '#e2e8f0';

        // 1. Doughnut Chart: Category Distribution
        this.charts.category = new Chart(canvasCategory, {
            type: 'doughnut',
            data: {
                labels: categories,
                datasets: [{
                    data: counts,
                    backgroundColor: [
                        '#10b981', // Organik
                        '#3b82f6', // Kimia
                        '#06b6d4', // Cair
                        '#f59e0b'  // Mikroba
                    ],
                    borderWidth: isDark ? 2 : 1,
                    borderColor: isDark ? '#131b2e' : '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: textColor,
                            font: { family: 'Plus Jakarta Sans', size: 12, weight: 600 }
                        }
                    }
                }
            }
        });

        // 2. Bar Chart: Stock Value per category
        this.charts.stockValue = new Chart(canvasStock, {
            type: 'bar',
            data: {
                labels: categories,
                datasets: [{
                    label: 'Nilai Aset (Rp)',
                    data: values,
                    backgroundColor: 'rgba(16, 185, 129, 0.85)',
                    hoverBackgroundColor: '#10b981',
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11 } }
                    },
                    y: {
                        grid: { color: gridColor },
                        ticks: {
                            color: textColor,
                            font: { family: 'Plus Jakarta Sans', size: 11 },
                            callback: function(value) {
                                return 'Rp ' + value.toLocaleString('id-ID');
                            }
                        }
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return 'Nilai Aset: Rp ' + context.raw.toLocaleString('id-ID');
                            }
                        }
                    }
                }
            }
        });
    },

    // TOAST HELPER
    showToast(title, message, type = 'success') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;

        let icon = 'check-circle';
        if (type === 'warning') icon = 'warning-circle';
        else if (type === 'danger') icon = 'x-circle';
        else if (type === 'info') icon = 'info';

        toast.innerHTML = `
            <i class="ph-bold ph-${icon} toast-icon"></i>
            <div class="toast-content">
                <span class="toast-title">${title}</span>
                <p class="toast-message">${message}</p>
            </div>
            <button class="toast-close" aria-label="Close Toast">
                <i class="ph ph-x"></i>
            </button>
        `;

        container.appendChild(toast);

        // Bind close button
        toast.querySelector('.toast-close').addEventListener('click', () => {
            this.removeToast(toast);
        });

        // Auto remove
        setTimeout(() => {
            this.removeToast(toast);
        }, 4000);
    },

    removeToast(toast) {
        if (toast.parentElement) {
            toast.classList.add('removing');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }
    },

    // FORMATTERS HELPERS
    formatRupiahString(angkaString) {
        let numberString = angkaString.replace(/[^,\d]/g, '').toString();
        let split = numberString.split(',');
        let sisa = split[0].length % 3;
        let rupiah = split[0].substr(0, sisa);
        let ribuan = split[0].substr(sisa).match(/\d{3}/gi);

        if (ribuan) {
            let separator = sisa ? '.' : '';
            rupiah += separator + ribuan.join('.');
        }

        rupiah = split[1] !== undefined ? rupiah + ',' + split[1] : rupiah;
        return rupiah;
    },

    formatRupiah(angka) {
        return 'Rp ' + Number(angka).toLocaleString('id-ID');
    },

    parseRupiah(rupiahString) {
        // Strip everything except numbers
        return parseInt(rupiahString.replace(/[^0-9]/g, ''), 10);
    }
};

// Start the app when HTML DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
