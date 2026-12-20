import { createBackupTransport } from './account-backup.mjs';
import { getApps, initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut, reload, updateProfile, EmailAuthProvider, reauthenticateWithCredential, deleteUser } from 'firebase/auth';

// Keep the personal identity completely separate from the existing anonymous
// multiplayer identity. Never link, delete or sign out the room user here.
export const ACCOUNT_APP_NAME = 'bc-manager-personal-account';
export function normalizeProfileName(value){
    const name=typeof value==='string'?value.trim():'';
    if(name.length<2||name.length>40||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(name))throw Object.assign(new Error('Nome profilo non valido'),{code:'auth/invalid-display-name'});
    return name;
}
export function createAccountAuth(config, api = {getApps, initializeApp, getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut, reload, updateProfile, EmailAuthProvider, reauthenticateWithCredential, deleteUser}, transport = createBackupTransport(config)) {
    const app = api.getApps().find(item => item.name === ACCOUNT_APP_NAME) || api.initializeApp(config, ACCOUNT_APP_NAME);
    const auth = api.getAuth(app);
    auth.languageCode = 'it';
    const view = user => user && !user.isAnonymous ? {uid:user.uid, email: user.email || '', verified: !!user.emailVerified, displayName:user.displayName||''} : null;
    const requireUser = () => {
        if (!auth.currentUser || auth.currentUser.isAnonymous) throw Object.assign(new Error('Account non disponibile'), {code:'auth/no-current-user'});
        return auth.currentUser;
    };
    const requireVerified = uid => {
        const user=requireUser();
        if(user.uid!==uid||!user.emailVerified)throw Object.assign(Error('Identità non verificata'),{code:'auth/profile-unavailable'});
        return user;
    };
    let pending = null;
    function run(action) {
        if (pending) return Promise.reject(Object.assign(new Error('Operazione in corso'), {code:'auth/busy'}));
        pending = Promise.resolve().then(() => auth.authStateReady()).then(action).finally(() => {pending = null;});
        return pending;
    }
    return Object.freeze({
        async ready(){ await auth.authStateReady(); return view(auth.currentUser); },
        subscribe(listener){ return api.onAuthStateChanged(auth, user => listener(view(user))); },
        register(email,password){ return run(async () => {
            if(auth.currentUser) throw Object.assign(new Error('Account già connesso'),{code:'auth/already-signed-in'});
            const {user} = await api.createUserWithEmailAndPassword(auth,email,password);
            let verificationSent = false;
            try { await api.sendEmailVerification(user); verificationSent = true; } catch (_) { /* Account exists; offer resend. */ }
            return {user:view(user), verificationSent};
        }); },
        login(email,password){ return run(async () => {
            if(auth.currentUser) throw Object.assign(new Error('Account già connesso'),{code:'auth/already-signed-in'});
            return view((await api.signInWithEmailAndPassword(auth,email,password)).user);
        }); },
        reset(email){ return run(async () => {
            try { await api.sendPasswordResetEmail(auth,email); }
            catch(error){ if(error.code !== 'auth/user-not-found') throw error; }
        }); },
        verify(){ return run(() => api.sendEmailVerification(requireUser())); },
        refresh(){ return run(async () => { const user=requireUser(); await api.reload(user); return view(auth.currentUser); }); },
        profileName(value,expectedUid){ return run(async () => {
            const user=requireUser();
            if(user.uid!==expectedUid||!user.emailVerified)throw Object.assign(new Error('Identità non verificata'),{code:'auth/profile-unavailable'});
            const displayName=normalizeProfileName(value);
            await api.updateProfile(user,{displayName});
            if(auth.currentUser?.uid!==expectedUid)throw Object.assign(new Error('Identità modificata'),{code:'auth/profile-unavailable'});
            return view(auth.currentUser);
        }); },
        backupRead(uid){return run(async()=>{const result=await transport.read(requireVerified(uid));requireVerified(uid);return result;});},
        backupWrite(uid,payload,revision){return run(async()=>{const result=await transport.write(requireVerified(uid),payload,revision);requireVerified(uid);return result;});},
        deleteAccount(uid,password,beforeClose=()=>{}){return run(async()=>{
            const expected=requireUser();
            if(expected.uid!==uid||!expected.email||typeof password!=='string'||!password)throw Object.assign(Error('Identità non valida'),{code:'auth/invalid-credential'});
            const credential=api.EmailAuthProvider.credential(expected.email,password);
            await api.reauthenticateWithCredential(expected,credential);
            if(requireUser()!==expected||expected.uid!==uid)throw Object.assign(Error('Identità modificata'),{code:'auth/profile-unavailable'});
            // Disable local automation before closing. A server-confirmed terminal
            // marker is mandatory before deleting Auth, even for unverified users.
            await beforeClose();
            if(requireUser()!==expected)throw Object.assign(Error('Identità modificata'),{code:'auth/profile-unavailable'});
            const result=await transport.close(expected);
            if(result?.closed!==true)throw Object.assign(Error('Chiusura non confermata'),{code:'backup/network'});
            try{
                if(requireUser()!==expected)throw Error('Identità modificata');
                await api.deleteUser(expected);
            }catch(_){throw Object.assign(Error('Backup chiuso, cancellazione account da completare'),{code:'auth/delete-incomplete'});}
            return {deleted:true};
        });},
        logout(){ return run(() => api.signOut(auth)); }
    });
}
