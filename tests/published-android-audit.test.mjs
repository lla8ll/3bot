// Isolated public release verification. Audit branch only; never merge into routine CI.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const pinned = [
  {
    "repo": "3bot-card",
    "tag": "v1.0.0",
    "id": "dev.threebot.card",
    "code": 1,
    "cert": "c841f845c216ec8eb8539fe77e5a216c01437b51d29232c1f81f8b67d07bb8ac",
    "hosts": [
      "3bot.dev"
    ],
    "apk": {
      "name": "3bot-card-v1.0.0.apk",
      "url": "https://github.com/lla8ll/3bot-card/releases/download/v1.0.0/3bot-card-v1.0.0.apk",
      "bytes": 3815182,
      "sha": "d5936ea7dfa74759140fee9d490e5c6fa7aaa3c899a92ee1c450c133111d5370"
    },
    "aab": {
      "name": "3bot-card-v1.0.0.aab",
      "url": "https://github.com/lla8ll/3bot-card/releases/download/v1.0.0/3bot-card-v1.0.0.aab",
      "bytes": 3896138,
      "sha": "e61b97ba762e64a290ff696af0c547afef7222d40674caa01e34c6376fdc16d9"
    },
    "prior": null
  },
  {
    "repo": "3bot-blog",
    "tag": "v2.17.1",
    "id": "com.threebot.blog",
    "code": 3,
    "cert": "23436473d75eab8ffa68ffb435586f5197b789819b727f0588b18fd7d3aa3bc1",
    "hosts": [
      "blog.3bot.dev",
      "3bot-blog.vercel.app"
    ],
    "apk": {
      "name": "3bot-blog-v2.17.1.apk",
      "url": "https://github.com/lla8ll/3bot-blog/releases/download/v2.17.1/3bot-blog-v2.17.1.apk",
      "bytes": 3827478,
      "sha": "9e009af0e460b55c9a232bdc09234bd77637d8c4dc14a492dff0f517ac8a029d"
    },
    "aab": {
      "name": "3bot-blog-v2.17.1.aab",
      "url": "https://github.com/lla8ll/3bot-blog/releases/download/v2.17.1/3bot-blog-v2.17.1.aab",
      "bytes": 3908680,
      "sha": "419111fae68c8ac2bfd64767532928149bfddd8c83d73ce9d1d7a0f948102356"
    },
    "prior": {
      "tag": "v2.17.0",
      "name": "app-release-signed.apk",
      "url": "https://github.com/lla8ll/3bot-blog/releases/download/v2.17.0/app-release-signed.apk",
      "bytes": 3585814,
      "sha": "0c3c71159f882fead99659638eaab3f26e3b44dd246b761b6124c15191564d9c"
    }
  },
  {
    "repo": "3bot-notes",
    "tag": "v1.1.2",
    "id": "com.threebot.pocketnotes",
    "code": 4,
    "cert": "e222fd71cb0ebd8eb0b794c71e140bcd1192c91a563e270552f6bff64bfc3242",
    "hosts": [
      "notes.3bot.dev",
      "3bot-notes.vercel.app"
    ],
    "apk": {
      "name": "3bot-notes-v1.1.2.apk",
      "url": "https://github.com/lla8ll/3bot-notes/releases/download/v1.1.2/3bot-notes-v1.1.2.apk",
      "bytes": 3634966,
      "sha": "57bf64103c647ab6278c38687abf56900ae73c2467d239ca63ba25445f8724eb"
    },
    "aab": {
      "name": "3bot-notes-v1.1.2.aab",
      "url": "https://github.com/lla8ll/3bot-notes/releases/download/v1.1.2/3bot-notes-v1.1.2.aab",
      "bytes": 3718100,
      "sha": "df768a571e637d68e23c9d07247600f663c57d80e5384005aea663f684302ebc"
    },
    "prior": {
      "tag": "v1.1.1",
      "name": "app-release-signed.apk",
      "url": "https://github.com/lla8ll/3bot-notes/releases/download/v1.1.1/app-release-signed.apk",
      "bytes": 3884822,
      "sha": "2dc76252bf264d06cef6764280d3163ba867503f14a33afa8ed6f4a6ea951412"
    }
  },
  {
    "repo": "hafizati",
    "tag": "v1.0.4",
    "id": "com.threebot.hafizati",
    "code": 5,
    "cert": "c4792f08198d006144b7280ff3249a372cb1dc52ffdd77c83dd1d5bb223b30e2",
    "hosts": [
      "hafizati.3bot.dev",
      "hafizati.vercel.app"
    ],
    "apk": {
      "name": "3bot-clipboard-v1.0.4.apk",
      "url": "https://github.com/lla8ll/hafizati/releases/download/v1.0.4/3bot-clipboard-v1.0.4.apk",
      "bytes": 3716886,
      "sha": "2e285c8fa22602f2ebfb6de8df2d8c682b29acec2a9a9f129a76d64ce8aab1a9"
    },
    "aab": {
      "name": "3bot-clipboard-v1.0.4.aab",
      "url": "https://github.com/lla8ll/hafizati/releases/download/v1.0.4/3bot-clipboard-v1.0.4.aab",
      "bytes": 3799612,
      "sha": "07d07c2d7dfd269ff0c9696a3e09bde5b22f416ccb477b316288fff835264aea"
    },
    "prior": {
      "tag": "v1.0.3",
      "name": "hafizati-1.0.3.apk",
      "url": "https://github.com/lla8ll/hafizati/releases/download/v1.0.3/hafizati-1.0.3.apk",
      "bytes": 3532566,
      "sha": "ff6a3f7cda01e3e339d115c2e130551087b0c536cdb4a69b296b2c6e2544198a"
    }
  },
  {
    "repo": "3bot-salary",
    "tag": "v1.1.1",
    "id": "com.threebot.salary",
    "code": 2,
    "cert": "f947d39a0125141f7c0858e91981ca034a0a4921b9c12a33d3628cf96590034c",
    "hosts": [
      "salary.3bot.dev"
    ],
    "apk": {
      "name": "3bot-budget-v1.1.1.apk",
      "url": "https://github.com/lla8ll/3bot-salary/releases/download/v1.1.1/3bot-budget-v1.1.1.apk",
      "bytes": 3516178,
      "sha": "89b3e64550f9d9ae839270b40d4196b66e1674625188959b13325b0eb553c335"
    },
    "aab": {
      "name": "3bot-budget-v1.1.1.aab",
      "url": "https://github.com/lla8ll/3bot-salary/releases/download/v1.1.1/3bot-budget-v1.1.1.aab",
      "bytes": 3598239,
      "sha": "e723e96924f715dc8d8c3c48cf8701842ec2f9fec2927220fe482d4235cb9b52"
    },
    "prior": {
      "tag": "v1.1.0",
      "name": "3bot-Salary-v1.1.0.apk",
      "url": "https://github.com/lla8ll/3bot-salary/releases/download/v1.1.0/3bot-Salary-v1.1.0.apk",
      "bytes": 3974930,
      "sha": "4a802ef90e20ca3f884fa84c4b88884d165c74e0116f366033957a816799076e"
    }
  },
  {
    "repo": "3bot-family",
    "tag": "v1.0.0",
    "id": "dev.threebot.family",
    "code": 1,
    "cert": "9ef86998df1ead8289fa5296c9fe617bc2612566b496fc3af675258fa380b986",
    "hosts": [
      "3bot.dev"
    ],
    "apk": {
      "name": "3bot-family-v1.0.0.apk",
      "url": "https://github.com/lla8ll/3bot-family/releases/download/v1.0.0/3bot-family-v1.0.0.apk",
      "bytes": 3876626,
      "sha": "c87d10740c4fa780155fe0f000cc6fd3783e12bac4b182d1336dd1bfcc7b1243"
    },
    "aab": {
      "name": "3bot-family-v1.0.0.aab",
      "url": "https://github.com/lla8ll/3bot-family/releases/download/v1.0.0/3bot-family-v1.0.0.aab",
      "bytes": 3959744,
      "sha": "fc793f28e555f0a7c4e752ebaf86ce68cdc436156a5d8bb5fb62d52df3165843"
    },
    "prior": null
  },
  {
    "repo": "3bot-goals",
    "tag": "v1.0.0",
    "id": "dev.threebot.goals",
    "code": 1,
    "cert": "3abbd5b19b22ae7fcfdb310ff69639bf4a92bd53bb30a8108824669a4cd0e01d",
    "hosts": [
      "3bot.dev"
    ],
    "apk": {
      "name": "3bot-goals-v1.0.0.apk",
      "url": "https://github.com/lla8ll/3bot-goals/releases/download/v1.0.0/3bot-goals-v1.0.0.apk",
      "bytes": 3868432,
      "sha": "020c2c188d9a6ff2b0ca6901fb18e974980a84413e1b59c8e05bc74f42cb6d73"
    },
    "aab": {
      "name": "3bot-goals-v1.0.0.aab",
      "url": "https://github.com/lla8ll/3bot-goals/releases/download/v1.0.0/3bot-goals-v1.0.0.aab",
      "bytes": 3951583,
      "sha": "d5e1e9b8b529f778784c5fe4cd0583a9a330e4727813f8077f03dff7c07ac44c"
    },
    "prior": null
  },
  {
    "repo": "3bot-vehicles",
    "tag": "v1.0.0",
    "id": "dev.threebot.vehicles",
    "code": 1,
    "cert": "ac755a6e927e4cbe14d542517dc0d692f041960cfd9413f4e8d76b4345885329",
    "hosts": [
      "3bot.dev"
    ],
    "apk": {
      "name": "3bot-vehicles-v1.0.0.apk",
      "url": "https://github.com/lla8ll/3bot-vehicles/releases/download/v1.0.0/3bot-vehicles-v1.0.0.apk",
      "bytes": 4305473,
      "sha": "039707c0010de159b3b1c66406be678bfda31fb8246c63c21f95a81cd50075e7"
    },
    "aab": {
      "name": "3bot-vehicles-v1.0.0.aab",
      "url": "https://github.com/lla8ll/3bot-vehicles/releases/download/v1.0.0/3bot-vehicles-v1.0.0.aab",
      "bytes": 4420415,
      "sha": "121dbc119912ab87a17371db53f442dc1d4283ca53b3bf8fe84c2c66636a3d29"
    },
    "prior": null
  },
  {
    "repo": "rafeqi",
    "tag": "v2.0.0",
    "id": "com.threebot.rafeqi",
    "code": 3,
    "cert": "6a631c52bbb0023ec6b3210bf4d2d1af848fd2e4e3f05d74cf5a3626a7e4f07f",
    "hosts": [
      "rafeqi.3bot.dev",
      "rafeqi.vercel.app"
    ],
    "apk": {
      "name": "rafeqi-2.0.0.apk",
      "url": "https://github.com/lla8ll/rafeqi/releases/download/v2.0.0/rafeqi-2.0.0.apk",
      "bytes": 3905298,
      "sha": "1f84a92be08c0cdcd6967b48c87ad51ac7e9f1a4ad5b18585a9024284b1ae948"
    },
    "aab": {
      "name": "rafeqi-2.0.0.aab",
      "url": "https://github.com/lla8ll/rafeqi/releases/download/v2.0.0/rafeqi-2.0.0.aab",
      "bytes": 3989095,
      "sha": "56a47707de84a71b87c1d62049ae66083b6f7848c2ebcbff34c64d06e2060be6"
    },
    "prior": null
  },
  {
    "repo": "3bot-player",
    "tag": "v0.1.4",
    "id": "dev.bot3.player",
    "code": 5,
    "cert": "5e801a878cbf41bb19c533f6a976216fc72e1ae9fd16649d41311148d4d5abbb",
    "hosts": [],
    "apk": {
      "name": "3bot-player-v0.1.4.apk",
      "url": "https://github.com/lla8ll/3bot-player/releases/download/v0.1.4/3bot-player-v0.1.4.apk",
      "bytes": 13320630,
      "sha": "1ffd0c106419775076ef5b8d1dadd5114641e3ab772c927b268ea8090f697caa"
    },
    "aab": null,
    "prior": {
      "tag": "v0.1.3",
      "name": "3bot-player-v0.1.3.apk",
      "url": "https://github.com/lla8ll/3bot-player/releases/download/v0.1.3/3bot-player-v0.1.3.apk",
      "bytes": 18187948,
      "sha": "7bcc25c8b314b1e04ae38a87c4a4551f17c8a0c7c32d2916be71e0858b7e7243"
    }
  }
];

const normalize = s => s.replace(/:/g, '').toLowerCase();
const env = {...process.env, LANG:'C', LC_ALL:'C'};
function run(cmd,args) {
  return execFileSync(cmd,args,{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024,env});
}
async function download(asset,path) {
  const response=await fetch(asset.url,{redirect:'follow',signal:AbortSignal.timeout(60000)});
  assert.equal(response.status,200,asset.url);
  const bytes=Buffer.from(await response.arrayBuffer());
  assert.equal(bytes.length,asset.bytes,asset.name+' size');
  const sha=createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha,asset.sha,asset.name+' SHA256');
  writeFileSync(path,bytes);
  return sha;
}
function apkInfo(tools,path) {
  const signed=run(join(tools,'apksigner'),['verify','--verbose','--print-certs',path]);
  assert.match(signed,/Verified using v[23] scheme[^\n]*:\s*true/);
  assert.match(signed,/Number of signers:\s*1/);
  const cert=normalize(signed.match(/certificate SHA-256 digest:\s*([a-f0-9:]+)/i)?.[1]||'');
  assert.match(cert,/^[a-f0-9]{64}$/);
  const badging=run(join(tools,'aapt2'),['dump','badging',path]);
  const m=badging.match(/package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'/);
  assert.ok(m,'APK manifest badging missing');
  return {id:m[1],code:Number(m[2]),version:m[3],cert};
}
const cache=new Map();
async function association(host) {
  if(!cache.has(host))cache.set(host,(async()=>{
    const r=await fetch('https://'+host+'/.well-known/assetlinks.json',{redirect:'error',signal:AbortSignal.timeout(20000)});
    assert.equal(r.status,200,host);
    return r.json();
  })());
  return cache.get(host);
}
test('isolated audit of real published APK and AAB bytes, identities, and prior APK continuity', {timeout:230000}, async()=>{
  const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT||'/usr/local/lib/android/sdk';
  const dirs=readdirSync(join(sdk,'build-tools')).sort((a,b)=>b.localeCompare(a,undefined,{numeric:true}));
  const version=dirs.find(d=>existsSync(join(sdk,'build-tools',d,'apksigner'))&&existsSync(join(sdk,'build-tools',d,'aapt2')));
  assert.ok(version,'Android build tools required; no silent skip');
  const tools=join(sdk,'build-tools',version);
  const root=mkdtempSync(join(tmpdir(),'3bot-published-audit-'));
  const failures=[];
  try {
    const queue=[...pinned];
    async function worker(){
      for(;;){
        const row=queue.shift();
        if(!row)return;
        try{
          const file=join(root,row.repo+'-current.apk');
          await download(row.apk,file);
          const info=apkInfo(tools,file);
          assert.equal(info.id,row.id);
          assert.equal(info.version,row.tag.slice(1));
          assert.equal(info.code,row.code);
          assert.equal(info.cert,row.cert);
          let aabVerified=false;
          if(row.aab){
            const bundle=join(root,row.repo+'.aab');
            await download(row.aab,bundle);
            assert.match(run('jarsigner',['-verify',bundle]),/jar verified\./i);
            const key=run('keytool',['-printcert','-jarfile',bundle]);
            const fingerprint=normalize(key.match(/SHA256:\s*([A-Fa-f0-9:]+)/)?.[1]||'');
            assert.equal(fingerprint,row.cert);
            aabVerified=true;
          }
          for(const host of row.hosts){
            const data=await association(host);
            assert.ok(data.some(a=>a.target?.package_name===row.id&&a.target.sha256_cert_fingerprints?.some(x=>normalize(x)===row.cert)),host+' association');
          }
          let prior='not-applicable';
          let priorCert=null;
          if(row.prior){
            const old=join(root,row.repo+'-prior.apk');
            await download(row.prior,old);
            const oldInfo=apkInfo(tools,old);
            assert.equal(oldInfo.id,row.id);
            assert.equal(oldInfo.version,row.prior.tag.slice(1));
            assert.ok(oldInfo.code<row.code);
            priorCert=oldInfo.cert;
            if(row.repo==='3bot-player'){
              prior=oldInfo.cert===info.cert?'same':'debug-to-durable-transition';
            }else{
              assert.equal(oldInfo.cert,info.cert,'prior signer continuity');
              prior='same';
            }
          }
          console.log('PUBLIC_RELEASE_AUDIT '+JSON.stringify({repo:row.repo,tag:row.tag,apkBytes:row.apk.bytes,sha256:row.apk.sha,package:info.id,version:info.version,code:info.code,cert:info.cert,aabVerified,associations:row.hosts.length,prior,priorCert}));
        }catch(err){
          failures.push(row.repo+': '+String(err.message));
          console.log('PUBLIC_RELEASE_AUDIT_FAIL '+row.repo+': '+String(err.message).slice(0,500));
        }
      }
    }
    await Promise.all([worker(),worker(),worker(),worker()]);
    assert.deepEqual(failures,[]);
  }finally{rmSync(root,{recursive:true,force:true});}
});
