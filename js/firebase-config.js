// Firebase client config - safe to expose (security rules protect data)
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

// Initialize Firebase (compat for simpler CDN usage)
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.database();
const analytics = firebase.analytics ? firebase.analytics() : null;
