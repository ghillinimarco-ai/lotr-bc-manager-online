/* ==========================================================
   LOTR BATTLE COMPANY ROSTER
   AUTOMATIC CODE VALIDATION
   Phase 10 - Step 10.4A
   ========================================================== */

'use strict';

const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

let checked=0;
let failed=0;

function validate(label,callback){

    checked++;

    try{

        callback();

        console.log('[OK] '+label);

    }catch(err){

        failed++;

        console.error('[ERROR] '+label);

        console.error(err.stack||err.message);
    }
}

function walk(directory){

    const result=[];

    for(const entry of fs.readdirSync(directory,{
        withFileTypes:true
    })){

        const file=path.join(directory,entry.name);

        if(entry.isDirectory()){

            result.push(...walk(file));

        }else if(entry.isFile()){

            result.push(file);
        }
    }

    return result;
}

console.log('\n=== JAVASCRIPT VALIDATION ===\n');

const jsFiles=walk('www')
    .filter(file=>file.endsWith('.js'))
    .sort();

if(!jsFiles.length){

    throw new Error('Nessun file JavaScript trovato');
}

for(const file of jsFiles){

    validate(file,()=>{

        const source=fs.readFileSync(file,'utf8');

        new vm.Script(source,{
            filename:file
        });
    });
}

console.log('\n=== INLINE HTML SCRIPTS ===\n');

const htmlFile='www/index.html';

const html=fs.readFileSync(htmlFile,'utf8');

const scripts=html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi
);

let inlineCount=0;

for(const match of scripts){

    const attributes=match[1];

    if(/\bsrc\s*=/i.test(attributes))continue;

    const type=attributes.match(
        /\btype\s*=\s*["']([^"']+)["']/i
    );

    if(type&&
       !/^(text|application)\/javascript$/i.test(type[1])){

        continue;
    }

    inlineCount++;

    const label=htmlFile+
        ' - inline script '+inlineCount;

    validate(label,()=>{

        new vm.Script(match[2],{
            filename:label
        });
    });
}

console.log('\n=== JSON VALIDATION ===\n');

for(const file of [

    'package.json',
    'capacitor.config.json',
    'firebase.json',
    'database.rules.json',
    'www/manifest.webmanifest'

]){

    validate(file,()=>{

        JSON.parse(
            fs.readFileSync(file,'utf8')
        );
    });
}

console.log('\n=== VALIDATION SUMMARY ===\n');

console.log('Checked: '+checked);
console.log('Passed: '+(checked-failed));
console.log('Failed: '+failed);

if(failed>0){

    console.error('\nBUILD BLOCKED: invalid source code');

    process.exitCode=1;

}else{

    console.log('\nALL CODE VALIDATION CHECKS PASSED');
}
