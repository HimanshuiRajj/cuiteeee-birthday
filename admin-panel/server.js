const express=require("express"),crypto=require("crypto");
const {Pool}=require("pg");
const url=process.env.DATABASE_URL;
const pool=new Pool({connectionString:url,ssl:url&&!/railway\.internal|localhost|127\.0\.0\.1/.test(url)?{rejectUnauthorized:false}:false});
const init=()=>pool.query(`
create table if not exists surprises(id serial primary key,slug text unique not null,recipient text not null,age int,sender text not null,letter text default \x27\x27,balloons jsonb default \x27[]\x27,photos jsonb default \x27[]\x27,views int default 0,created_at timestamptz default now());
create table if not exists thanks(id serial primary key,surprise_id int references surprises(id) on delete cascade,created_at timestamptz default now());`);
const PW=process.env.ADMIN_PASSWORD;if(!PW){console.error("ADMIN_PASSWORD set karo");process.exit(1)}
const BRAND=process.env.BRAND_NAME||"SurpriseBox",PUBLIC_URL=(process.env.PUBLIC_URL||"").replace(/\/$/,"");
const tok=crypto.createHmac("sha256",PW).update("admin-v1").digest("hex");
const ok=r=>(r.headers.cookie||"").split("; ").includes("t="+tok);
const guard=(q,s,n)=>ok(q)?n():s.status(401).json({error:"Login required"});
const app=express();app.use(express.json({limit:"30mb"}));
app.get("/",(q,s)=>s.sendFile(__dirname+"/index.html"));
app.get("/api/config",(q,s)=>s.json({brand:BRAND,publicUrl:PUBLIC_URL}));
app.post("/login",(q,s)=>{
  const a=crypto.createHash("sha256").update(String(q.body.password||"")).digest(),b=crypto.createHash("sha256").update(PW).digest();
  if(!crypto.timingSafeEqual(a,b))return s.status(401).json({error:"Wrong password"});
  s.setHeader("Set-Cookie","t="+tok+"; HttpOnly; Path=/; Max-Age=2592000; SameSite=Strict"+(process.env.NODE_ENV==="production"||process.env.RAILWAY_ENVIRONMENT?"; Secure":""));s.json({ok:1});
});
app.post("/logout",(q,s)=>{s.setHeader("Set-Cookie","t=; Path=/; Max-Age=0");s.json({ok:1})});
const clean=b=>{
  const t=(v,n)=>String(v||"").trim().slice(0,n);
  const recipient=t(b.recipient,60),sender=t(b.sender,60);
  if(!recipient||!sender)throw new Error("Recipient aur sender ka naam zaroori hai");
  const age=parseInt(b.age)||null;
  const balloons=(Array.isArray(b.balloons)?b.balloons:[]).map(x=>t(x,140)).filter(Boolean).slice(0,6);
  const photos=(Array.isArray(b.photos)?b.photos:[]).filter(p=>p&&/^data:image\//.test(p.src)).slice(0,10).map(p=>({src:p.src,caption:t(p.caption,80)}));
  return{recipient,sender,age,letter:t(b.letter,3000),balloons,photos};
};
app.use("/api/surprises",guard);
app.get("/api/surprises",async(q,s)=>s.json((await pool.query("select s.id,s.slug,s.recipient,s.sender,s.views,s.created_at,(select count(*) from thanks t where t.surprise_id=s.id)::int thanks from surprises s order by s.id desc")).rows));
app.get("/api/surprises/:id",async(q,s)=>{const r=await pool.query("select * from surprises where id=$1",[q.params.id]);r.rows[0]?s.json(r.rows[0]):s.status(404).json({error:"Not found"})});
app.post("/api/surprises",async(q,s)=>{try{
  const d=clean(q.body),slug=(d.recipient.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"surprise")+"-"+crypto.randomBytes(4).toString("hex");
  const r=await pool.query("insert into surprises(slug,recipient,age,sender,letter,balloons,photos) values($1,$2,$3,$4,$5,$6,$7) returning id,slug",[slug,d.recipient,d.age,d.sender,d.letter,JSON.stringify(d.balloons),JSON.stringify(d.photos)]);s.json(r.rows[0]);
}catch(e){s.status(400).json({error:e.message})}});
app.put("/api/surprises/:id",async(q,s)=>{try{
  const d=clean(q.body);
  await pool.query("update surprises set recipient=$1,age=$2,sender=$3,letter=$4,balloons=$5,photos=$6 where id=$7",[d.recipient,d.age,d.sender,d.letter,JSON.stringify(d.balloons),JSON.stringify(d.photos),q.params.id]);s.json({ok:1});
}catch(e){s.status(400).json({error:e.message})}});
app.delete("/api/surprises/:id",async(q,s)=>{await pool.query("delete from surprises where id=$1",[q.params.id]);s.json({ok:1})});
init().then(()=>app.listen(process.env.PORT||3000,()=>console.log("admin up"))).catch(e=>{console.error(e);process.exit(1)});
