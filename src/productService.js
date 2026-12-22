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
  writeBatch
} from "firebase/firestore";

const productsRef = collection(db, "products");

export const seedInitialProducts = async () => {
  const snapshot = await getDocs(productsRef);
  if (snapshot.empty && initialProducts.length > 0) {
    const chunkSize = 400;
    for (let i = 0; i < initialProducts.length; i += chunkSize) {
      const batch = writeBatch(db);
      const chunk = initialProducts.slice(i, i + chunkSize);
      chunk.forEach((product) => {
        const newDocRef = doc(productsRef);
        batch.set(newDocRef, product);
      });
      await batch.commit();
    }
  }
};

export const subscribeToProducts = (callback) => {
  return onSnapshot(productsRef, (snapshot) => {
    const productsList = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(productsList);
  });
};

export const addProduct = async (productData) => {
  await addDoc(productsRef, {
    ...productData,
    price: Number(productData.price)
  });
};

export const updateProduct = async (id, updatedData) => {
  const productDoc = doc(db, "products", id);
  await updateDoc(productDoc, updatedData);
};

export const deleteProduct = async (id) => {
  const productDoc = doc(db, "products", id);
  await deleteDoc(productDoc);
};
