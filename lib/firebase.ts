import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, signInAnonymously, User } from "firebase/auth";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import { FusedRecommendation } from "./fusion";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Check if credentials exist
const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  !firebaseConfig.apiKey.includes("your_firebase")
);

// Lazy initialization
export function getFirebaseApp() {
  if (!isFirebaseConfigured) return null;
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

export function getFirebaseAuth() {
  const app = getFirebaseApp();
  return app ? getAuth(app) : null;
}

export function getFirebaseDb() {
  const app = getFirebaseApp();
  return app ? getFirestore(app) : null;
}

/**
 * Sign in anonymously or fallback to a persistent local anonymous ID
 */
export async function getOrCreateAnonymousUser(): Promise<{ uid: string; isRemote: boolean }> {
  const auth = getFirebaseAuth();

  if (auth) {
    try {
      if (auth.currentUser) {
        return { uid: auth.currentUser.uid, isRemote: true };
      }
      const cred = await signInAnonymously(auth);
      return { uid: cred.user.uid, isRemote: true };
    } catch (err) {
      console.warn("Firebase Anonymous Auth failed, falling back to local storage ID:", err);
    }
  }

  // Client-side fallback anonymous user ID
  if (typeof window !== "undefined") {
    let localUid = localStorage.getItem("eyeliner_anon_uid");
    if (!localUid) {
      localUid = "anon_" + Math.random().toString(36).substring(2, 12);
      localStorage.setItem("eyeliner_anon_uid", localUid);
    }
    return { uid: localUid, isRemote: false };
  }

  return { uid: "server_anon", isRemote: false };
}

export interface StoredLook {
  id?: string;
  userId: string;
  timestamp: any;
  eyeShape: string;
  primaryStyle: string;
  wingAngle: number;
  confidence: number;
  undertone: string;
  colors: string[];
  hasNemotronOpinion: boolean;
  notes?: string;
}

/**
 * Persists a look to Firestore or local storage
 */
export async function saveLookToVault(
  userId: string,
  result: FusedRecommendation,
  notes?: string
): Promise<{ success: boolean; id: string; storageType: "firestore" | "local" }> {
  const db = getFirebaseDb();

  const lookData: StoredLook = {
    userId,
    timestamp: serverTimestamp(),
    eyeShape: result.eyeShape.shape,
    primaryStyle: result.primaryStyle.name,
    wingAngle: result.primaryStyle.wingAngleDegrees,
    confidence: result.overallConfidence,
    undertone: result.undertone.undertone,
    colors: result.recommendedColors.map((c) => c.name),
    hasNemotronOpinion: Boolean(result.hasSecondOpinion),
    notes: notes || "Analyzed with EyeLiner AI",
  };

  if (db) {
    try {
      const docRef = await addDoc(collection(db, "saved_looks"), lookData);
      return { success: true, id: docRef.id, storageType: "firestore" };
    } catch (e) {
      console.warn("Error adding look to Firestore, caching to localStorage:", e);
    }
  }

  // Local storage fallback
  if (typeof window !== "undefined") {
    const existing = JSON.parse(localStorage.getItem("eyeliner_saved_looks") || "[]");
    const localId = "look_" + Date.now();
    const item = {
      ...lookData,
      id: localId,
      timestamp: new Date().toISOString(),
    };
    existing.unshift(item);
    localStorage.setItem("eyeliner_saved_looks", JSON.stringify(existing.slice(0, 50)));
    return { success: true, id: localId, storageType: "local" };
  }

  return { success: false, id: "", storageType: "local" };
}

/**
 * Fetches user look history
 */
export async function getLookHistory(userId: string): Promise<StoredLook[]> {
  const db = getFirebaseDb();

  if (db) {
    try {
      const q = query(
        collection(db, "saved_looks"),
        where("userId", "==", userId),
        orderBy("timestamp", "desc"),
        limit(20)
      );
      const snapshot = await getDocs(q);
      const docs: StoredLook[] = [];
      snapshot.forEach((doc) => {
        docs.push({ id: doc.id, ...(doc.data() as StoredLook) });
      });
      if (docs.length > 0) return docs;
    } catch (e) {
      console.warn("Failed fetching from Firestore, falling back to localStorage:", e);
    }
  }

  // Fallback to localStorage
  if (typeof window !== "undefined") {
    const localData = JSON.parse(localStorage.getItem("eyeliner_saved_looks") || "[]");
    return localData;
  }

  return [];
}
