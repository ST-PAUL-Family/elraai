import { db } from "./firebase";
import { initialProducts } from "./initialProducts";
import {
  collection,
  getDocs,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
  serverTimestamp,
  query,
  orderBy
} from "firebase/firestore";

const productsRef = collection(db, "products");
const ordersRef = collection(db, "orders");
const companiesRef = collection(db, "companies");

export const initializeDatabase = async () => {
  try {
    // 1. Clean duplicates & seed initial products
    const prodSnap = await getDocs(productsRef);
    if (prodSnap.empty) {
      const batch = writeBatch(db);
      initialProducts.forEach((p) => {
        const ref = doc(productsRef);
        batch.set(ref, {
          ...p,
          prices: { link_01: p.price },
          createdAt: serverTimestamp()
        });
      });
      await batch.commit();
    } else {
      // Remove duplicate names if any exist
      const seen = new Set();
      const batch = writeBatch(db);
      let hasDupes = false;
      prodSnap.docs.forEach((d) => {
        const data = d.data();
        const key = `${data.name}_${data.unit || ""}`;
        if (seen.has(key)) {
          batch.delete(d.ref);
          hasDupes = true;
        } else {
          seen.add(key);
        }
      });
      if (hasDupes) {
        await batch.commit();
      }
    }

    // 2. Seed default company if empty
    const compSnap = await getDocs(companiesRef);
    if (compSnap.empty) {
      await addDoc(companiesRef, {
        code: "link_01",
        name: "مجموعة لينك - الفرع الرئيسي",
        createdAt: serverTimestamp()
      });
    }
  } catch (err) {
    console.error("Database init error:", err);
  }
};

export const subscribeProducts = (callback) => {
  return onSnapshot(productsRef, (snap) => {
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...d.data()
    }));
    callback(list);
  });
};

export const addNewProduct = async (product, companyCode) => {
  await addDoc(productsRef, {
    code: product.code || "EG-574612343-0009",
    name: product.name,
    unit: product.unit || "كيلو",
    tax: Number(product.tax || 0),
    price: Number(product.price || 0),
    prices: { [companyCode]: Number(product.price || 0) },
    createdAt: serverTimestamp()
  });
};

export const updateCompanyProductPrice = async (productId, companyCode, newPrice, currentPrices = {}) => {
  const ref = doc(db, "products", productId);
  await updateDoc(ref, {
    price: Number(newPrice),
    prices: {
      ...currentPrices,
      [companyCode]: Number(newPrice)
    }
  });
};

export const deleteProductById = async (productId) => {
  await deleteDoc(doc(db, "products", productId));
};

export const subscribeCompanies = (callback) => {
  return onSnapshot(companiesRef, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(list);
  });
};

export const addCompany = async (code, name) => {
  await addDoc(companiesRef, {
    code,
    name: name || code,
    createdAt: serverTimestamp()
  });
};

export const subscribeOrders = (callback) => {
  const q = query(ordersRef, orderBy("createdAt", "desc"));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(list);
  });
};

export const saveOrder = async (orderData) => {
  await addDoc(ordersRef, {
    ...orderData,
    createdAt: serverTimestamp()
  });
};

export const deleteOrder = async (orderId) => {
  await deleteDoc(doc(db, "orders", orderId));
};
