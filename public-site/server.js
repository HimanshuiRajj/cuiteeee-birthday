const express=require("express");
const {Pool}=require("pg");
const url=process.env.DATABASE_URL;
const pool=new Pool({connectionString:url,ssl:url&&!/railway\.internal|localhost|127\.0\.0\.1/.test(url)?{rejectUnauthorized:false}:false});
const init=()=>pool.query(`
create table if not exists surprises(id serial primary key,slug text unique not null,recipient text not null,age int,sender text not null,letter text default \x27\x27,balloons jsonb default \x27[]\x27,photos jsonb default \x27[]\x27,views int default 0,created_at timestamptz default now());
create table if not exists thanks(id serial primary key,surprise_id int references surprises(id) on delete cascade,created_at timestamptz default now());`);
const BRAND=process.env.BRAND_NAME||"SurpriseBox";
const app=express();app.disable("x-powered-by");app.use("/stickers",express.static(__dirname+"/stickers",{maxAge:"7d"}));
app.get("/",(q,s)=>s.send(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>${BRAND}</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#1b0610;color:#fff;font:600 22px system-ui;text-align:center;padding:24px">${BRAND} 🎁<br><small style="font-weight:400;opacity:.7">Kisi ne tumhare liye surprise banaya hai? Unka bheja link kholo.</small></body>`));
app.get("/s/:slug",(q,s)=>s.sendFile(__dirname+"/surprise.html"));
app.get("/api/s/:slug",async(q,s)=>{
  s.set("Cache-Control","no-store");
  const r=await pool.query("update surprises set views=views+1 where slug=$1 returning recipient,age,sender,letter,balloons,photos",[q.params.slug]);
  r.rows[0]?s.json(r.rows[0]):s.status(404).json({error:"Not found"});
});
app.post("/api/s/:slug/thanks",async(q,s)=>{await pool.query("insert into thanks(surprise_id) select id from surprises where slug=$1",[q.params.slug]);s.json({ok:1})});
init().then(()=>app.listen(process.env.PORT||3001,()=>console.log("public up"))).catch(e=>{console.error(e);process.exit(1)});
