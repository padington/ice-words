// Exercise the actual CI shell with stand-ins: do not install browsers in a unit test.
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');

test('Pages preparation waits for tests and browser; each failure stops staging',
    {skip:process.platform==='win32'},t=>{
  const script=path.resolve(__dirname,'../.github/scripts/prepare-qa.sh');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ice-ci-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const bin='tests/browser/node_modules/.bin';
  fs.mkdirSync(path.join(dir,bin),{recursive:true});
  fs.writeFileSync(path.join(dir,'tests/unit.cjs'),'');
  function stub(name,step,expected) {
    const code=`#!/bin/bash
set -eu
[ "$*" = "${expected}" ] || exit 9
echo ${step} >> calls
# Sequential execution would strand the first process at this barrier.
if [ "${step}" != browser ]; then
  : > "${step}.ready"
  for _ in {1..200}; do
    if [ -e unit.ready ] && [ -e npm.ready ]; then break; fi
    sleep 0.01
  done
  [ -e unit.ready ] && [ -e npm.ready ] || exit 8
fi
if [ "$FAILED" = both ] || [ "$FAILED" = "${step}" ]; then exit 7; fi
`;
    fs.writeFileSync(path.join(dir,name),code,{mode:0o755});
  }
  stub('node','unit','--test tests/unit.cjs');
  stub('npm','npm','ci --prefix tests/browser --ignore-scripts --no-audit --no-fund');
  stub(bin+'/playwright','browser','install --only-shell chromium');
  for(const failed of ['unit','npm','browser','both','']){
    const result=spawnSync('bash',[script],{cwd:dir,encoding:'utf8',timeout:5000,
      env:{PATH:dir+':/usr/bin:/bin',FAILED:failed}});
    assert.equal(result.status,failed?7:0,failed+': '+result.stderr);
    const calls=fs.readFileSync(path.join(dir,'calls'),'utf8').trim().split('\n');
    assert.deepEqual(calls.sort(),failed==='npm'||failed==='both'?['npm','unit']:['browser','npm','unit']);
    for(const marker of ['calls','unit.ready','npm.ready'])fs.unlinkSync(path.join(dir,marker));
  }
});
