// Prepare only when a native build is explicitly requested; does not sign,
// compile or upload APK/AAB/IPA. Three.js web assets are already local.
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const platform=process.argv[2];if(!['android','ios'].includes(platform)){console.log('Kullanım: node scripts/hazirla.js android | ios');process.exit(0);}
const run=(...args)=>{const p=spawnSync('npx',['cap',...args],{stdio:'inherit',shell:process.platform==='win32'});if(p.status!==0)process.exit(p.status||1);};
if(!fs.existsSync(platform))run('add',platform);run('sync',platform);console.log('Yerel proje hazır; imzalama ve mağaza yayını başlatılmadı.');
