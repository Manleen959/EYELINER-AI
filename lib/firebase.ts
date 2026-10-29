import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, signInAnonymously, User } from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  limit,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  !firebaseConfig.apiKey.includes("your_firebase")
);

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
 * Sign in anonymously on first visit or fallback to persistent local anonymous ID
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

export interface AnalysisRecord {
  id: string;
  createdAt: string;
  mstLevel: number;
  undertone: string;
  eyeShape: string;
  confidences: {
    mst: number;
    eyeShape: number;
  };
  questionnaire: Record<string, any>;
  recommendation: {
    styleName: string;
    primaryColor: string;
    formulaType: string;
    smudgeResistance: string;
  };
  tryOnStyle: string;
  tryOnColor: string;
  nemotronUsed: boolean;
  agreement: boolean | null;
  appVersion: string;
}

/**
 * Persists an analysis to users/{uid}/analyses/{id} without any photo data
 */
export async function saveLookToVault(
  userId: string,
  record: AnalysisRecord
): Promise<{ success: boolean; id: string; storageType: "firestore" | "local" }> {
  const db = getFirebaseDb();

  if (db) {
    try {
      const docRef = doc(db, "users", userId, "analyses", record.id);
      await setDoc(docRef, record);
      return { success: true, id: record.id, storageType: "firestore" };
    } catch (e) {
      console.warn("Error adding look to Firestore, caching to localStorage:", e);
    }
  }

  if (typeof window !== "undefined") {
    const existing = JSON.parse(localStorage.getItem("eyeliner_saved_looks") || "[]");
    existing.unshift(record);
    localStorage.setItem("eyeliner_saved_looks", JSON.stringify(existing.slice(0, 50)));
    return { success: true, id: record.id, storageType: "local" };
  }

  return { success: false, id: "", storageType: "local" };
}

/**
 * Fetches user analysis history from users/{uid}/analyses
 */
export async function getLookHistory(userId: string): Promise<AnalysisRecord[]> {
  const db = getFirebaseDb();

  if (db) {
    try {
      const analysesCol = collection(db, "users", userId, "analyses");
      const q = query(analysesCol, orderBy("createdAt", "desc"), limit(25));
      const snapshot = await getDocs(q);
      const docs: AnalysisRecord[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as AnalysisRecord;
        docs.push({ ...data, id: d.id });
      });
      if (docs.length > 0) return docs;
    } catch (e) {
      console.warn("Failed fetching from Firestore, falling back to localStorage:", e);
    }
  }

  if (typeof window !== "undefined") {
    const localData = JSON.parse(localStorage.getItem("eyeliner_saved_looks") || "[]");
    return localData;
  }

  return [];
}

/**
 * Deletes all analysis records for the user ("Delete all my data")
 */
export async function deleteAllUserData(userId: string): Promise<boolean> {
  const db = getFirebaseDb();

  if (db) {
    try {
      const analysesCol = collection(db, "users", userId, "analyses");
      const snapshot = await getDocs(analysesCol);
      const deletePromises = snapshot.docs.map((docSnap) => deleteDoc(docSnap.ref));
      await Promise.all(deletePromises);
    } catch (err) {
      console.warn("Error deleting Firestore records:", err);
    }
  }

  if (typeof window !== "undefined") {
    localStorage.removeItem("eyeliner_saved_looks");
  }

  return true;
}
