const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../select.js'),'utf8');
function locked(save,folder={id:'chapter6'},release=false){
 const c={getSaveData:()=>save};vm.createContext(c);const start=source.indexOf('function isFolderLocked('),end=source.indexOf('function showChapterFolderUnlockMessage(',start);vm.runInContext(release?source.slice(start,end).replace('chapter6RateGateEnabled = false','chapter6RateGateEnabled = true'):source.slice(start,end),c);return c.isFolderLocked(folder);
}
test('chapter6 unlocks immediately at rate 100 without reading 5-7',()=>{
 assert.equal(locked({profile:{rate:100}}),false);assert.equal(locked({profile:{rate:150},storyRead:{chapter5_episode7:false}}),false);
});
test('release gate restores rate 100 requirement regardless of story progress',()=>{
 assert.equal(locked({profile:{rate:99.9},storyRead:{chapter5_episode7:true}},undefined,true),true);assert.equal(locked({},undefined,true),true);assert.equal(locked({profile:{rate:'invalid'}},undefined,true),true);
});
test('other folders keep their existing unlocked behavior',()=>{
 assert.equal(locked({}, {id:'chapter5'}),false);
});

test('published chapter6 stays locked below rate 100 including fresh saves',()=>{assert.equal(locked({}),true);assert.equal(locked({profile:{rate:0}}),true);assert.equal(locked({profile:{rate:99.9}}),true);assert.equal(locked({profile:{rate:100}}),false);});
