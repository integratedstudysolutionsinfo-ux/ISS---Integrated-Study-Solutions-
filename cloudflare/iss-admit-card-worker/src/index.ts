interface Env {
  FIREBASE_PROJECT_ID: string;
  FIREBASE_API_KEY: string;
  FIRESTORE_DATABASE_ID: string;
  SERVICE_ACCOUNT_JSON: string;
  ALLOWED_ORIGIN: string;
}

type FirestoreDoc = { name: string; fields?: Record<string, any> };
let cachedToken: { value: string; expiresAt: number } | null = null;

const cors = (origin: string, allowed: string) => ({
  "Access-Control-Allow-Origin": origin === allowed ? allowed : "null",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Vary": "Origin"
});
const json = (body: unknown, status: number, headers: Record<string,string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });

function decodeFields(fields: Record<string, any> = {}) {
  const out: Record<string, any> = {};
  for (const [key, v] of Object.entries(fields)) {
    if ("stringValue" in v) out[key] = v.stringValue;
    else if ("integerValue" in v) out[key] = Number(v.integerValue);
    else if ("doubleValue" in v) out[key] = v.doubleValue;
    else if ("booleanValue" in v) out[key] = v.booleanValue;
    else if ("nullValue" in v) out[key] = null;
    else if ("timestampValue" in v) out[key] = v.timestampValue;
    else if ("arrayValue" in v) out[key] = (v.arrayValue.values || []).map((x: any) => decodeFields({x}).x);
    else if ("mapValue" in v) out[key] = decodeFields(v.mapValue.fields);
  }
  return out;
}
const enc = (obj: unknown) => btoa(String.fromCharCode(...new Uint8Array(obj as ArrayBuffer))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
function b64url(text: string) {
  return btoa(unescape(encodeURIComponent(text))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
async function accessToken(env: Env): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60000) return cachedToken.value;
  const sa = JSON.parse(env.SERVICE_ACCOUNT_JSON);
  const pem = sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const now = Math.floor(Date.now()/1000);
  const header = b64url(JSON.stringify({alg:"RS256",typ:"JWT"}));
  const claim = b64url(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/datastore",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600}));
  const input = header+"."+claim;
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(input));
  const assertion = input+"."+btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const response = await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
  if (!response.ok) throw new Error("Firebase service authentication failed.");
  const data:any = await response.json();
  cachedToken={value:data.access_token,expiresAt:Date.now()+Number(data.expires_in||3600)*1000};
  return cachedToken.value;
}
async function runQuery(env:Env, field:string, value:string, token:string) {
  const url=`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/${env.FIRESTORE_DATABASE_ID || "(default)"}/documents:runQuery`;
  const body={structuredQuery:{from:[{collectionId:"institutional_admit_cards"}],where:{fieldFilter:{field:{fieldPath:field},op:"EQUAL",value:{stringValue:value}}},limit:5}};
  const r=await fetch(url,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body)});
  if(!r.ok) throw new Error("Unable to query examination records.");
  const rows:any[]=await r.json();
  return rows.filter(x=>x.document).map(x=>({id:x.document.name.split("/").pop(),...decodeFields(x.document.fields)}));
}
async function getDoc(env:Env,path:string,token:string) {
  const url=`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/${env.FIRESTORE_DATABASE_ID || "(default)"}/documents/${path}`;
  const r=await fetch(url,{headers:{Authorization:"Bearer "+token}});
  if(!r.ok) return null;
  const d:any=await r.json();
  return {id:d.name.split("/").pop(),...decodeFields(d.fields)};
}
async function verifyUser(env:Env,idToken:string) {
  const r=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken})});
  if(!r.ok) return null;
  const data:any=await r.json();
  return data.users?.[0]?.localId || null;
}
async function cardResults(env:Env,cards:any[],token:string) {
  const out=[];
  for(const card of cards) {
    if(card.isPublished!==true) continue;
    const exam:any=await getDoc(env,"institutional_exams/"+card.examId,token);
    if(exam && exam.isPublished===true) out.push({card,exam});
  }
  return out;
}
export default {
  async fetch(request:Request,env:Env):Promise<Response> {
    const origin=request.headers.get("Origin")||"";
    const headers=cors(origin,env.ALLOWED_ORIGIN);
    if(request.method==="OPTIONS") return new Response(null,{status:204,headers});
    if(origin && origin!==env.ALLOWED_ORIGIN) return json({success:false,error:"Origin not allowed."},403,headers);
    const url=new URL(request.url);
    try {
      const token=await accessToken(env);
      if(url.pathname==="/public-search" && request.method==="POST") {
        const body:any=await request.json();
        const lookup=String(body.lookup||"").trim();
        if(lookup.length<4 || lookup.length>80) return json({success:false,error:"Enter a valid Student ID, roll number, or CNIC."},400,headers);
        const fields=["studentId","rollNo","cnic"];
        const matches=await Promise.all(fields.map(f=>runQuery(env,f,lookup,token)));
        const unique=new Map<string,any>();
        matches.flat().forEach(c=>unique.set(c.id,c));
        const results=await cardResults(env,[...unique.values()],token);
        return json({success:true,results},200,headers);
      }
      if(url.pathname==="/my-cards" && request.method==="GET") {
        const auth=request.headers.get("Authorization")||"";
        const idToken=auth.startsWith("Bearer ")?auth.slice(7):"";
        if(!idToken) return json({success:false,error:"Sign-in is required."},401,headers);
        const uid=await verifyUser(env,idToken);
        if(!uid) return json({success:false,error:"Your sign-in session could not be verified."},401,headers);
        const byUser=await runQuery(env,"userId",uid,token);
        const studentsA=await runQuery(env,"uid",uid,token);
        const studentsB=await runQuery(env,"userId",uid,token);
        const studentIds=[...new Set([...studentsA,...studentsB].map(s=>s.id))];
        const historical=[];
        for(const id of studentIds) historical.push(...await runQuery(env,"studentDocId",id,token));
        const unique=new Map<string,any>();
        [...byUser,...historical].forEach(c=>unique.set(c.id,c));
        const results=await cardResults(env,[...unique.values()],token);
        return json({success:true,results},200,headers);
      }
      return json({success:false,error:"Not found."},404,headers);
    } catch(e) {
      return json({success:false,error:"The admit-card lookup service is temporarily unavailable."},500,headers);
    }
  }
};
