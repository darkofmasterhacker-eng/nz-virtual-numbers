import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-app.js";
import { getDatabase, ref, set, get, push, update, onValue, query, orderByChild, limitToLast } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-database.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBNDAkiixAUyOi_AEScb9NKSJ7TiFqc5TA",
  authDomain: "nz-virtual-numbers.firebaseapp.com",
  databaseURL: "https://nz-virtual-numbers-default-rtdb.firebaseio.com",
  projectId: "nz-virtual-numbers",
  storageBucket: "nz-virtual-numbers.firebasestorage.app",
  messagingSenderId: "392034218025",
  appId: "1:392034218025:web:4b9caf8ed4d737c32aec38",
  measurementId: "G-ZH8QRZM45Q"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

export { db, auth, ref, set, get, push, update, onValue, query, orderByChild, limitToLast, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged };
