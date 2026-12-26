#!/bin/bash
# Upload a verified, static-only release to this game's dedicated path.
set -euo pipefail
id=${1:?release ID}
[[ "$id" =~ ^M[0-9]+([.][0-9]+)?-[0-9]{8}T[0-9]{6}Z$ ]]
cd "deployment/$id"
( cd site && shasum -a 256 -c ../site.sha256 )
ssh_options=(-o BatchMode=yes -o ConnectTimeout=15)
if [[ -n "${MC_SSH_SOCKET:-}" ]]; then ssh_options+=(-S "$MC_SSH_SOCKET"); fi
host=${MC_DEPLOY_HOST:-$(git config --local --get marble.deployHost 2>/dev/null || true)}
: "${host:?Set MC_DEPLOY_HOST or configure marble.deployHost locally}"
[[ "$host" != -* ]] || exit 1
COPYFILE_DISABLE=1 tar -czf site.tgz -C site index.html follow.html licenses.txt assets
ssh "${ssh_options[@]}" "$host" "set -eu; umask 077; root=\$HOME/.local/share/marble-civilization/releases; mkdir -p \$root; mkdir \$root/$id"
COPYFILE_DISABLE=1 tar -cf - site.tgz site.sha256 | ssh "${ssh_options[@]}" "$host" "cd .local/share/marble-civilization/releases/$id && tar -xf -"
ssh "${ssh_options[@]}" "$host" "bash -se -- $id" <<'REMOTE'
set -euo pipefail
id=$1
releases=$HOME/.local/share/marble-civilization/releases
release=$releases/$id
cd "$release"
mkdir new-site
tar -xzf site.tgz --no-same-owner -C new-site
chmod 755 new-site new-site/assets
chmod 644 new-site/*.* new-site/assets/*
(cd new-site && sha256sum -c ../site.sha256)
python3 - "$id" <<'PY'
import ctypes,json,os,sys,pathlib,subprocess,datetime
root=pathlib.Path.cwd()
live=pathlib.Path('/opt/stat/marble-civilization')
stage=root/'new-site'
assert not live.is_symlink() and stage.stat().st_dev==live.parent.stat().st_dev
assert all(p.is_file() and not p.is_symlink() for p in stage.rglob('*') if p.name!='assets')
prior=None
if live.exists():
    assert live.is_dir()
    # Never overwrite a game or deployment created outside this release history.
    for prev in sorted(root.parent.glob('M*/site.sha256'),reverse=True):
        if prev.parent==root: continue
        expected={s.split('  ',1)[1] for s in prev.read_text().splitlines()}
        if {str(p.relative_to(live)) for p in live.rglob('*') if p.is_file()}!=expected: continue
        if subprocess.run(['sha256sum','--quiet','-c',str(prev)],cwd=live).returncode==0:
            prior=prev.parent.name
            break
    if not prior: raise RuntimeError('Unknown live release, stopped before activation')
# Linux renameat2. NOREPLACE for first install and EXCHANGE on later milestones.
libc=ctypes.CDLL(None,use_errno=True)
if libc.renameat2(-100,os.fsencode(stage),-100,os.fsencode(live),2 if prior else 1):
    raise OSError(ctypes.get_errno(),os.strerror(ctypes.get_errno()))
if prior: stage.rename(root/'previous-site')
receipt=dict(release=sys.argv[1],previous=prior,activated=datetime.datetime.now(datetime.timezone.utc).isoformat())
(root/'receipt.json').write_text(json.dumps(receipt)+'\n')
print(receipt)
PY
(cd /opt/stat/marble-civilization && sha256sum -c "$release/site.sha256")
REMOTE
ssh "${ssh_options[@]}" "$host" "cat .local/share/marble-civilization/releases/$id/receipt.json" > receipt.json
