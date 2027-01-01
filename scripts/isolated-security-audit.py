# Temporary, credential-free security audit. Do not merge into production.
PINNED = {
  "3bot": "7a269836eea590197901248f5428284aa4a58553",
  "rafeqi": "aa9890e1196a23970fb7adf9b7b73ffe2011a8ba",
  "3bot-blog": "7f99ea58dc2ae28a0397fb713878c0781d1abd94",
  "3bot-notes": "928ac3dcbd1841f85acd113aeba33b9c9c18ae5b",
  "hafizati": "b0f356f6e10ab5d6fa302a53795ff5f40edd2cd7",
  "3bot-salary": "dae6a55e4f8e94bfa32dada45ee968eed853e636",
  "3bot-player": "2c36e40d6b9c42e08bcaf3d2b7cbecaec2fac132",
  "3bot-card": "c1687b080228f5c391e61ef3ab197a8fa612f5ce",
  "3bot-family": "ffd2c2b441d41fb568a69dab9bed699411c42126",
  "3bot-goals": "2023a88b1aee0b0d5dc6a0df4dbf1a177265e266",
  "3bot-vehicles": "9b7a47a2181ae24125fb01a45d6050c5c6d6f26c"
}

import collections
import hashlib
import json
import os
import pathlib
import re
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
import time
import shutil

def emit(kind, **fields):
    print("SECURITY_AUDIT " + json.dumps({"kind": kind, **fields}, sort_keys=True), flush=True)

def run(args, cwd=None, timeout=600, ok=(0,)):
    result = subprocess.run(args, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=timeout, env={**os.environ, "GIT_TERMINAL_PROMPT":"0"})
    if result.returncode not in ok:
        # Never print arbitrary subprocess output; may contain a credential.
        if args[0] in ("gradle","bash"):
            for line in (result.stdout+"\n"+result.stderr).splitlines():
                if re.search(r"Minimum supported Gradle version|Could not find or load main class|No signature of method|Could not get unknown property|Unresolved security inventory configuration|No Maven dependencies resolved|Could not resolve all|SDK location not found|Unsupported class file major version",line):
                    print("GRADLE_DIAGNOSTIC "+re.sub(r"[^A-Za-z0-9 .:_()/-]","?",line)[:220],flush=True)
        raise RuntimeError(f"{args[0]} returned {result.returncode}")
    return result

def checkout(name, root, full=False):
    path = root / name
    args=["git","clone","--quiet","--no-checkout"]
    if not full: args+=["--depth","1","--branch","main"]
    args += ["https://github.com/lla8ll/"+name+".git", str(path)]
    run(args,timeout=180)
    if not full:
        run(["git","fetch","--quiet","--depth","1","origin",PINNED[name]],path,timeout=180)
    run(["git","checkout","--quiet","--detach",PINNED[name]],path)
    assert run(["git","rev-parse","HEAD"],path).stdout.strip() == PINNED[name]
    return path

def npm_audit(path, name, kind="npm", historical_lock=True):
    package=json.loads((path/"package.json").read_text())
    lock=path/"package-lock.json"
    deps=sum(len(package.get(k,{})) for k in ["dependencies","devDependencies","optionalDependencies","peerDependencies"])
    if not lock.exists():
        assert deps == 0, "missing reproducible npm lockfile"
        emit(kind,repo=name,path=str(path.name),status="not-applicable-no-dependencies")
        return
    inventory=json.loads(lock.read_text())
    assert inventory.get("lockfileVersion",0)>=2
    count=len([k for k in inventory.get("packages",{}) if k])
    result=run(["npm","audit","--package-lock-only","--ignore-scripts","--json"],path,timeout=180,ok=(0,1))
    report=json.loads(result.stdout)
    assert not report.get("error") and "metadata" in report and "vulnerabilities" in report, "npm audit did not return a result"
    counts=report["metadata"]["vulnerabilities"]
    assert "total" in counts
    issues=[]
    for package,v in report["vulnerabilities"].items():
        direct=[{"id":str(a.get("source","")),"severity":a.get("severity",""),"range":a.get("range","")} for a in v.get("via",[]) if isinstance(a,dict)]
        fix=v.get("fixAvailable")
        issues.append({"package":package,"severity":v.get("severity"),"direct":v.get("isDirect"),"via":direct,"fix":fix if isinstance(fix,bool) else {k:fix[k] for k in ("name","version","isSemVerMajor") if k in fix} if isinstance(fix,dict) else None})
    emit(kind,repo=name,status="findings" if counts["total"] else "clean",packages=count,counts=counts,issues=issues,historical_lock=historical_lock)

def gitleaks_install(root):
    url="https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz"
    blob=urllib.request.urlopen(url,timeout=60).read()
    assert hashlib.sha256(blob).hexdigest()=="551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb"
    archive=root/"gitleaks.tar.gz"
    archive.write_bytes(blob)
    with tarfile.open(archive) as t:
        entry=next(x for x in t.getmembers() if pathlib.PurePosixPath(x.name).name=="gitleaks" and x.isfile())
        binary=root/"gitleaks"
        binary.write_bytes(t.extractfile(entry).read())
    binary.chmod(0o700)
    return binary

def scan_secrets(path,name,binary,root):
    for mode in ("git","dir"):
        report=root/(name+"-"+mode+".json")
        args=[str(binary),mode,str(path),"--redact=100","--no-banner","--no-color","--log-level","error","--exit-code","13","--report-format","json","--report-path",str(report)]
        if mode=="git": args+=["--log-opts=--all"]
        result=run(args,timeout=240,ok=(0,13))
        if report.exists():
            data=json.loads(report.read_text())
            assert isinstance(data,list)
            assert bool(data)==(result.returncode==13)
        else:
            assert result.returncode==0
            data=[]
        # Only counts and rule identifiers. No matches, files, lines, or raw report artifacts.
        rules=collections.Counter(x.get("RuleID","unknown") for x in data)
        emit("secrets",repo=name,scope=mode,status="review-required" if data else "clean",count=len(data),rules=dict(rules))
        if report.exists(): report.unlink()

def actions_inventory(path,name):
    findings=[]
    versions=[]
    for f in sorted((path/".github/workflows").glob("*")):
        if f.suffix not in (".yml",".yaml"): continue
        content=f.read_text()
        for no,line in enumerate(content.splitlines(),1):
            m=re.match(r"\s*(?:-\s*)?uses:\s*['\"]?([^'\"\s#]+)",line)
            if m:
                val=m.group(1)
                if not val.startswith("./") and not re.search(r"@[0-9a-f]{40}$",val):
                    findings.append({"workflow":f.name,"line":no,"action":val})
            versions+=re.findall(r"@bubblewrap/cli@([0-9]+\.[0-9]+\.[0-9]+)",line)
    emit("actions",repo=name,status="review-required" if findings else "pinned",mutable= findings,bubblewrap=sorted(set(versions)))

def query_osv(coords, name, scope):
    coords=sorted(set(coords))
    assert coords, "empty resolved Maven graph"
    matches=[]
    def post(queries):
        payload=json.dumps({"queries":queries}).encode()
        req=urllib.request.Request("https://api.osv.dev/v1/querybatch",data=payload,headers={"Content-Type":"application/json"})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req,timeout=45) as response:
                    rows=json.load(response)["results"]
                assert len(rows)==len(queries)
                return rows
            except Exception:
                if attempt==2: raise
                time.sleep(2**attempt)
    for start in range(0,len(coords),100):
        group=coords[start:start+100]
        queries=[{"package":{"ecosystem":"Maven","name":g+":"+a},"version":v} for g,a,v in group]
        rows=post(queries)
        for c,q,r in zip(group,queries,rows):
            vulns=r.get("vulns",[])
            while r.get("next_page_token"):
                r=post([{**q,"page_token":r["next_page_token"]}])[0]
                vulns+=r.get("vulns",[])
            ids=sorted(set(x["id"] for x in vulns))
            if ids: matches.append({"coordinate":":".join(c),"advisories":ids})
    emit("maven-osv",repo=name,scope=scope,status="findings" if matches else "clean",coordinates=len(coords),issues=matches)

INIT = r"""
import org.gradle.api.artifacts.component.ModuleComponentIdentifier
import org.gradle.api.artifacts.result.UnresolvedDependencyResult
gradle.projectsEvaluated {
    rootProject.tasks.register('securityResolvedGraph') {
        doLast {
            def count = 0
            def scan = { cfg, scope ->
                def result = cfg.incoming.resolutionResult
                def bad = result.allDependencies.findAll { it instanceof UnresolvedDependencyResult }
                if (!bad.isEmpty()) throw new GradleException("Unresolved security inventory configuration " + cfg.name)
                result.allComponents.each { c ->
                    if (c.id instanceof ModuleComponentIdentifier) {
                        println("SECURITY_MAVEN " + scope + " " + c.id.group + ":" + c.id.module + ":" + c.id.version)
                        count++
                    }
                }
            }
            rootProject.allprojects.each { p ->
                def cp = p.buildscript.configurations.findByName('classpath')
                if(cp != null && cp.canBeResolved) scan(cp, 'build-classpath')
                p.configurations.findAll { c ->
                    c.canBeResolved && (c.name ==~ /(?i).*(runtimeclasspath|compileclasspath|annotationprocessorclasspath|ksp.*classpath)$/)
                }.each { c -> scan(c, c.name.equalsIgnoreCase('releaseRuntimeClasspath') ? 'release-runtime' : 'other-configurations') }
            }
            if (count == 0) throw new GradleException("No Maven dependencies resolved")
        }
    }
}
"""
def gradle_scan(path,name,root,scope):
    if os.environ.get("SECURITY_GUAVA_CANDIDATE")=="1":
        candidates=[path/"app"/"build.gradle.kts", path/"app"/"build.gradle"]
        app=next(f for f in candidates if f.is_file())
        app.write_text(app.read_text()+'\ndependencies { implementation("com.google.guava:guava:33.7.2-android") }\n')
        emit("guava-candidate",repo=name,version="33.7.2-android",unsigned=True)
    init=root/"security.init.gradle"
    init.write_text(INIT)
    wrapper=path/"gradlew"
    cmd=["gradle"]
    result=run(cmd+["--no-daemon","--console=plain","-I",str(init),"securityResolvedGraph"],path,timeout=600)
    groups=collections.defaultdict(list)
    for line in result.stdout.splitlines():
        if line.startswith("SECURITY_MAVEN "):
            group, coordinate=line[15:].strip().split(" ",1)
            p=coordinate.split(":")
            assert len(p)==3 and all(p), "invalid Maven coordinate"
            groups[group].append(tuple(p))
    assert groups.get("release-runtime"), "release-runtime inventory missing"
    for group,coords in sorted(groups.items()):
        query_osv(coords,name,scope+":"+group)
    if os.environ.get("SECURITY_GUAVA_CANDIDATE")=="1":
        selected=[v for g,a,v in groups["release-runtime"] if g=="com.google.guava" and a=="guava"]
        assert selected and set(selected)=={"33.7.2-android"}, "candidate not selected"
        run(["gradle","--no-daemon","--console=plain",":app:assembleRelease"],path,timeout=600)
        if name=="3bot-player": run(["gradle","--no-daemon","--console=plain",":app:testDebugUnitTest"],path,timeout=600)
        emit("candidate-build",repo=name,status="unsigned-build-success",selected=sorted(set(selected)))

def scan_public(root):
    binary=gitleaks_install(root)
    failures=[]
    cli_versions=set()
    for name in PINNED:
        try:
            path=checkout(name,root,full=True)
            actions_inventory(path,name)
            for f in (path/".github/workflows").glob("*.yml"):
                cli_versions.update(re.findall(r"@bubblewrap/cli@([0-9]+\.[0-9]+\.[0-9]+)",f.read_text()))
            for f in sorted(path.rglob("package.json")):
                if ".git" in f.parts or "node_modules" in f.parts: continue
                if f.parent == path or (f.parent/"package-lock.json").exists() or f.parent==path/"hq":
                    npm_audit(f.parent,name)
            if not (path/"package.json").exists(): emit("npm",repo=name,status="not-applicable-no-root-package")
            scan_secrets(path,name,binary,root)
        except Exception as e:
            failures.append(name)
            emit("error",repo=name,stage="public",error=type(e).__name__,message=str(e)[:150] if isinstance(e,RuntimeError) else "see failed stage")
    assert cli_versions, "no TWA tooling found"
    for version in sorted(cli_versions):
        p=root/("bubblewrap-"+version);p.mkdir()
        (p/"package.json").write_text(json.dumps({"name":"isolated-bubblewrap-audit","private":True,"dependencies":{"@bubblewrap/cli":version}}))
        run(["npm","install","--package-lock-only","--ignore-scripts","--no-audit","--no-fund"],p,timeout=240)
        npm_audit(p,"@bubblewrap/cli@"+version,kind="build-tool-npm",historical_lock=False)
    if failures: raise RuntimeError("Incomplete public scans: "+",".join(failures))

def scan_twa(name,root):
    path=checkout(name,root)
    versions=set()
    for f in (path/".github/workflows").glob("*.yml"):
        versions.update(re.findall(r"@bubblewrap/cli@([0-9]+\.[0-9]+\.[0-9]+)",f.read_text()))
    assert len(versions)==1, "unknown Bubblewrap pin"
    version=next(iter(versions))
    tool=root/"bubblewrap"
    tool.mkdir()
    if os.environ.get("GUARDED_BUBBLEWRAP")=="1":
        fixture=pathlib.Path(__file__).resolve().parent/"bubblewrap-fixture"
        for filename in ("package.json","package-lock.json","guarded-bubblewrap.cjs"):
            shutil.copyfile(fixture/filename,tool/filename)
        assert hashlib.sha256((tool/"package-lock.json").read_bytes()).hexdigest()=="b7e2aac36035ff109cf3dd312e206d5b8dc2e0978566dbee18efb1aa86e87b01"
        run(["npm","ci","--ignore-scripts","--no-audit","--no-fund"],tool,timeout=300)
        run(["node",str(tool/"guarded-bubblewrap.cjs"),"--self-test"],tool)
        emit("bubblewrap-guard-tests",repo=name,status="4-fail-closed-checks-passed")
        npm_audit(tool,"@bubblewrap/cli@"+version,kind="guarded-build-tool-npm",historical_lock=True)
    else:
        (tool/"package.json").write_text(json.dumps({"name":"twa-audit-fixture","private":True,"dependencies":{"@bubblewrap/cli":version}}))
        run(["npm","install","--ignore-scripts","--no-audit","--no-fund"],tool,timeout=300)
    config=pathlib.Path.home()/".bubblewrap"
    config.mkdir(exist_ok=True)
    (config/"config.json").write_text(json.dumps({"jdkPath":os.environ["JAVA_HOME"],"androidSdkPath":os.environ["ANDROID_HOME"]}))
    # Generate only in a disposable checkout, with no release key or publishing.
    update= (["node",str(tool/"guarded-bubblewrap.cjs")] if os.environ.get("GUARDED_BUBBLEWRAP")=="1" else [str(tool/"node_modules/.bin/bubblewrap")])+["update","--skipVersionUpgrade","--fetchEngine=node-fetch"]
    if name=="3bot-salary":
        # Match the actual release generator: WebP catalog art is not the
        # approved PNG input used by Bubblewrap.
        run(["node","scripts/build.mjs"],path)
        run(["python3","-m","pip","install","--quiet","Pillow==11.3.0"],path)
        run(["python3","-c", "from PIL import Image; from pathlib import Path; [(Image.open(p).save(p.with_suffix(\".png\"))) for p in (Path(\"dist/icons/icon-512.webp\"), Path(\"dist/icons/icon-maskable-512.webp\"))]"],path)
        manifest=path/"twa-manifest.json"
        data=json.loads(manifest.read_text())
        for field,file in [("iconUrl","icon-512.png"),("maskableIconUrl","icon-maskable-512.png")]:
            assert (path/"dist"/"icons"/file).is_file()
            data[field]="http://127.0.0.1:4173/icons/"+file
        manifest.write_text(json.dumps(data))
        server=subprocess.Popen(["python3","-m","http.server","4173","--bind","127.0.0.1","--directory",str(path/"dist")],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        try:
            for i in range(20):
                try:
                    urllib.request.urlopen(data["iconUrl"],timeout=2).close()
                    break
                except Exception: time.sleep(.5)
            else: raise RuntimeError("local approved icon fixture unavailable")
            run(update,path,timeout=240)
        finally:
            server.terminate()
            server.wait(timeout=10)
    else:
        run(update,path,timeout=240)
    if (path/"scripts/install-private-share.py").exists():
        run(["python3","scripts/install-private-share.py"],path)
    for f in [path/"build.gradle",path/"app/build.gradle"]:
        if f.exists(): f.write_text(f.read_text().replace("jcenter()","mavenCentral()"))
    if os.environ.get("GUARDED_BUBBLEWRAP")=="1": emit("guarded-generation",repo=name,status="actual-update-succeeded")
    if os.environ.get("AGP_813_CANDIDATE")=="1":
        gradle=path/"build.gradle"
        old=gradle.read_text()
        assert old.count("com.android.tools.build:gradle:8.9.1")==1
        gradle.write_text(old.replace("com.android.tools.build:gradle:8.9.1","com.android.tools.build:gradle:8.13.2"))
        assert "Gradle 8.13" in run(["gradle","--version"]).stdout
        emit("agp-candidate",repo=name,agp="8.13.2",gradle="8.13",unsigned=True)
    gradle_scan(path,name,root,"fresh-generated-twa")
    if os.environ.get("GUARDED_BUBBLEWRAP")=="1":
        # The isolated runner has an explicitly installed Gradle version;
        # bypass the generated wrapper's remote distribution download.
        gradle_path=shutil.which("gradle")
        assert gradle_path and re.fullmatch(r"/[A-Za-z0-9_./-]+",gradle_path)
        gradlew=path/"gradlew"
        gradlew.write_text("#!/bin/sh\nexec '"+gradle_path+"' \"$@\"\n")
        gradlew.chmod(0o700)
        denied=run(["node",str(tool/"guarded-bubblewrap.cjs"),"build"],path,ok=(1,))
        assert "unsigned build only" in denied.stderr
        run(["node",str(tool/"guarded-bubblewrap.cjs"),"build","--skipSigning","--skipPwaValidation"],path,timeout=720)
        apk=path/"app-release-unsigned-aligned.apk"
        aab=path/"app/build/outputs/bundle/release/app-release.aab"
        assert apk.is_file() and aab.is_file()
        assert not (path/"app-release-signed.apk").exists() and not (path/"app-release-bundle.aab").exists()
        apksigner=pathlib.Path(os.environ["ANDROID_HOME"])/"build-tools/36.1.0/apksigner"
        check=run([str(apksigner),"verify",str(apk)],path,ok=(1,))
        assert "not signed" in (check.stdout+check.stderr).lower() or "no signatures" in (check.stdout+check.stderr).lower() or "does not verify" in (check.stdout+check.stderr).lower()
        emit("guarded-cli-unsigned-build",repo=name,status="actual-build-succeeded",apk_unsigned=True,aab_present=True)
        if os.environ.get("SYNTHETIC_SIGNING_FIXTURE")=="1":
            out=pathlib.Path(os.environ["RUNNER_TEMP"])/"unsigned-fixture"
            out.mkdir()
            shutil.copyfile(apk,out/"preview.apk")
            shutil.copyfile(aab,out/"preview.aab")
            (out/"SHA256SUMS").write_text("".join(hashlib.sha256((out/n).read_bytes()).hexdigest()+"  "+n+"\n" for n in ("preview.apk","preview.aab")))
            emit("unsigned-fixture",repo=name,status="prepared-for-isolated-synthetic-signing")


    

def candidate_lock(root):
    name="rafeqi"
    path=checkout(name,root)
    pkg=path/"package.json";lock=path/"package-lock.json"
    old=json.loads(lock.read_text())
    p=json.loads(pkg.read_text())
    p["overrides"]["workbox-build"]["glob"]="15.0.20"
    p["overrides"]["glob@15.0.20"]={"minimatch":"11.0.31"}
    p["overrides"]["minimatch@11.0.31"]={"@isaacs/nonrecursive-glob-match":"1.1.15"}
    pkg.write_text(json.dumps(p,indent=2)+"\n")
    run(["npm","install","--package-lock-only","--ignore-scripts","--no-fund","--no-audit"],path,timeout=240)
    npm_audit(path,name,kind="candidate-npm")
    audit=json.loads(run(["npm","audit","--package-lock-only","--ignore-scripts","--json"],path,ok=(0,1),timeout=180).stdout)
    assert audit["metadata"]["vulnerabilities"]["total"]==0,"candidate still vulnerable"
    new=json.loads(lock.read_text())
    assert all(old[k]==new[k] for k in old.keys()-{"packages"}),"unexpected lock metadata change"
    emit("candidate-overrides",repo=name,base=PINNED[name],overrides=p["overrides"])
    for k in sorted(set(old["packages"])|set(new["packages"])):
        if old["packages"].get(k)!=new["packages"].get(k):
            emit("candidate-entry",repo=name,key=k,old=old["packages"].get(k),new=new["packages"].get(k))
    emit("candidate-digest",repo=name,sha256=hashlib.sha256(lock.read_bytes()).hexdigest())
    origin="https://rafeqi.3bot.dev"
    url="https://api.pwnedpasswords.com/range/5BAA6"
    def allows(response):
        assert response.headers.get("Access-Control-Allow-Origin") in ("*",origin)
    req=urllib.request.Request(url,method="OPTIONS",headers={"Origin":origin,"Access-Control-Request-Method":"GET","Access-Control-Request-Headers":"add-padding"})
    with urllib.request.urlopen(req,timeout=20) as response:
        allows(response)
        assert "add-padding" in response.headers.get("Access-Control-Allow-Headers","").lower() or response.headers.get("Access-Control-Allow-Headers")=="*"
    req=urllib.request.Request(url,headers={"Origin":origin,"Add-Padding":"true"})
    with urllib.request.urlopen(req,timeout=20) as response:
        allows(response)
        assert response.status==200
        rows=response.read(512*1024).decode()
        match=re.search(r"(?im)^1E4C9B93F3F0682250B6CF8331B7EE68FD8:([0-9]+)\r?$",rows)
        assert match and int(match[1])>0
    emit("pwned-passwords-live",repo=name,status="CORS-and-public-demo-positive-match",real_accounts=False)

with tempfile.TemporaryDirectory(prefix="threebot-security-") as tmp:
    root=pathlib.Path(tmp)
    mode=sys.argv[1]
    if mode=="public": scan_public(root)
    elif mode=="candidate": candidate_lock(root)
    elif mode=="player": gradle_scan(checkout("3bot-player",root),"3bot-player",root,"resolved-native")
    elif mode=="twa": scan_twa(sys.argv[2],root)
    else: raise RuntimeError("unknown audit mode")
