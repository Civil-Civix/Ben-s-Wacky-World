import assert from 'node:assert/strict';
import {inappropriate,maskPublicFields} from './moderation.mjs';
import {newRoom} from './krillion-service/src/party-engine.mjs';
for(const word of ['Hitler','Hilter','H1tl3r','d_i_c_k','DiCk99','fuck','F U C K','fu.ck','ＦＵＣＫ','f\u200buck','vagina','p3n1s','n1gg3r','n i g g a','n!gg@','fuuuck','fυck'])assert.ok(inappropriate(word),word);
for(const word of ['damn','Damn it!','Dickinson','Dickens','Nigerian','finish it','push it','the door is open','hello world','PlayerOne','@everyone'])assert.equal(inappropriate(word),false,word);
assert.throws(()=>newRoom('AAAA','id','hilter',0),/different player name/);
const old={username:'H1tler',text:'fuck',reply:{text:'damn'},id:'abc'};
assert.deepEqual(maskPublicFields(old,'/chat/messages'),{username:'Player',text:'[Removed]',reply:{text:'damn'},id:'abc'});
