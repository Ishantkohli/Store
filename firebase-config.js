import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile,
    onAuthStateChanged,
    signOut,
    EmailAuthProvider,
    reauthenticateWithCredential,
    updatePassword,
    verifyBeforeUpdateEmail,
    deleteUser
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyDxx2UvSeSQubKjuRr93ARO4IRsL_IQnaU",
    authDomain: "blush-bows.firebaseapp.com",
    projectId: "blush-bows",
    storageBucket: "blush-bows.firebasestorage.app",
    messagingSenderId: "157992136964",
    appId: "1:157992136964:web:d43d2446269e289e4fa051",
    measurementId: "G-MGB7HDT4LE"
};

export function isFirebaseConfigured() {
    return (
        Boolean(firebaseConfig.apiKey) &&
        !firebaseConfig.apiKey.startsWith("YOUR_") &&
        Boolean(firebaseConfig.projectId) &&
        !firebaseConfig.projectId.startsWith("YOUR_")
    );
}

let auth = null;
if (isFirebaseConfigured()) {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
}

export {
    auth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile,
    onAuthStateChanged,
    signOut,
    EmailAuthProvider,
    reauthenticateWithCredential,
    updatePassword,
    verifyBeforeUpdateEmail,
    deleteUser
};
