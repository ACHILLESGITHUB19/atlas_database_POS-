const POSApp = (function() {
  const TAX_RATE = 0.10;
  
  let currentOrder = [];
  let orderType = null;
  let currentCategory = 'all';
  let productCatalog = [];
  let isLoading = false;
  
  async function fetchProductsFromDatabase() {
    try {
      if (isLoading) return;
      isLoading = true;
      
      console.log('Fetching products from database...');
      const response = await fetch('/api/products');
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const products = await response.json();
      console.log('Products received:', products);
      
      if (products && Array.isArray(products)) {
        productCatalog = products.map(product => ({
          id: product.id || product._id,
          name: product.name,
          price: product.price,
          category: product.category || 'Uncategorized',
          image: product.image || 'default_food.png',
          stock: product.stock || 100,
          lowStock: (product.stock || 100) < 10
        }));
        console.log(`Loaded ${productCatalog.length} products from database`);
      } else {
        console.log('Using fallback products');
        loadFallbackProducts();
      }
      
    } catch (error) {
      console.error('Error fetching products:', error);
      loadFallbackProducts();
    } finally {
      isLoading = false;
      renderMenu();
    }
  }
  
  function loadFallbackProducts() {
    const fallbackProducts = [
      // Rice Bowl Meals
      { name: 'Korean Spicy Bulgogi (Pork)', price: 158, category: 'Rice', image: 'korean_spicy_bulgogi.png', stock: 100, lowStock: false },
      { name: 'Korean Salt and Pepper (Pork)', price: 158, category: 'Rice', image: 'korean_salt_pepper_pork.png', stock: 100, lowStock: false },
      { name: 'Crispy Pork Lechon Kawali', price: 158, category: 'Rice', image: 'lechon_kawali.png', stock: 100, lowStock: false },
      { name: 'Cream Dory Fish Fillet', price: 138, category: 'Rice', image: 'cream_dory.png', stock: 100, lowStock: false },
      { name: 'Buttered Honey Chicken', price: 128, category: 'Rice', image: 'buttered_honey_chicken.png', stock: 100, lowStock: false },
      { name: 'Buttered Spicy Chicken', price: 128, category: 'Rice', image: 'buttered_spicy_chicken.png', stock: 100, lowStock: false },
      { name: 'Chicken Adobo', price: 128, category: 'Rice', image: 'chicken_adobo.png', stock: 100, lowStock: false },
      { name: 'Pork Shanghai', price: 128, category: 'Rice', image: 'pork_shanghai.png', stock: 100, lowStock: false },

      // Hot Sizzlers
      { name: 'Sizzling Pork Sisig', price: 168, category: 'Sizzling', image: 'pork_sisig.png', stock: 100, lowStock: false },
      { name: 'Sizzling Liempo', price: 168, category: 'Sizzling', image: 'liempo.png', stock: 100, lowStock: false },
      { name: 'Sizzling Porkchop', price: 148, category: 'Sizzling', image: 'porkchop.png', stock: 100, lowStock: false },
      { name: 'Sizzling Fried Chicken', price: 148, category: 'Sizzling', image: 'fried_chicken.png', stock: 100, lowStock: false },

      // Party Tray
      { name: 'Pancit Bihon (S)', price: 300, category: 'Party', image: 'pancit_bihon_small.png', stock: 100, lowStock: false },
      { name: 'Pancit Bihon (M)', price: 500, category: 'Party', image: 'pancit_bihon_medium.png', stock: 100, lowStock: false },
      { name: 'Pancit Bihon (L)', price: 700, category: 'Party', image: 'pancit_bihon_large.png', stock: 100, lowStock: false },
      { name: 'Pancit Canton (S)', price: 300, category: 'Party', image: 'pancit_canton_small.png', stock: 100, lowStock: false },
      { name: 'Pancit Canton (M)', price: 500, category: 'Party', image: 'pancit_canton_medium.png', stock: 100, lowStock: false },
      { name: 'Pancit Canton (L)', price: 700, category: 'Party', image: 'pancit_canton_large.png', stock: 100, lowStock: false },
      { name: 'Spaghetti (S)', price: 400, category: 'Party', image: 'spaghetti_small.png', stock: 100, lowStock: false },
      { name: 'Spaghetti (M)', price: 700, category: 'Party', image: 'spaghetti_medium.png', stock: 100, lowStock: false },
      { name: 'Spaghetti (L)', price: 1000, category: 'Party', image: 'spaghetti_large.png', stock: 100, lowStock: false },

      // Drinks
      { name: 'Cucumber Lemonade (Glass)', price: 38, category: 'Drink', image: 'cucumber_lemonade.png', stock: 100, lowStock: false },
      { name: 'Cucumber Lemonade (Pitcher)', price: 108, category: 'Drink', image: 'cucumber_lemonade_pitcher.png', stock: 100, lowStock: false },
      { name: 'Blue Lemonade (Glass)', price: 38, category: 'Drink', image: 'blue_lemonade.png', stock: 100, lowStock: false },
      { name: 'Blue Lemonade (Pitcher)', price: 108, category: 'Drink', image: 'blue_lemonade_pitcher.png', stock: 100, lowStock: false },
      { name: 'Red Tea (Glass)', price: 38, category: 'Drink', image: 'red_tea.png', stock: 100, lowStock: false },
      { name: 'Soda (Mismo) (coke/royal/sprite)', price: 28, category: 'Drink', image: 'soda_mismo.png', stock: 100, lowStock: false },
      { name: 'Soda 1.5L (coke/coke zero/sprite/royal)', price: 118, category: 'Drink', image: 'soda_1.5liter.png', stock: 100, lowStock: false },

      // Coffee
      { name: 'Cafe Americano Tall', price: 88, category: 'Cafe', image: 'cafe_americano_tall.png', stock: 100, lowStock: false },
      { name: 'Cafe Americano Grande', price: 108, category: 'Cafe', image: 'cafe_americano_grande.png', stock: 100, lowStock: false },
      { name: 'Cafe Latte Tall', price: 108, category: 'Cafe', image: 'cafe_latte_tall.png', stock: 100, lowStock: false },
      { name: 'Cafe Latte Grande', price: 128, category: 'Cafe', image: 'cafe_latte_grande.png', stock: 100, lowStock: false },
      { name: 'Caramel Macchiato Tall', price: 108, category: 'Cafe', image: 'caramel_macchiato_tall.png', stock: 100, lowStock: false },
      { name: 'Caramel Macchiato Grande', price: 128, category: 'Cafe', image: 'caramel_macchiato_grande.png', stock: 100, lowStock: false },

      // Milk Tea
      { name: 'Milk Tea Regular HC', price: 68, category: 'Milk', image: 'Milktea_regular.png', stock: 100, lowStock: false },
      { name: 'Milk Tea Regular MC', price: 88, category: 'Milk', image: 'Milktea_regular_MC.png', stock: 100, lowStock: false },
      { name: 'Matcha Green Tea HC', price: 78, category: 'Milk', image: 'Matcha_greentea_HC.png', stock: 100, lowStock: false },
      { name: 'Matcha Green Tea MC', price: 88, category: 'Milk', image: 'Matcha_greentea_MC.png', stock: 100, lowStock: false },

      // Frappe
      { name: 'Matcha Green Tea HC', price: 108, category: 'Frappe', image: 'Matcha_greentea_HC.png', stock: 100, lowStock: false },
      { name: 'Matcha Green Tea MC', price: 138, category: 'Frappe', image: 'Matcha_greentea_HC.png', stock: 100, lowStock: false },
      { name: 'Cookies & Cream HC', price: 98, category: 'Frappe', image: 'Cookies_&Cream_HC.png', stock: 100, lowStock: false },
      { name: 'Cookies & Cream MC', price: 128, category: 'Frappe', image: 'Cookies_&Cream_HC.png', stock: 100, lowStock: false },
      { name: 'Strawberry & Cream HC', price: 180, category: 'Frappe', image: 'Strawberr_Cream_frappe_HC.png', stock: 100, lowStock: false},
      { name: 'Mango cheese cake HC', price: 180, category: 'Frappe', image: 'Mango_cheesecake_HC.png', stock: 100, lowStock: false},
     
      // Snacks & Appetizer
      { name: 'Cheesy Nachos', price: 88, category: 'Snack & Appetizer', image: 'cheesy_nachos.png', stock: 100, lowStock: false },
      { name: 'Nachos Supreme', price: 108, category: 'Snack & Appetizer', image: 'nachos_supreme.png', stock: 100, lowStock: false },
      { name: 'French fries', price: 58, category: 'Snack & Appetizer', image: 'french_fries.png', stock: 100, lowStock: false },
      { name: 'Clubhouse Sandwich', price: 118, category: 'Snack & Appetizer', image: 'club_house_sandwich.png', stock: 100, lowStock: false },
      { name: 'Fish and Fries', price: 128, category: 'Snack & Appetizer', image: 'fish_fries.png', stock: 100, lowStock: false },
      { name: 'Cheesy Dynamite Lumpia', price: 88, category: 'Snack & Appetizer', image: 'Cheesy_dynamite.png', stock: 100, lowStock: false },
      { name: 'Lumpiang Shanghai', price: 88, category: 'Snack & Appetizer', image: 'lumpiang_shanghai.png', stock: 100, lowStock: false },

      // Budget Meals served with Rice
      { name: 'Fried Chicken', price: 78, category: 'Budget Meals Served with Rice', image: 'fried_chicken_Meal.png', stock: 100, lowStock: false },
      { name: 'Buttered Honey Chicken', price: 78, category: 'Budget Meals Served with Rice', image: 'buttered_honey_chicken.png', stock: 100, lowStock: false },
      { name: 'Buttered Spicy Chicken', price: 78, category: 'Budget Meals Served with Rice', image: 'buttered_spicy_chicken.png', stock: 100, lowStock: false },
      { name: 'Tinapa Rice', price: 108, category: 'Budget Meals Served with Rice', image: 'Tinapa_fried_rice.png', stock: 100, lowStock: false },
      { name: 'Tuyo Pesto', price: 108, category: 'Budget Meals Served with Rice', image: 'Tuyo_pesto.png', stock: 100, lowStock: false },
      { name: 'Fried Rice', price: 128, category: 'Budget Meals Served with Rice', image: 'fried_rice.png', stock: 100, lowStock: false },
      { name: 'Plain Rice', price: 18, category: 'Budget Meals Served with Rice', image: 'plain_rice.png', stock: 100, lowStock: false },

      // Specialties
      { name: 'Sinigang (PORK)', price: 188, category: 'Specialties', image: 'sinigang_pork.png', stock: 100, lowStock: false },
      { name: 'Sinigang (Shrimp)', price: 178, category: 'Specialties', image: 'sinigang_shrimp.png', stock: 100, lowStock: false },
      { name: 'Paknet (Pakbet w/ Bagnet)', price: 188, category: 'Specialties', image: 'paknet.png', stock: 100, lowStock: false },
      { name: 'Buttered Shrimp', price: 108, category: 'Specialties', image: 'buttered_shrimp.png', stock: 100, lowStock: false },
      { name: 'Special Bulalo (good for 2-3 Persons)', price: 128, category: 'Specialties', image: 'Special_Bulalo.png', stock: 100, lowStock: false },
      { name: 'Special Bulalo Buy 1 Take 1 (good for 6-8 Persons)', price: 18, category: 'Specialties', image: 'Special_Bulalo_buy1_take1.png', stock: 100, lowStock: false }
    ];
    
    productCatalog = fallbackProducts;
  }
  
  function renderMenu() {
    const container = document.getElementById('menuContainer');
    if (!container) return;
    
    if (isLoading) {
      container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
          <div class="loading-spinner"></div>
          <p style="color: #666; margin-top: 10px;">Loading products...</p>
        </div>
      `;
      return;
    }
    
    if (productCatalog.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
          <p style="color: #666; margin-bottom: 10px;">No products available</p>
          <button onclick="POSApp.refreshProducts()" class="refresh-btn">
            Refresh Products
          </button>
        </div>
      `;
      return;
    }
    
    container.innerHTML = '';
    
    const filteredProducts = currentCategory === 'all'
      ? productCatalog
      : productCatalog.filter(item => item.category === currentCategory);
    
    if (filteredProducts.length === 0) {
      container.innerHTML = `
        <div style="grid-column: 1/-1; text-align: center; padding: 20px;">
          <p style="color: #666; margin-bottom: 10px;">No items in this category</p>
          <button onclick="POSApp.filterCategory('all')" class="category-link">
            Show All Products
          </button>
        </div>
      `;
      return;
    }
    
    filteredProducts.forEach(product => {
      const productCard = createProductCard(product);
      container.appendChild(productCard);
    });
  }
  
  function createProductCard(product) {
    const productCard = document.createElement('div');
    productCard.className = 'compact-product-card';
    productCard.dataset.productId = product.id;
    productCard.title = product.name;
    
    const isOutOfStock = product.stock <= 0;
    if (isOutOfStock) {
      productCard.classList.add('out-of-stock');
    } else if (product.lowStock) {
      productCard.classList.add('low-stock');
    }
    
    const img = document.createElement('img');
    // FIXED: Use correct image path
    img.src = `/images/${product.image}`;
    img.alt = product.name;
    img.loading = 'lazy';
    img.onerror = function() {
      console.log('Image failed to load:', product.image);
      this.src = '/images/default_food.png';
    };
    
    const infoContainer = document.createElement('div');
    infoContainer.className = 'product-info';
    
    const name = document.createElement('div');
    name.className = 'compact-product-name';
    name.textContent = product.name.length > 30 
      ? product.name.substring(0, 28) + '...' 
      : product.name;
    
    const price = document.createElement('div');
    price.className = 'compact-product-price';
    price.textContent = `₱${product.price.toFixed(2)}`;
    
    const stock = document.createElement('div');
    stock.className = 'compact-product-stock';
    if (isOutOfStock) {
      stock.textContent = 'Out of Stock';
      stock.style.color = '#e74c3c';
      stock.style.fontWeight = 'bold';
    } else if (product.lowStock) {
      stock.textContent = `Low Stock: ${product.stock}`;
      stock.style.color = '#e67e22';
    } else {
      stock.textContent = `In Stock: ${product.stock}`;
      stock.style.color = '#27ae60';
    }
    
    const inCartQty = currentOrder.find(item => item.name === product.name)?.quantity || 0;
    const qtyBadge = document.createElement('div');
    qtyBadge.className = 'cart-qty-badge';
    qtyBadge.textContent = inCartQty;
    if (inCartQty > 0) {
      qtyBadge.style.display = 'flex';
    }
    
    const addBtn = document.createElement('button');
    addBtn.className = 'add-to-cart-btn';
    addBtn.innerHTML = '+';
    addBtn.onclick = (e) => {
      e.stopPropagation();
      addItemToOrder(product);
    };
    addBtn.disabled = isOutOfStock;
    
    infoContainer.appendChild(name);
    infoContainer.appendChild(price);
    infoContainer.appendChild(stock);
    
    productCard.appendChild(img);
    productCard.appendChild(qtyBadge);
    productCard.appendChild(infoContainer);
    productCard.appendChild(addBtn);
    
    productCard.onclick = () => addItemToOrder(product);
    
    return productCard;
  }
  
  function addItemToOrder(product) {
    if (product.stock <= 0) {
      alert(`${product.name} is out of stock!`);
      return;
    }
    
    const existingItem = currentOrder.find(item => item.name === product.name);
    
    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        alert(`Cannot add more ${product.name}. Only ${product.stock} in stock.`);
        return;
      }
      existingItem.quantity++;
    } else {
      currentOrder.push({
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        image: product.image
      });
    }
    
    saveOrderToLocalStorage();
    renderOrder();
    renderMenu();
  }
  
  function removeItemFromOrder(index) {
    if (index >= 0 && index < currentOrder.length) {
      currentOrder.splice(index, 1);
      saveOrderToLocalStorage();
      renderOrder();
      renderMenu();
    }
  }
  
  function adjustOrderQuantity(index, delta) {
    if (index >= 0 && index < currentOrder.length) {
      const item = currentOrder[index];
      const newQuantity = item.quantity + delta;
      
      if (newQuantity <= 0) {
        removeItemFromOrder(index);
      } else {
        const product = productCatalog.find(p => p.name === item.name);
        if (product && newQuantity > product.stock) {
          alert(`Cannot add more ${item.name}. Only ${product.stock} in stock.`);
          return;
        }
        item.quantity = newQuantity;
        saveOrderToLocalStorage();
        renderOrder();
        renderMenu();
      }
    }
  }
  
  function renderOrder() {
    const list = document.getElementById('productlist');
    const subtotalEl = document.getElementById('subtotal');
    const taxEl = document.getElementById('tax');
    const totalEl = document.getElementById('totals');
    const orderTypeDisplay = document.getElementById('orderTypeDisplay');
    
    if (!list || !subtotalEl || !taxEl || !totalEl) return;
    
    list.innerHTML = '';
    
    if (currentOrder.length === 0) {
      list.innerHTML = `
        <li style="text-align: center; color: #999; padding: 20px;">
          No items in order
        </li>
      `;
      subtotalEl.textContent = '0.00';
      taxEl.textContent = '0.00';
      totalEl.textContent = '0.00';
      updateOrderTypeDisplay();
      return;
    }
    
    let subtotal = 0;
    
    currentOrder.forEach((item, index) => {
      const itemTotal = item.price * item.quantity;
      subtotal += itemTotal;
      
      const li = document.createElement('li');
      li.className = 'order-item';
      li.innerHTML = `
        <div class="order-item-content">
          <div class="order-item-header">
            <span class="order-item-name">${item.name}</span>
            <button onclick="POSApp.removeItemFromOrder(${index})" class="remove-btn">×</button>
          </div>
          <div class="order-item-footer">
            <div class="quantity-controls">
              <button onclick="POSApp.adjustOrderQuantity(${index}, -1)" class="qty-btn">-</button>
              <span class="quantity">${item.quantity}</span>
              <button onclick="POSApp.adjustOrderQuantity(${index}, 1)" class="qty-btn">+</button>
            </div>
            <span class="order-item-price">₱${itemTotal.toFixed(2)}</span>
          </div>
        </div>
      `;
      list.appendChild(li);
    });
    
    const tax = subtotal * TAX_RATE;
    const total = subtotal + tax;
    
    subtotalEl.textContent = subtotal.toFixed(2);
    taxEl.textContent = tax.toFixed(2);
    totalEl.textContent = total.toFixed(2);
    
    updateOrderTypeDisplay();
  }
  
  function updateOrderTypeDisplay() {
    const display = document.getElementById("orderTypeDisplay");
    if (display) {
      display.textContent = orderType || "Not Selected";
    }
  }
  
  async function processPayment() {
    if (!currentOrder.length) {
      alert('Please add items to order first!');
      return;
    }
    
    if (!orderType) {
      alert('Please select order type (Dine In or Take Out)!');
      return;
    }
    
    const orderItems = currentOrder.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      image: item.image
    }));
    
    const subtotal = currentOrder.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const tax = parseFloat((subtotal * TAX_RATE).toFixed(2));
    const total = parseFloat((subtotal + tax).toFixed(2));
    
    const orderData = {
      items: orderItems,
      subtotal: subtotal,
      tax: tax,
      total: total,
      type: orderType,
      paymentMethod: "cash",
      customer: {
        name: "Guest",
        phone: "N/A"
      }
    };
    
    const payBtn = document.querySelector('.pay-btn');
    const originalText = payBtn.innerHTML;
    payBtn.disabled = true;
    payBtn.innerHTML = 'Processing...';
    
    try {
      console.log('Sending order:', orderData);
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData)
      });
      
      const result = await response.json();
      console.log('Order response:', result);
      
      payBtn.disabled = false;
      payBtn.innerHTML = originalText;
      
      if (result.success) {
        const printNow = confirm('Order submitted successfully! Print receipt?');
        if (printNow) {
          printReceipt();
        }
        
        clearCurrentOrder();
        fetchProductsFromDatabase();
        
      } else {
        alert('Order failed: ' + result.message);
      }
      
    } catch (error) {
      console.error('Payment error:', error);
      payBtn.disabled = false;
      payBtn.innerHTML = originalText;
      alert('Error processing payment. Please try again.');
    }
  }
  
  function printReceipt() {
    if (!currentOrder.length) {
      alert('No items in order!');
      return;
    }
    
    if (!orderType) {
      alert('Please select order type!');
      return;
    }
  
    let subtotal = 0;
    const itemsHtml = currentOrder.map(item => {
      const itemTotal = item.price * item.quantity;
      subtotal += itemTotal;
      const name = item.name.length > 24 
        ? `${item.name.substring(0, 22)}...` 
        : item.name;
      
      return `
        <tr>
          <td style="text-align: left; padding: 2px 0; font-size: 10px;">${name}</td>
          <td style="text-align: center; padding: 2px 0; font-size: 10px; font-weight: bold;">x${item.quantity}</td>
          <td style="text-align: right; padding: 2px 0; font-size: 10px;">₱${itemTotal.toFixed(2)}</td>
        </tr>
      `;
    }).join('');
  
    const tax = parseFloat((subtotal * TAX_RATE).toFixed(2));
    const total = parseFloat((subtotal + tax).toFixed(2));
  
    const receiptId = 'RCPT' + Date.now().toString().slice(-6);
    
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    const timeStr = now.toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  
    const printWindow = window.open('', '_blank', 'width=350,height=600');
    
    if (!printWindow) {
      alert('Popup blocked! Please allow popups to print receipt.');
      return;
    }
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt</title>
        <meta charset="UTF-8">
        <style>
          body {
            font-family: 'Courier New', monospace;
            font-size: 10px;
            margin: 0;
            padding: 10px;
            width: 80mm;
          }
          
          .header {
            text-align: center;
            margin-bottom: 10px;
          }
          
          .shop-name {
            font-size: 11px;
            font-weight: bold;
            margin: 5px 0;
          }
          
          .separator {
            border-top: 1px dashed #000;
            margin: 5px 0;
          }
          
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 10px 0;
          }
          
          td {
            padding: 2px 0;
          }
          
          .totals {
            margin-top: 10px;
          }
          
          .total-row {
            display: flex;
            justify-content: space-between;
            margin: 3px 0;
          }
          
          .grand-total {
            display: flex;
            justify-content: space-between;
            margin: 5px 0;
            padding-top: 5px;
            border-top: 2px solid #000;
            font-size: 11px;
            font-weight: bold;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="shop-name">G'RAY COUNTRYSIDE CAFE</div>
          <div>Est. 2018</div>
          <div>Contact: 0997-4600154</div>
          <div class="separator"></div>
        </div>
        
        <div style="text-align: center;">
          <div style="font-weight: bold;">ORDER RECEIPT</div>
          <div>Type: ${orderType}</div>
          <div>${dateStr} ${timeStr}</div>
          <div>ID: ${receiptId}</div>
          <div class="separator"></div>
        </div>
        
        <table>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
        
        <div class="separator"></div>
        
        <div class="totals">
          <div class="total-row">
            <span>Subtotal:</span>
            <span>₱${subtotal.toFixed(2)}</span>
          </div>
          <div class="total-row">
            <span>Tax (10%):</span>
            <span>₱${tax.toFixed(2)}</span>
          </div>
          <div class="grand-total">
            <span>TOTAL:</span>
            <span>₱${total.toFixed(2)}</span>
          </div>
        </div>
        
        <div class="separator"></div>
        
        <div style="text-align: center; margin-top: 10px; font-size: 9px;">
          <div>Thank you for your order!</div>
          <div>Please come again</div>
          <div>*** For school purposes only ***</div>
        </div>
        
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
              setTimeout(function() {
                window.close();
              }, 1000);
            }, 300);
          };
        <\/script>
      </body>
      </html>
    `);
    
    printWindow.document.close();
  }
  
  function saveOrderToLocalStorage() {
    try {
      const orderData = {
        items: currentOrder,
        orderType: orderType,
        timestamp: new Date().toISOString()
      };
      localStorage.setItem('posCurrentOrder', JSON.stringify(orderData));
    } catch (e) {
      console.warn('Could not save to localStorage');
    }
  }
  
  function loadOrderFromLocalStorage() {
    try {
      const saved = localStorage.getItem('posCurrentOrder');
      if (saved) {
        const orderData = JSON.parse(saved);
        currentOrder = orderData.items || [];
        orderType = orderData.orderType || null;
      }
    } catch (e) {
      currentOrder = [];
      orderType = null;
    }
  }
  
  function clearCurrentOrder() {
    currentOrder = [];
    orderType = null;
    saveOrderToLocalStorage();
    renderOrder();
  }
  
  function initCategoryButtons() {
    const buttons = document.querySelectorAll('.category-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', function() {
        const category = this.getAttribute('data-category');
        filterCategory(category);
      });
    });
  }
  
  function filterCategory(category) {
    currentCategory = category;
    
    document.querySelectorAll('.category-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    
    const activeBtn = document.querySelector(`[data-category="${category}"]`);
    if (activeBtn) activeBtn.classList.add('active');
    
    renderMenu();
  }
  
  function searchFood(value) {
    const searchTerm = value.toLowerCase().trim();
    
    document.querySelectorAll('.compact-product-card').forEach(card => {
      const itemText = card.textContent.toLowerCase();
      card.style.display = itemText.includes(searchTerm) ? '' : 'none';
    });
  }
  
  function setDineIn() {
    orderType = "Dine In";
    updateOrderTypeDisplay();
  }
  
  function setTakeout() {
    orderType = "Take Out";
    updateOrderTypeDisplay();
  }
  
  async function init() {
    console.log('Initializing POS App...');
    loadOrderFromLocalStorage();
    initCategoryButtons();
    renderOrder();
    await fetchProductsFromDatabase();
    setInterval(fetchProductsFromDatabase, 60000);
  }
  
  return {
    init,
    refreshProducts: fetchProductsFromDatabase,
    addItemToOrder,
    removeItemFromOrder,
    adjustOrderQuantity,
    clearCurrentOrder,
    setDineIn,
    setTakeout,
    processPayment,
    filterCategory,
    searchFood,
    printReceipt
  };
})();

document.addEventListener("DOMContentLoaded", () => {
  const style = document.createElement('style');
  style.textContent = `
    .out-of-stock {
      opacity: 0.6;
    }
    
    .out-of-stock .add-to-cart-btn {
      background-color: #95a5a6;
      cursor: not-allowed;
    }
    
    .low-stock {
      border: 2px solid #e67e22;
    }
    
    .cart-qty-badge {
      position: absolute;
      top: -8px;
      right: -8px;
      background-color: #e74c3c;
      color: white;
      border-radius: 50%;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: bold;
    }
    
    .loading-spinner {
      border: 3px solid #f3f3f3;
      border-top: 3px solid #3498db;
      border-radius: 50%;
      width: 30px;
      height: 30px;
      animation: spin 1s linear infinite;
      margin: 0 auto 10px;
    }
    
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(style);
  
  POSApp.init();
});

window.POSApp = POSApp;