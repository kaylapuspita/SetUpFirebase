import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Config milik Anda
const firebaseConfig = {
  apiKey: "AIzaSyDmUOzAJnjQlXyFlGyklYpr50F3GBVsW6Q",
  authDomain: "todoapp-2ead5.firebaseapp.com",
  projectId: "todoapp-2ead5",
  storageBucket: "todoapp-2ead5.firebasestorage.app",
  messagingSenderId: "592522909624",
  appId: "1:592522909624:web:114bf2a224cd87a468e14d",
  measurementId: "G-QGR36GDNZL"
};

// Inisialisasi Firebase
const app = initializeApp(firebaseConfig);

// Ekspor layanan yang dibutuhkan untuk project Todo List
export const auth = getAuth(app);
export const db = getFirestore(app);