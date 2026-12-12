export function assess({action, evidence=[], approved=false}={}) {
 const allowed = ['draft-postmortem','suggest-owner','suggest-priority'];
 if (!allowed.includes(action)) return {decision:'BLOCK',reason:'Action not allowlisted'};
 if (!Array.isArray(evidence)||!evidence.length||evidence.some(e=>!e || typeof e.id!=='string'||!e.id.trim())) return {decision:'BLOCK',reason:'Missing evidence'};
 return {decision:'REVIEW',reason:'Human authorization must be verified server-side before any write',action};
}
export function validateIssueKey(key) {
 if(typeof key!=='string'||!/^[A-Z][A-Z0-9_]{0,30}-[1-9][0-9]{0,12}$/.test(key)) throw new Error('Invalid issue key');
 return key;
}
