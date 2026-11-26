/** Cryptographic generation without modulo bias, with every selected group represented. */
export const PASSWORD_GROUPS = { uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lowercase: 'abcdefghijklmnopqrstuvwxyz', digits: '0123456789', symbols: '!@#$%^&*()_+-=[]{}|;:,.<>?' };
export function securePassword(length: number, options: Record<keyof typeof PASSWORD_GROUPS, boolean>): string {
 const groups=Object.entries(PASSWORD_GROUPS).filter(([key])=>options[key as keyof typeof options]).map(([,value])=>value);
 if(!Number.isInteger(length)||length<4||length>64||groups.length===0)throw new Error('Invalid password options');
 const random=(bound:number)=>{const limit=Math.floor(0x100000000/bound)*bound;const array=new Uint32Array(1);do{crypto.getRandomValues(array)}while(array[0]>=limit);return array[0]%bound;};
 const charset=groups.join('');
 // Rejection over whole candidates gives a uniform distribution among valid passwords.
 for(;;){const chars=Array.from({length},()=>charset[random(charset.length)]);const value=chars.join('');if(groups.every(group=>chars.some(char=>group.includes(char))))return value;}
}
