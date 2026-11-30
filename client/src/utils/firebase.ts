import { env } from "@/lib/env";
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

if (!env.BUN_PUBLIC_FIREBASE_APIKEY) {
  throw new Error(
    "BUN_PUBLIC_FIREBASE_APIKEY is missing. Add it to your .env file.",
  );
}

const firebaseConfig = {
  apiKey: env.BUN_PUBLIC_FIREBASE_APIKEY,
  authDomain: "mini-lovable.firebaseapp.com",
  projectId: "mini-lovable",
  storageBucket: "mini-lovable.firebasestorage.app",
  messagingSenderId: "956435226048",
  appId: "1:956435226048:web:5a2a4c5a6f78b693ce7c25",
  measurementId: "G-Q7FVFD4BMT",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Create Firebase Authentication and Google provider : Use auth and provider with signInWithPopup()
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

export { auth, provider };
