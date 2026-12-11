// Firebase Firestore session registry (single-device enforcement).
//
// Uses onSnapshot real-time listener — no polling, ~1 read per login, plus
// pushes only when the session doc actually changes. Fits in Firestore's free
// tier (50k reads/day) with huge headroom.
//
// One-time setup:
// 1. Go to https://console.firebase.google.com → Add Project (free).
// 2. Build → Firestore Database → Create database → Start in test mode.
// 3. Project Overview → Web app (</> icon) → register app → copy the config.
// 4. Paste the config into FIREBASE_CONFIG below.
// 5. Back in Firestore → Rules tab → publish:
//      rules_version = '2';
//      service cloud.firestore {
//        match /databases/{database}/documents {
//          match /sessions/{user} { allow read, write: if true; }
//        }
//      }
//    (Open rules — anyone with the project's API key can read/write. Fine
//     for low-value auth; tighten later if needed.)
//
// Install the SDK: `npm install firebase`

import { initializeApp } from "firebase/app";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  onSnapshot,
} from "firebase/firestore";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyADKUnwD42WQDG0Jfr9W3AzhrYtpQ-OHLA",
  authDomain: "bsgenerator-2362d.firebaseapp.com",
  projectId: "bsgenerator-2362d",
  storageBucket: "bsgenerator-2362d.firebasestorage.app",
  messagingSenderId: "526738108977",
  appId: "1:526738108977:web:7aa0a706ab574fa1831b10",
  measurementId: "G-KSXYP20W22"
};

const hasConfig = () =>
  FIREBASE_CONFIG.apiKey && !FIREBASE_CONFIG.apiKey.startsWith("REPLACE");

let _db = null;
function getDb() {
  if (!hasConfig()) return null;
  if (_db) return _db;
  const app = initializeApp(FIREBASE_CONFIG);
  _db = getFirestore(app);
  return _db;
}

const genSid = () =>
  crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now();

const sessionRef = (username) => doc(getDb(), "sessions", username);

// Claim this device as the active session — overwrites any prior sid,
// which invalidates the previous device on its next snapshot push.
export async function claimSession(username) {
  const sid = genSid();
  const db = getDb();
  if (!db) return sid; // enforcement disabled — still return sid so local flow works
  await setDoc(sessionRef(username), { sid, ts: Date.now() });
  return sid;
}

// One-shot verify (used on cold boot when we have a stored sid but no
// subscription yet).
export async function verifySession(username, sid) {
  const db = getDb();
  if (!db) return true;
  const snap = await getDoc(sessionRef(username));
  return snap.exists() && snap.data().sid === sid;
}

// Real-time subscription — invokes onMismatch() whenever the server's sid
// differs from ours (other device logged in, or our entry was deleted).
// Returns an unsubscribe function.
export function subscribeSession(username, sid, onMismatch) {
  const db = getDb();
  if (!db) return () => { };
  return onSnapshot(sessionRef(username), (snap) => {
    const serverSid = snap.exists() ? snap.data().sid : null;
    if (serverSid !== sid) onMismatch();
  });
}

export async function releaseSession(username, sid) {
  const db = getDb();
  if (!db) return;
  const snap = await getDoc(sessionRef(username));
  if (snap.exists() && snap.data().sid === sid) {
    await deleteDoc(sessionRef(username));
  }
}
