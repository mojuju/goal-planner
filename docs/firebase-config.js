// ===== Goal Planner — accounts settings =====
// 1. Paste your Firebase web app config below (Firebase console → Project settings → General → Your apps → Web app → "Config").
//    It is not a secret: who can read or write data is controlled by firestore.rules.
//    Leave it as null to run the app without accounts.
window.FIREBASE_CONFIG = null;
/* Example:
window.FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "goal-planner-xxxx.firebaseapp.com",
  projectId: "goal-planner-xxxx",
  storageBucket: "goal-planner-xxxx.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
*/

// 2. Sign-in buttons to show, in order. Remove any you haven't set up in Firebase.
window.SIGNIN_METHODS = ['google', 'apple', 'facebook'];

// 3. The email you will sign in with to open the owner dashboard (admin.html). Must match firestore.rules.
window.ADMIN_EMAIL = '';
