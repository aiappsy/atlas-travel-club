import * as admin from 'firebase-admin';

function getOrInitDefaultApp(): admin.app.App | null {
  const existingDefault = admin.apps.find((a) => a && a.name === '[DEFAULT]');
  if (existingDefault) return existingDefault;

  if (process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
    try {
      return admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'bizmaster-abfed',
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
    } catch (certErr) {
      console.warn('[firebaseAdmin] Cert init failed, falling back to default credentials:', certErr);
    }
  }

  try {
    return admin.initializeApp({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'bizmaster-abfed',
    });
  } catch (err) {
    console.warn('[firebaseAdmin] Default init failed:', err);
    return admin.apps.find(Boolean) || null;
  }
}

const defaultApp = getOrInitDefaultApp();

export const adminDb = defaultApp ? defaultApp.firestore() : null;
export const adminAuth = defaultApp ? defaultApp.auth() : null;
