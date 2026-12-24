'use strict';
// The hex territories need the outline script, loaded before the regional demo and the world size
// (settlement-core.js). Losing its line in a merge silently turns every territory square.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const at=name=>html.indexOf('src="./src/'+name);
const shape=at('regional-local-shape.js'),demo=at('regional-demo.js'),core=at('settlement-core.js');
assert.ok(shape>=0,'index.html must load src/regional-local-shape.js');
assert.ok(shape<demo&&demo<core,'the outline loads before the regional demo and settlement-core.js');
console.log('PASS hex territory scripts are loaded in order');
