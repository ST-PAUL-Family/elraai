import React, { useState, useEffect } from "react";
import {
  initializeDatabase,
  subscribeProducts,
  addNewProduct,
  updateCompanyProductPrice,
  deleteProductById,
  subscribeCompanies,
  addCompany,
  subscribeOrders,
  saveOrder,
  deleteOrder
} from "./productService";
import { Plus, Trash2, FileText, Download, CheckCircle } from "lucide-react";

function App() {
  const [activeTab, setActiveTab] = useState("prices");
  const [products, setProducts] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [orders, setOrders] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState("link_01");
  const [searchTerm, setSearchTerm] = useState("");
  const [toast, setToast] = useState("");
  const [loading, setLoading] = useState(true);

  // Add Product Form State
  const [newCode, setNewCode] = useState("EG-574612343-0009");
  const [newName, setNewName] = useState("");
  const [newUnit, setNewUnit] = useState("");
  const [newTax, setNewTax] = useState("0");
  const [newPrice, setNewPrice] = useState("");

  // Daily Order Form State
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split("T")[0]);
  const [orderNumber, setOrderNumber] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [orderQty, setOrderQty] = useState(1);
  const [cartItems, setCartItems] = useState([]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  useEffect(() => {
    initializeDatabase().then(() => {
      const unsubProd = subscribeProducts((data) => {
        setProducts(data);
        setLoading(false);
      });
      const unsubComp = subscribeCompanies((data) => {
        setCompanies(data);
        if (data.length > 0 && !data.find((c) => c.code === selectedCompany)) {
          setSelectedCompany(data[0].code);
        }
      });
      const unsubOrders = subscribeOrders((data) => {
        setOrders(data);
      });

      return () => {
        unsubProd();
        unsubComp();
        unsubOrders();
      };
    });
  }, []);

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return alert("اكتب اسم الصنف الجديد");
    await addNewProduct(
      {
        code: newCode,
        name: newName.trim(),
        unit: newUnit.trim() || "كيلو",
        tax: Number(newTax),
        price: Number(newPrice || 0)
      },
      selectedCompany
    );
    setNewName("");
    setNewUnit("");
    setNewPrice("");
    showToast("تم إضافة الصنف وحفظه في Firebase ✓");
  };

  const handlePriceBlur = async (product, value) => {
    const numericVal = Number(value);
    const currentCompanyPrice = product.prices?.[selectedCompany] ?? product.price ?? 0;
    if (numericVal === currentCompanyPrice) return;
    await updateCompanyProductPrice(product.id, selectedCompany, numericVal, product.prices || {});
    showToast(`تم تحديث سعر "${product.name}" إلى ${numericVal} ج.م ✓`);
  };

  const handleAddCompany = async () => {
    const code = prompt("اكتب كود الشركة الجديدة (مثال: link_02):");
    if (!code || !code.trim()) return;
    const name = prompt("اكتب اسم الشركة (اختياري):") || code.trim();
    await addCompany(code.trim(), name.trim());
    setSelectedCompany(code.trim());
    showToast(`تم إضافة الشركة ${code.trim()} ✓`);
  };

  // Cart & Order functions
  const handleAddToCart = () => {
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) return alert("اختر الصنف أولاً");
    const unitPrice = prod.prices?.[selectedCompany] ?? prod.price ?? 0;
    const subtotal = unitPrice * Number(orderQty);
    const taxAmount = subtotal * ((prod.tax || 0) / 100);
    setCartItems([
      ...cartItems,
      {
        productId: prod.id,
        code: prod.code || "EG-574612343-0009",
        name: prod.name,
        unit: prod.unit,
        qty: Number(orderQty),
        unitPrice,
        tax: prod.tax || 0,
        total: subtotal + taxAmount
      }
    ]);
    setOrderQty(1);
  };

  const handleSaveOrder = async () => {
    if (cartItems.length === 0) return alert("أضف أصناف للإذن أولاً");
    const grandTotal = cartItems.reduce((acc, item) => acc + item.total, 0);
    await saveOrder({
      orderNumber: orderNumber || `ORD-${Date.now().toString().slice(-5)}`,
      date: orderDate,
      company: selectedCompany,
      items: cartItems,
      grandTotal
    });
    setCartItems([]);
    setOrderNumber("");
    showToast("تم حفظ الإذن في سجل Firebase بنجاح ✓");
  };

  const exportCSV = () => {
    const headers = ["رقم الإذن", "التاريخ", "الشركة", "عدد الأصناف", "الإجمالي"];
    const rows = orders.map((o) => [
      o.orderNumber,
      o.date,
      o.company,
      o.items?.length || 0,
      o.grandTotal?.toFixed(2)
    ]);
    const csvContent = "data:text/csv;charset=utf-8,﻿" + [headers, ...rows].map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `portal_report_${selectedCompany}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      {/* Top Navbar */}
      <header className="top-navbar">
        <div className="brand-section">
          <div className="brand-title">📦 نظام التوريدات الذكي</div>
          <span className="brand-badge">مجموعة لينك</span>
        </div>

        <nav className="nav-tabs">
          <button
            className={`nav-tab ${activeTab === "order" ? "active" : ""}`}
            onClick={() => setActiveTab("order")}
          >
            1. إدخال إذن يومي
          </button>
          <button
            className={`nav-tab ${activeTab === "reports" ? "active" : ""}`}
            onClick={() => setActiveTab("reports")}
          >
            2. التقارير والبورتال
          </button>
          <button
            className={`nav-tab ${activeTab === "prices" ? "active" : ""}`}
            onClick={() => setActiveTab("prices")}
          >
            3. أسعار الشركات
          </button>
          <button
            className={`nav-tab ${activeTab === "log" ? "active" : ""}`}
            onClick={() => setActiveTab("log")}
          >
            4. سجل الأذون
          </button>
        </nav>
      </header>

      <main className="main-container">
        {/* TAB 3: COMPANY PRICES */}
        {activeTab === "prices" && (
          <div className="card-panel">
            <div className="panel-header">
              <div className="panel-title">
                <h2>💰 إدارة أسعار الأصناف لكل شركة</h2>
                <p>أي تعديل في السعر هنا يتحفظ فوراً في Firebase ويسمع في الأذون الجديدة للشركة المختارة</p>
              </div>

              <div className="toolbar-controls">
                <div className="company-select-box">
                  <span>قائمة أسعار:</span>
                  <select
                    value={selectedCompany}
                    onChange={(e) => setSelectedCompany(e.target.value)}
                  >
                    {companies.length === 0 && <option value="link_01">link_01</option>}
                    {companies.map((c) => (
                      <option key={c.id} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleAddCompany}
                    title="إضافة شركة جديدة"
                    style={{
                      background: "#059669",
                      color: "white",
                      border: "none",
                      borderRadius: "6px",
                      padding: "2px 8px",
                      cursor: "pointer",
                      fontWeight: "bold"
                    }}
                  >
                    +
                  </button>
                </div>

                <input
                  type="text"
                  className="search-input"
                  placeholder="بحث في الأصناف..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Add New Product Form */}
            <form className="add-form-box" onSubmit={handleAddProduct}>
              <div className="form-group">
                <label>كود الصنف (EGS)</label>
                <input
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>اسم الصنف</label>
                <input
                  type="text"
                  placeholder="اسم الصنف الجديد"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>الوحدة</label>
                <input
                  type="text"
                  placeholder="كيلو / كرتونة"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>الضريبة %</label>
                <select value={newTax} onChange={(e) => setNewTax(e.target.value)}>
                  <option value="0">0% (غذائي/معفى)</option>
                  <option value="14">14% (قيمة مضافة)</option>
                </select>
              </div>
              <button type="submit" className="btn-dark">
                <Plus size={16} /> إضافة صنف جديد
              </button>
            </form>

            {/* Products Table */}
            {loading ? (
              <p style={{ textAlign: "center", padding: "30px" }}>جاري تحميل الأصناف من Firebase...</p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>الكود</th>
                      <th>اسم الصنف</th>
                      <th>الوحدة</th>
                      <th>الضريبة</th>
                      <th>السعر للشركة المختارة</th>
                      <th>حذف</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((product) => {
                      const currentPrice =
                        product.prices?.[selectedCompany] ?? product.price ?? 0;
                      return (
                        <tr key={product.id}>
                          <td className="code-cell">{product.code || "EG-574612343-0009"}</td>
                          <td className="name-cell">{product.name}</td>
                          <td>{product.unit}</td>
                          <td>{product.tax ?? 0}%</td>
                          <td>
                            <input
                              type="number"
                              step="0.01"
                              className="price-input"
                              defaultValue={currentPrice}
                              key={`${product.id}_${selectedCompany}_${currentPrice}`}
                              onBlur={(e) => handlePriceBlur(product, e.target.value)}
                            />
                          </td>
                          <td>
                            <button
                              className="btn-del-icon"
                              onClick={() => {
                                if (window.confirm(`حذف "${product.name}" نهائياً؟`)) {
                                  deleteProductById(product.id);
                                }
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: DAILY ORDER */}
        {activeTab === "order" && (
          <div className="card-panel">
            <div className="panel-header">
              <div className="panel-title">
                <h2>📝 إدخال إذن توريد يومي</h2>
                <p>الأسعار تُسحب تلقائياً من قائمة أسعار الشركة المختارة ({selectedCompany})</p>
              </div>
              <div className="company-select-box">
                <span>الشركة:</span>
                <select
                  value={selectedCompany}
                  onChange={(e) => setSelectedCompany(e.target.value)}
                >
                  {companies.length === 0 && <option value="link_01">link_01</option>}
                  {companies.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="add-form-box" style={{ gridTemplateColumns: "1fr 1fr 2fr 1fr auto" }}>
              <div className="form-group">
                <label>رقم الإذن</label>
                <input
                  type="text"
                  placeholder="تلقائي"
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>التاريخ</label>
                <input
                  type="date"
                  value={orderDate}
                  onChange={(e) => setOrderDate(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>اختر الصنف</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                >
                  <option value="">-- اختر من القائمة ({products.length} صنف) --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.unit}) - {p.prices?.[selectedCompany] ?? p.price} ج.م
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>الكمية</label>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={orderQty}
                  onChange={(e) => setOrderQty(e.target.value)}
                />
              </div>
              <button type="button" className="btn-dark" onClick={handleAddToCart}>
                + إضافة للإذن
              </button>
            </div>

            {cartItems.length > 0 && (
              <div>
                <div className="table-wrapper" style={{ marginBottom: "16px" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>الصنف</th>
                        <th>الوحدة</th>
                        <th>الكمية</th>
                        <th>سعر الوحدة</th>
                        <th>الضريبة</th>
                        <th>الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cartItems.map((item, idx) => (
                        <tr key={idx}>
                          <td className="name-cell">{item.name}</td>
                          <td>{item.unit}</td>
                          <td>{item.qty}</td>
                          <td>{item.unitPrice}</td>
                          <td>{item.tax}%</td>
                          <td style={{ fontWeight: "bold", color: "#059669" }}>
                            {item.total.toFixed(2)} ج.م
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h3>
                    إجمالي الإذن:{" "}
                    <span style={{ color: "#059669" }}>
                      {cartItems.reduce((s, i) => s + i.total, 0).toFixed(2)} ج.م
                    </span>
                  </h3>
                  <button className="btn-green" onClick={handleSaveOrder}>
                    <CheckCircle size={16} style={{ verticalAlign: "middle" }} /> حفظ وترحيل الإذن لـ Firebase
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: REPORTS & PORTAL */}
        {activeTab === "reports" && (
          <div className="card-panel">
            <div className="panel-header">
              <div className="panel-title">
                <h2>📊 التقارير وتصدير البورتال الضريبي</h2>
                <p>ملخص الأذون المسجلة في قاعدة البيانات السحابية</p>
              </div>
              <button className="btn-green" onClick={exportCSV}>
                <Download size={16} style={{ verticalAlign: "middle" }} /> تصدير شيت CSV
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
              <div style={{ background: "#f8fafc", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                <div style={{ color: "#64748b", fontSize: "13px" }}>إجمالي الأصناف المسجلة</div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: "#0f172a" }}>{products.length}</div>
              </div>
              <div style={{ background: "#f8fafc", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                <div style={{ color: "#64748b", fontSize: "13px" }}>عدد الأذون المحفوظة</div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: "#059669" }}>{orders.length}</div>
              </div>
              <div style={{ background: "#f8fafc", padding: "20px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
                <div style={{ color: "#64748b", fontSize: "13px" }}>إجمالي قيمة التوريدات</div>
                <div style={{ fontSize: "28px", fontWeight: "800", color: "#2563eb" }}>
                  {orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0).toFixed(2)} ج.م
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS LOG */}
        {activeTab === "log" && (
          <div className="card-panel">
            <div className="panel-header">
              <div className="panel-title">
                <h2>🗂️ سجل الأذون اليومية</h2>
                <p>جميع الأذون المحفوظة لحظياً في Firebase Firestore</p>
              </div>
            </div>

            {orders.length === 0 ? (
              <p style={{ textAlign: "center", color: "#64748b", padding: "20px" }}>
                لا توجد أذون مسجلة حتى الآن.
              </p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>رقم الإذن</th>
                      <th>التاريخ</th>
                      <th>الشركة</th>
                      <th>الأصناف</th>
                      <th>الإجمالي</th>
                      <th>حذف</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="code-cell">{ord.orderNumber}</td>
                        <td>{ord.date}</td>
                        <td>{ord.company}</td>
                        <td>{ord.items?.length || 0} صنف</td>
                        <td style={{ fontWeight: "bold", color: "#059669" }}>
                          {ord.grandTotal?.toFixed(2)} ج.م
                        </td>
                        <td>
                          <button
                            className="btn-del-icon"
                            onClick={() => deleteOrder(ord.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {toast && <div className="status-toast">{toast}</div>}
    </div>
  );
}

export default App;
