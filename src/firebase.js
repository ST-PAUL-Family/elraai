import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC9Ka8z6oWP6Jz4jLwQ5pPgjOFTVvPJD58",
  authDomain: "my-store-77ed3.firebaseapp.com",
  projectId: "my-store-77ed3",
  storageBucket: "my-store-77ed3.firebasestorage.app",
  messagingSenderId: "868824924160",
  appId: "1:868824924160:web:e8f1f6a7f48ebb216a18e5",
  measurementId: "G-7SRXE367X9"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
