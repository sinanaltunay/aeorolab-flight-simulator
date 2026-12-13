// node tools/qa/visual/gallery.mjs <QA_OUT> <dist/review.html>
// Only the real paired flight captures are embedded. The file can also be reviewed offline.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const [input,output] = process.argv.slice(2);
const views = [
  ['bay','ember','Sunset','Oakland to San Francisco','Across the bay toward the downtown skyline'],
  ['skyline','night','Night','City lights','Over San Francisco, looking toward the waterfront'],
  ['short','night','Approach','San Francisco 28L','Gear down, 3.4 km from the runway'],
  ['bay','twilight','Blue hour','Afterglow','Across San Francisco Bay at twilight'],
  ['exterior','golden','Golden hour','Golden Gate','Exterior orbit capture · Flight opens in chase view'],
  ['sunset','ember','Istanbul','Golden Horn','Comparison with the earlier 2.0 sunset'],
];
const pairs = [];
const image = id => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(input,id+'.jpg')).toString('base64');
const data = id => JSON.parse(fs.readFileSync(path.join(input,id+'.json')));
for (const [view,preset,label,title,sub] of views) {
  const key = view+'-'+preset, old = view+'-original';
  if (!fs.existsSync(path.join(input,key+'.json'))) continue;
  const a = data(old), b = data(key);
  assert.equal(a.spawn,b.spawn);
  assert.equal(a.aircraft,b.aircraft);
  assert.deepEqual(a.errors, []);
  assert.deepEqual(b.errors, []);
  assert.ok(b.pose.every((x,i)=>Math.abs(a.pose[i]-x)<1e-5));
  assert.ok([a,b].every(row => row.diagnostics.includes('1152×648')));
  const map = view === 'sunset' ? 'ist' : 'sf';
  pairs.push({ label,title,sub,map,preset,spawn:b.spawn,classic:image(old),low:image(key),previous:view==='sunset'?'sunset':'' });
}
assert.ok(pairs.length);
const shell = fs.readFileSync(new URL('gallery.html',import.meta.url),'utf8');
fs.writeFileSync(output, shell.replace('/*CAPTURES*/[]',JSON.stringify(pairs)));
console.log(output,pairs.map(p=>p.label));
