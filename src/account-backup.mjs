import backup from '../www/js/account-backup.js';
const error=code=>Object.assign(Error(code),{code});
// HTTP requests are not queued offline, and the server rules check the revision.
export function createBackupTransport(config,fetcher=(...args)=>fetch(...args)){
    async function request(user,method,body){
        const url=new URL(config.databaseURL);
        if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!/(^|\.)[a-z0-9-]+\.(firebaseio\.com|firebasedatabase\.app)$/i.test(url.hostname))throw error('backup/config');
        if(!/^[A-Za-z0-9_-]{1,128}$/.test(user.uid))throw error('backup/auth');
        url.pathname='/accountBackups/'+user.uid+'.json';
        url.searchParams.set('auth',await user.getIdToken(true));
        const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
        try{
            const response=await fetcher(url.toString(),{method,body:body===undefined?undefined:JSON.stringify(body),headers:body===undefined?undefined:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
            if(!response.ok)throw error(response.status===401||response.status===403?'backup/denied':'backup/network');
            return backup.parseRemote(await response.json());
        }catch(e){if(e?.code?.startsWith('backup/'))throw e;throw error('backup/network');}
        finally{clearTimeout(timeout);}
    }
    return Object.freeze({
        read:user=>request(user,'GET'),
        close:user=>request(user,'PUT',{closed:true}),
        write(user,payload,revision){
            if(payload!=='')backup.decode(payload);
            if(!Number.isSafeInteger(revision)||revision<0||revision>=2147483647)throw error('backup/invalid');
            return request(user,'PUT',{version:1,revision:revision+1,updatedAt:{'.sv':'timestamp'},payload});
        }
    });
}
