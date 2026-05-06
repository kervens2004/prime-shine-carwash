const express=require("express"),session=require("express-session"),multer=require("multer"),fs=require("fs"),path=require("path");
const app=express(),PORT=process.env.PORT||3000,ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||"prime123";
const sitePath="./data/site.json",membersPath="./data/members.json",servicesPath="./data/services.json";
if(!fs.existsSync("public/uploads")) fs.mkdirSync("public/uploads",{recursive:true});
function readJSON(p,f){try{return JSON.parse(fs.readFileSync(p,"utf8"))}catch(e){return f}}
function writeJSON(p,d){fs.writeFileSync(p,JSON.stringify(d,null,2))}
const storage=multer.diskStorage({destination:(r,f,cb)=>cb(null,"public/uploads"),filename:(r,f,cb)=>cb(null,Date.now()+"-"+Math.round(Math.random()*1e9)+path.extname(f.originalname||".jpg"))});
const upload=multer({storage});
app.use(express.urlencoded({extended:true,limit:"15mb"})); app.use(express.json({limit:"15mb"})); app.use(express.static("public"));
app.use(session({secret:"prime-shine-secret",resave:false,saveUninitialized:false})); app.set("view engine","ejs");
const needAdmin=(req,res,next)=> req.session.admin ? next() : res.redirect("/admin-login");
app.get("/",(req,res)=>res.render("index",{site:readJSON(sitePath,{})}));
app.get("/signup",(req,res)=>res.render("signup",{site:readJSON(sitePath,{}),saved:req.query.saved==="1"}));
app.post("/signup",(req,res)=>{let m=readJSON(membersPath,[]);m.unshift({id:Date.now().toString(),...req.body,status:"Pending Payment",notes:"Customer submitted signup form.",createdAt:new Date().toISOString()});writeJSON(membersPath,m);res.redirect("/signup?saved=1")});
app.get("/sign",(req,res)=>res.render("sign",{site:readJSON(sitePath,{}),members:readJSON(membersPath,[]),saved:req.query.saved==="1"}));
app.post("/complete-service",(req,res)=>{let s=readJSON(servicesPath,[]);s.unshift({id:Date.now().toString(),memberName:req.body.memberName||"Guest",vehicle:req.body.vehicle||"",notes:req.body.notes||"",signatureData:req.body.signatureData||"",completedAt:new Date().toISOString()});writeJSON(servicesPath,s);res.redirect("/sign?saved=1")});
app.get("/admin-login",(req,res)=>res.render("admin-login",{error:""}));
app.post("/admin-login",(req,res)=>{if((req.body.password||"").trim()===ADMIN_PASSWORD){req.session.admin=true;return res.redirect("/admin")}res.render("admin-login",{error:"Invalid password"})});
app.get("/logout",(req,res)=>req.session.destroy(()=>res.redirect("/admin-login")));
app.get("/admin",needAdmin,(req,res)=>res.render("admin",{site:readJSON(sitePath,{}),members:readJSON(membersPath,[]),services:readJSON(servicesPath,[]),saved:req.query.saved==="1"}));
app.post("/admin/site",needAdmin,(req,res)=>{writeJSON(sitePath,{...readJSON(sitePath,{}),...req.body});res.redirect("/admin?saved=1")});
app.post("/admin/upload-gallery",needAdmin,upload.single("image"),(req,res)=>{let site=readJSON(sitePath,{});if(!Array.isArray(site.galleryImages))site.galleryImages=[];if(req.file)site.galleryImages.unshift("/uploads/"+req.file.filename);writeJSON(sitePath,site);res.redirect("/admin?saved=1#gallery")});
app.post("/admin/delete-gallery",needAdmin,(req,res)=>{let site=readJSON(sitePath,{}),img=req.body.image;site.galleryImages=(site.galleryImages||[]).filter(x=>x!==img);try{let fp=path.join(__dirname,"public",img.replace(/^\/+/,""));if(fs.existsSync(fp))fs.unlinkSync(fp)}catch(e){}writeJSON(sitePath,site);res.redirect("/admin?saved=1#gallery")});
app.post("/admin/add-member",needAdmin,(req,res)=>{let m=readJSON(membersPath,[]);m.unshift({id:Date.now().toString(),...req.body,createdAt:new Date().toISOString()});writeJSON(membersPath,m);res.redirect("/admin?saved=1#members")});
app.post("/admin/update-member/:id",needAdmin,(req,res)=>{let m=readJSON(membersPath,[]).map(x=>x.id===req.params.id?{...x,...req.body}:x);writeJSON(membersPath,m);res.redirect("/admin?saved=1#members")});
app.post("/admin/delete-member/:id",needAdmin,(req,res)=>{writeJSON(membersPath,readJSON(membersPath,[]).filter(x=>x.id!==req.params.id));res.redirect("/admin?saved=1#members")});
app.listen(PORT,()=>console.log("Prime Shine running on port "+PORT));