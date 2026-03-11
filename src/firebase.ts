// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Firebase configuration is loaded from Vite environment variables (VITE_...)
// (The default .env file in this project uses placeholder values.)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "",
};

// Validates that required configuration values are present and not placeholder values.
export const isFirebaseConfigValid =
  Boolean(firebaseConfig.apiKey) &&
  firebaseConfig.apiKey !== "your_api_key_here" &&
  Boolean(firebaseConfig.projectId) &&
  firebaseConfig.projectId !== "your_project_id" &&
  Boolean(firebaseConfig.appId) &&
  firebaseConfig.appId !== "your_app_id";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export { auth };