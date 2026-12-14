// Normalize only for comparison. Never rewrite accepted messages or login credentials.
const substitutions = new Map(Object.entries({
  '0':'o','1':'i','!':'i','|':'i','3':'e','4':'a','@':'a','5':'s','$':'s','6':'g','7':'t','8':'b','9':'g',
  'а':'a','е':'e','і':'i','ι':'i','о':'o','с':'c','к':'k','р':'p','υ':'u','ν':'v','ѕ':'s','ӏ':'i','ɡ':'g','ı':'i'
}));
const blocked = /hitler|hilter|fuck|fuk(?:k|er|ing)|fvck|phuck|vagina|penis|nig(?:ger|ga|guh|gah|let|erz)|nigg|cunt|bitch|asshole|shit|pussy|fagot|faggot|dick/;
export function inappropriate(value) {
  if(typeof value!=='string'||!value)return false;
  const normal=value.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{Cf}]/gu,'');
  // Protect common surnames and innocent words before joining spaced letters.
  const safe=normal.replace(/\b(?:dickens(?:on)?|dickinson|dickson|dickies|dickey|dickerson|dickie|nigeria(?:n|ns)?|niger|scunthorpe|shiitake|shitake)\b/g,' ');
  const mapped=safe.replace(/[^\sa-z]/gu,c=>substitutions.get(c)??c);
  function check(word){
    const single=word.replace(/([a-z])\1+/g,'$1');
    return blocked.test(word)||blocked.test(single)||/nig(?:er|a|uh|ah)/.test(single)||
      /^(?:fuk|fck|nig|porn|slut|whore)(?:s|ed|ing)?$/.test(single);
  }
  const parts=mapped.match(/[a-z]+/g)||[];
  if(parts.some(check))return true;
  // Catch punctuation inside a word and isolated letters without merging whole sentences.
  if(mapped.split(/\s+/).some(chunk=>check(chunk.replace(/[^a-z]/g,''))))return true;
  const joined=parts.join('');
  if(/hitler|hilter|fuck|dick|nigg|vagina/.test(joined))return true;
  for(let i=0;i<parts.length;i++){
    let word='';
    for(let j=i;j<parts.length&&word.length<14;j++){
      word+=parts[j];
      if(j>i&&/^(?:p+e+n+i+s+|s+h+i+t+|v+a+g+i+n+a+|f+u+c+k+|n+i+g+(?:a+|e+r+)|d+i+c+k+|h+i+(?:t+l+|l+t+)e+r+)$/.test(word))return true;
    }
  }
  return false;
}

// Older entries remain stored for account recovery and moderation.
export function maskPublicFields(data,path) {
  if(!data||typeof data!=='object'||path.startsWith('/admin/'))return data;
  for(const [key,value] of Object.entries(data)){
    if(value&&typeof value==='object')maskPublicFields(value,path);
    else if(typeof value==='string'){
      if(['username','displayName','nickname','authorName','senderName','recipientName'].includes(key)&&inappropriate(value))data[key]='Player';
      else if((key==='bio'||key==='pronouns')&&inappropriate(value))data[key]='';
      else if(path.startsWith('/chat/')&&['text','name','group_name'].includes(key)&&inappropriate(value))data[key]='[Removed]';
      else if(path.startsWith('/music/playlists')&&['name','by'].includes(key)&&inappropriate(value))data[key]='[Removed]';
    }
  }
  return data;
}
