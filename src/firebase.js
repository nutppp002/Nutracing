import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDYu7mK22CN55z_h3ogCD_EMqBVyeauEgI",
  authDomain: "ohomotor-6ef76.firebaseapp.com",
  projectId: "ohomotor-6ef76",
  storageBucket: "ohomotor-6ef76.firebasestorage.app",
  messagingSenderId: "253050962670",
  appId: "1:253050962670:web:3df41231c799dd4e2ca9ff",
  measurementId: "G-SX0PLYFX5G"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db };
