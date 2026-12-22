import React, { useEffect, useState } from "react";
import {
  seedInitialProducts,
  subscribeToProducts,
  addProduct,
  updateProduct,
  deleteProduct
} from "./productService";

function App() {
  const [products, setProducts] = useState([]);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("");
  const [price, setPrice] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let unsubscribe = () => {};
    seedInitialProducts().then(() => {
      unsubscribe = subscribeToProducts((data) => {
        setProducts(data);
      });
    });
    return () => unsubscribe();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!name || price === "") return;
    await addProduct({ name, unit: unit || "وحدة", price });
    setName("");
    setUnit("");
    setPrice("");
  };

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <form onSubmit={handleAdd}>
        <input
          placeholder="اسم الصنف"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          placeholder="الوحدة (كيلو / علبة / كرتونة)"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
        />
        <input
          type="number"
          step="any"
          placeholder="السعر"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <button type="submit">إضافة صنف</button>
      </form>

      <input
        placeholder="بحث عن صنف..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <p>إجمالي الأصناف: {filtered.length}</p>

      <ul>
        {filtered.map((item) => (
          <li key={item.id}>
            {item.name} ({item.unit}) - {item.price}
            <button
              onClick={() => {
                const newPrice = prompt("السعر الجديد:", item.price);
                if (newPrice !== null && newPrice !== "") {
                  updateProduct(item.id, { price: Number(newPrice) });
                }
              }}
            >
              تعديل السعر
            </button>
            <button onClick={() => deleteProduct(item.id)}>حذف</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
