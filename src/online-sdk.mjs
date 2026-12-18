import { getApps, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getDatabase, goOnline, goOffline, ref, onValue, get } from 'firebase/database';

// Use a named app so its authentication persistence is independent of other projects.
const APP_NAME = 'bc-manager-online';

function within(promise, deadline) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Connessione non disponibile: tempo scaduto.')), Math.max(0, deadline - Date.now()));
        Promise.resolve(promise).then(
            value => { clearTimeout(timer); resolve(value); },
            error => { clearTimeout(timer); reject(error); }
        );
    });
}

async function waitForConnection(database, deadline) {
    let stop = () => {};
    try {
        await within(new Promise((resolve, reject) => {
            stop = onValue(ref(database, '.info/connected'), snapshot => {
                if (snapshot.val() === true) resolve();
            }, reject);
        }), deadline);
    } finally {
        stop();
    }
}

export async function testConnection(config) {
    const deadline = Date.now() + 15000;
    const app = getApps().find(item => item.name === APP_NAME) || initializeApp(config, APP_NAME);
    const auth = getAuth(app);
    await within(auth.authStateReady(), deadline);
    const user = auth.currentUser || (await within(signInAnonymously(auth), deadline)).user;
    if (!user.isAnonymous) throw new Error('Identità online non valida.');
    const database = getDatabase(app);
    try {
        goOnline(database);
        await waitForConnection(database, deadline);
        // The rules permit this read only for the authenticated UID.
        // No roster data or user-provided content is uploaded.
        await within(get(ref(database, 'connectionChecks/' + user.uid)), deadline);
        return true;
    } finally {
        // This is a diagnostic only, not an active multiplayer session.
        goOffline(database);
    }
}
