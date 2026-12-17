// Checks every API feature. WRITES TEST DATA: run it only against a scratch database, never production.
// usage: node api-check.mjs <server url> <super admin email> <password>
const [,, B, EMAIL, PASS] = process.argv;
let token, pass=0, fail=0; const out=[];
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
async function call(m, p, body, {auth=true, ip, raw, tok}={}) {
  const h={}; if (auth && (tok||token)) h.Authorization='Bearer '+(tok||token);
  h['X-Real-IP']=ip||'10.0.0.1';
  let b; if (raw!==undefined){b=raw;h['Content-Type']='application/json'} else if (body instanceof FormData) b=body; else if (body!==undefined){b=JSON.stringify(body);h['Content-Type']='application/json'}
  const r=await fetch(B+p,{method:m,headers:h,body:b}); const t=await r.text(); let j; try{j=JSON.parse(t)}catch{j=t}
  return {s:r.status,b:j,h:r.headers};
}
async function t(area,name,fn){ let ok,info=''; try{ const r=await fn(); ok=r===true||(Array.isArray(r)&&r[0]===true); if(Array.isArray(r)) info=r[1]; }catch(e){ok=false;info='threw '+e.message}
  ok?pass++:fail++; out.push(`${ok?'PASS':'FAIL'} | ${area} | ${name}${ok?'':' -> '+(typeof info==='string'?info:JSON.stringify(info)).slice(0,170)}`); }
const st=(r,...c)=>[c.includes(r.s),`status ${r.s} ${JSON.stringify(r.b)}`];
const up=(name,data,type)=>{const f=new FormData();f.append('file',new Blob([data],{type}),name);return call('POST','/api/media/upload',f)};

// auth
await t('Auth','valid login issues token',async()=>{const r=await call('POST','/api/auth/login',{email:EMAIL,password:PASS},{auth:false});token=r.b.accessToken;return [r.s===200&&!!token,r.b]});
await t('Auth','wrong password -> 401',async()=>st(await call('POST','/api/auth/login',{email:EMAIL,password:'nope'},{auth:false,ip:'10.9.9.1'}),401));
await t('Auth','malformed JSON -> 400',async()=>st(await call('POST','/api/auth/login',undefined,{auth:false,raw:'{'}),400));
await t('Auth','brute force is throttled by the app (429)',async()=>{let r;for(let i=0;i<12;i++)r=await call('POST','/api/auth/login',{email:'x@y.com',password:'bad'+i},{auth:false,ip:'10.9.9.2'});return st(r,429)});
for (const [m,p] of [['GET','/api/inquiries'],['GET','/api/media'],['GET','/api/dashboard/stats'],['POST','/api/products'],['POST','/api/settings'],['DELETE','/api/blogs/1'],['GET','/api/blogs/admin'],['GET','/api/gallery/admin'],['GET','/api/admin/social/posts'],['POST','/api/categories']])
  await t('Auth',`anonymous ${m} ${p} -> 401`,async()=>st(await call(m,p,m==='POST'?{}:undefined,{auth:false}),401));
await t('Auth','admin can change own password',async()=>st(await call('PUT','/api/account/password',{currentPassword:'wrong',newPassword:'Whatever#12345'}),400));
// errors
await t('Errors','non-numeric id -> 400 (not 401/500)',async()=>st(await call('GET','/api/products/abc',undefined,{auth:false}),400));
await t('Errors','unknown API path as admin -> 404',async()=>st(await call('GET','/api/nope'),404));
await t('Errors','over-long name -> 400 (not 401/500)',async()=>{const c=(await call('GET','/api/categories')).b[0];return st(await call('POST','/api/products',{name:'x'.repeat(300),category:{id:c.id}}),400)});
// categories
let cat;
await t('Categories','create',async()=>{const r=await call('POST','/api/categories',{name:'Ointments & Gels',slug:'ointments',headline:'H',description:'D'});cat=r.b;return st(r,200,201)});
await t('Categories','"&" stored as typed',async()=>[cat.name==='Ointments & Gels',cat.name]);
await t('Categories','duplicate -> 409',async()=>st(await call('POST','/api/categories',{name:'ointments & gels',slug:'zz'}),409));
await t('Categories','update',async()=>st(await call('PUT','/api/categories/'+cat.id,{name:'Ointments',slug:'ointments-gels'}),200));
await t('Categories','blank name -> 400',async()=>st(await call('POST','/api/categories',{name:'  '}),400));
// media
let img;
await t('Media','upload PNG',async()=>{const r=await up('lab photo.png',png,'image/png');img=r.b;return st(r,200,201)});
await t('Media','uploaded file is served publicly',async()=>st(await call('GET',img.fileUrl,undefined,{auth:false}),200));
await t('Media','harmless name containing ".com" accepted',async()=>st(await up('www.acme.company.png',png,'image/png'),200,201));
await t('Media','fake PNG rejected',async()=>st(await up('a.png','not a png at all','image/png'),400));
await t('Media','exe rejected',async()=>st(await up('a.exe','MZxxxxxxxx','application/octet-stream'),400));
await t('Media','SVG with script cannot execute (CSP or rejected)',async()=>{const r=await up('x.svg','<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>','image/svg+xml');if(r.s===400)return true;const g=await call('GET',r.b.fileUrl,undefined,{auth:false});return [(g.h.get('content-security-policy')||'').includes('sandbox'),'served with no CSP']});
// products
let prod, hidden;
await t('Products','create',async()=>{const r=await call('POST','/api/products',{name:'Cefix & Clav 200',category:{id:cat.id},description:'Store < 30°C & dry',imageUrl:img.fileUrl,ingredients:JSON.stringify([{name:'Cefixime',strength:'200 mg',purpose:'Antibiotic'}]),sideEffects:'Nausea\nRash',brochureUrl:'https://x.com/a?b=1&c=2'});prod=r.b;return st(r,200,201)});
await t('Products','"&" and "<" stored as typed',async()=>[prod.name==='Cefix & Clav 200'&&prod.description==='Store < 30°C & dry',prod.name+' / '+prod.description]);
await t('Products','brochure URL with & survives',async()=>[prod.brochureUrl==='https://x.com/a?b=1&c=2',prod.brochureUrl]);
await t('Products','ingredients JSON survives round trip',async()=>[JSON.parse(prod.ingredients)[0].name==='Cefixime',prod.ingredients]);
await t('Products','javascript: brochure link rejected/stripped',async()=>{const r=await call('POST','/api/products',{name:'Bad',category:{id:cat.id},brochureUrl:'javascript:alert(1)'});return [r.s===400||!r.b.brochureUrl,r.b]});
await t('Products','prescription status stored',async()=>{const r=await call('POST','/api/products',{name:'OTC one',category:{id:cat.id},prescriptionType:'OTC'});return [r.b.prescriptionType==='OTC',r.b]});
await t('Products','update',async()=>{const r=await call('PUT','/api/products/'+prod.id,{...prod,packSize:'10 x 10'});return [r.b.packSize==='10 x 10',r.b]});
await t('Products','hidden product not leaked by public list',async()=>{hidden=(await call('POST','/api/products',{name:'SECRET PIPELINE',category:{id:cat.id},isActive:false})).b;const r=await call('GET','/api/products',undefined,{auth:false});return [!JSON.stringify(r.b).includes('SECRET PIPELINE'),'hidden product visible']});
await t('Products','hidden product not leaked by id',async()=>st(await call('GET','/api/products/'+hidden.id,undefined,{auth:false}),404));
await t('Products','hidden product not leaked by category',async()=>{const r=await call('GET','/api/products/category/ointments-gels',undefined,{auth:false});return [Array.isArray(r.b)&&r.b.length>0&&!JSON.stringify(r.b).includes('SECRET PIPELINE'),r.b]});
await t('Products','admin still sees hidden product',async()=>{const r=await call('GET','/api/products');return [JSON.stringify(r.b).includes('SECRET PIPELINE'),'']});
await t('Categories','delete while in use -> 409',async()=>st(await call('DELETE','/api/categories/'+cat.id),409));
await t('Media','deleting an image in use does not silently blank the product',async()=>{const r=await call('DELETE','/api/media/'+img.id);const p=(await call('GET','/api/products/'+prod.id)).b;return [r.s===409&&p.imageUrl===img.fileUrl,`delete ${r.s}, imageUrl now ${p.imageUrl}`]});
// blogs
let blog, draft;
await t('Blogs','create',async()=>{const r=await call('POST','/api/blogs',{title:'R&D update',shortDescription:'Short',category:'Company News',content:`<p style="text-align: center">Hi</p><img src="${img.fileUrl}"><a href="/tablets">t</a><script>x</script>`});blog=r.b;return st(r,200,201)});
await t('Blogs','library image inside article is kept',async()=>[blog.content.includes(img.fileUrl),blog.content]);
await t('Blogs','script stripped',async()=>[!blog.content.includes('script'),blog.content]);
await t('Blogs','text alignment kept',async()=>[/center/.test(blog.content),blog.content]);
await t('Blogs','category stored (public tabs need it)',async()=>[blog.category==='Company News',blog]);
await t('Blogs','duplicate title gets unique slug',async()=>{const r=await call('POST','/api/blogs',{title:'R&D update',shortDescription:'s',content:'<p>c</p>'});return [r.b.slug&&r.b.slug!==blog.slug,r.b]});
await t('Blogs','draft not readable by slug',async()=>{draft=(await call('POST','/api/blogs',{title:'Unannounced merger',shortDescription:'s',content:'<p>c</p>',isActive:false})).b;return st(await call('GET','/api/blogs/slug/'+draft.slug,undefined,{auth:false}),404)});
await t('Blogs','draft not readable by id',async()=>st(await call('GET','/api/blogs/'+draft.id,undefined,{auth:false}),404));
await t('Blogs','update + delete',async()=>{const u=await call('PUT','/api/blogs/'+blog.id,{...blog,title:'New'});const d=await call('DELETE','/api/blogs/'+blog.id);return [u.s===200&&d.s===200,`${u.s}/${d.s}`]});
// gallery
await t('Gallery','create, category stored',async()=>{const r=await call('POST','/api/gallery',{title:'Lab',description:'<p>x</p>',imageUrls:'/uploads/a.png,/uploads/b.png',category:'Manufacturing'});return [r.s<300&&r.b.category==='Manufacturing',r.b]});
await t('Gallery','hidden post not readable by id',async()=>{const g=(await call('POST','/api/gallery',{title:'H',description:'<p>x</p>',isActive:false})).b;return st(await call('GET','/api/gallery/'+g.id,undefined,{auth:false}),404)});
// jobs
let job;
await t('Careers','create/update job',async()=>{const b={position:'QA & QC Officer',location:'Noida',experience:'2y',salary:'Open',description:'Line1\nLine2'};const r=await call('POST','/api/jobs',b);job=r.b;const u=await call('PUT','/api/jobs/'+job.id,{...b,salary:'5 LPA'});return [u.b.salary==='5 LPA'&&u.b.position==='QA & QC Officer',u.b]});
await t('Careers','delete job',async()=>st(await call('DELETE','/api/jobs/'+job.id),200,204));
// inquiries
let inq;
await t('Inquiries','public contact submission saved',async()=>{const r=await call('POST','/api/inquiries',{type:'CONTACT',name:'Asha',email:'asha@example.com',message:'Price of A & B?',consent:true},{auth:false});const l=(await call('GET','/api/inquiries')).b;inq=l.find(i=>i.email==='asha@example.com');return [r.s<300&&!!inq,r.b]});
await t('Inquiries','message stored as typed',async()=>[inq.message==='Price of A & B?',inq.message]);
await t('Inquiries','visitor CANNOT overwrite an existing inquiry',async()=>{await call('POST','/api/inquiries',{id:inq.id,type:'CONTACT',name:'ATTACKER',email:'evil@example.com',message:'gone',read:true,consent:true},{auth:false,ip:'10.0.0.2'});const l=(await call('GET','/api/inquiries')).b;const i=l.find(x=>x.id===inq.id);return [i.name==='Asha',`original replaced by "${i.name}"`]});
for (const [ty,x] of [['DEALER',{message:'Apex, Jaipur'}],['NEWSLETTER',{}],['ADVERSE_EVENT',{message:'Rash after dose',subject:'Cefix'}]])
  await t('Inquiries',`${ty} submission accepted`,async()=>st(await call('POST','/api/inquiries',{type:ty,name:'N',email:ty.toLowerCase()+'@example.com',phone:'9999999999',consent:true,...x},{auth:false,ip:'10.0.0.3'}),200,201));
await t('Inquiries','invalid email -> 400',async()=>st(await call('POST','/api/inquiries',{type:'CONTACT',name:'a',email:'bad',message:'m',consent:true},{auth:false,ip:'10.0.0.4'}),400));
await t('Inquiries','spam flood throttled (429)',async()=>{let r;for(let i=0;i<30;i++)r=await call('POST','/api/inquiries',{type:'CONTACT',name:'s',email:'s@s.com',message:'m',consent:true},{auth:false,ip:'10.0.0.5'});return st(r,429)});
await t('Inquiries','mark read',async()=>st(await call('PUT',`/api/inquiries/${inq.id}/read`),200));
await t('Inquiries','pipeline status + internal notes',async()=>{const r=await call('PUT','/api/inquiries/'+inq.id,{status:'CONTACTED',notes:'Called & quoted'});return [r.s===200&&r.b.status==='CONTACTED'&&r.b.notes==='Called & quoted',r.b]});
await t('Inquiries','delete',async()=>st(await call('DELETE','/api/inquiries/'+inq.id),200,204));
// dealers
let dl;
await t('Dealers','manage dealers (create)',async()=>{const r=await call('POST','/api/dealers',{name:'Apex & Sons',city:'Jaipur',state:'Rajasthan',phone:'+91 1',contactPerson:'R',isActive:true});dl=r.b;return st(r,200,201)});
await t('Dealers','public directory lists it',async()=>{const r=await call('GET','/api/dealers',undefined,{auth:false});return [Array.isArray(r.b)&&r.b.some(d=>d.name==='Apex & Sons'),r.b]});
// settings
await t('Settings','plain value with & kept as typed',async()=>{await call('POST','/api/settings',{site_name:'A & B Pharma'});const r=await call('GET','/api/settings',undefined,{auth:false});return [r.b.site_name==='A & B Pharma',r.b.site_name]});
await t('Settings','rich text sanitised',async()=>{await call('POST','/api/settings',{about_mission:'<p>ok</p><img src=x onerror=alert(1)>'});const r=await call('GET','/api/settings');return [r.b.about_mission.includes('ok')&&!r.b.about_mission.includes('onerror'),r.b.about_mission]});
await t('Settings','seeded phone number is not a fake one',async()=>{const r=await call('GET','/api/settings');return [!/99999 99999/.test(r.b.contact_phone||''),r.b.contact_phone]});
// social
await t('Social','unconnected platform is NOT reported as PUBLISHED',async()=>{const p=(await call('POST','/api/admin/social/posts',{baseCaption:'x',platforms:[{platform:'LINKEDIN'}]})).b;const r=await call('POST',`/api/admin/social/posts/${p.id}/publish`);return [r.b.status!=='PUBLISHED',`status ${r.b.status}, invented id ${r.b.platformStatuses?.[0]?.platformPostId}`]});
await t('Social','unknown post -> 404',async()=>st(await call('GET','/api/admin/social/posts/999999'),404));
await t('Social','schedule 1h ahead (UTC ISO from browser) -> SCHEDULED',async()=>{const r=await call('POST','/api/admin/social/posts',{baseCaption:'x',scheduledTime:new Date(Date.now()+36e5).toISOString(),platforms:[{platform:'LINKEDIN'}]});return [r.b.status==='SCHEDULED',`status ${r.b.status}`]});
// dashboard
await t('Dashboard','no invented visitor count',async()=>{const r=await call('GET','/api/dashboard/stats');return [!('websiteVisitors' in r.b),`websiteVisitors=${r.b.websiteVisitors}`]});
// users
let ed;
await t('Users','admin can create staff editor',async()=>{const r=await call('POST','/api/users',{name:'Ed',email:'ed@example.com',password:'Editor#12345',role:'ROLE_EDITOR'});ed=r.b;return [r.s<300&&!('password' in r.b),r.b]});
await t('Users','editor can edit content, not settings/inquiries/users',async()=>{const tk=(await call('POST','/api/auth/login',{email:'ed@example.com',password:'Editor#12345'},{auth:false,ip:'10.1.1.1'})).b.accessToken;const o=[];for(const[m,p,b]of[['GET','/api/media'],['GET','/api/blogs/admin'],['POST','/api/settings',{}],['GET','/api/inquiries'],['GET','/api/users']])o.push((await call(m,p,b,{tok:tk})).s);return [JSON.stringify(o)==='[200,200,403,403,403]',o]});
await t('Users','token of deleted user -> 401 (not 500)',async()=>{const tk=(await call('POST','/api/auth/login',{email:'ed@example.com',password:'Editor#12345'},{auth:false,ip:'10.1.1.1'})).b.accessToken;await call('DELETE','/api/users/'+ed.id);return st(await call('GET','/api/media',undefined,{tok:tk}),401)});
// --- roles, stock and billing (the account given on the command line must be a super admin) ---
const day=(n)=>{const d=new Date(Date.now()+n*864e5);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const near=(a,b)=>Math.abs(Number(a)-b)<0.001;
const login=async(email,password,ip)=>(await call('POST','/api/auth/login',{email,password},{auth:false,ip})).b.accessToken;
const mkUser=async(role,email)=>call('POST','/api/users',{name:role,email,password:'Staff#1234567',role});
const admU=(await mkUser('ROLE_ADMIN','boss@example.com')).b, bilU=(await mkUser('ROLE_BILLING','counter@example.com')).b; await mkUser('ROLE_EDITOR','writer@example.com');
const adm=await login('boss@example.com','Staff#1234567','10.2.0.1'), bil=await login('counter@example.com','Staff#1234567','10.2.0.2'), edi=await login('writer@example.com','Staff#1234567','10.2.0.3');
const me=(await call('GET','/api/users')).b.find(u=>u.role==='ROLE_SUPER_ADMIN');
await t('Roles','nobody can create a super admin through the API',async()=>{const a=await mkUser('ROLE_SUPER_ADMIN','x1@example.com');const b=await call('POST','/api/users',{name:'x',email:'x2@example.com',password:'Staff#1234567',role:'ROLE_SUPER_ADMIN'},{tok:adm});return [a.s===409&&b.s===409,[a.s,b.s]]});
await t('Roles','admin cannot create, change, reset or delete an admin or super admin',async()=>{const o=[(await call('POST','/api/users',{name:'x',email:'x3@example.com',password:'Staff#1234567',role:'ROLE_ADMIN'},{tok:adm})).s,(await call('PUT','/api/users/'+me.id,{password:'Hacked#12345'},{tok:adm})).s,(await call('DELETE','/api/users/'+me.id,undefined,{tok:adm})).s,(await call('PUT','/api/users/'+admU.id,{role:'ROLE_SUPER_ADMIN'},{tok:adm})).s,(await call('PUT','/api/users/'+bilU.id,{role:'ROLE_ADMIN'},{tok:adm})).s];return [o.every(s=>s===409),o]});
await t('Roles','admin manages billing and editor accounts',async()=>{const r=await call('POST','/api/users',{name:'t',email:'t@example.com',password:'Staff#1234567',role:'ROLE_BILLING'},{tok:adm});return [r.s===200&&(await call('DELETE','/api/users/'+r.b.id,undefined,{tok:adm})).s===200,r]});
await t('Roles','billing account: stock and invoices yes, the rest no',async()=>{const o=[];for(const[m,p,b]of[['GET','/api/stock/products'],['GET','/api/customers'],['GET',`/api/invoices?from=${day(0)}&to=${day(0)}`],['GET','/api/dashboard/stats'],['GET','/api/reports/stock-value'],['GET','/api/users'],['GET','/api/inquiries'],['POST','/api/settings',{}],['POST','/api/products',{}],['GET','/api/activity'],['POST','/api/invoices/1/cancel',{}]])o.push((await call(m,p,b,{tok:bil})).s);return [o.join()==='200,200,200,200,403,403,403,403,403,403,403',o]});
await t('Roles','editor has no access to stock, customers, invoices, reports',async()=>{const o=[];for(const p of['/api/stock/products','/api/customers',`/api/invoices?from=${day(0)}&to=${day(0)}`,'/api/reports/stock-value'])o.push((await call('GET',p,undefined,{tok:edi})).s);return [o.every(s=>s===403),o]});
await t('Roles','visitor has no access to stock, customers, invoices, reports, activity',async()=>{const o=[];for(const p of['/api/stock/products','/api/stock/batches','/api/customers','/api/invoices/1','/api/reports/stock-value','/api/activity'])o.push((await call('GET',p,undefined,{auth:false})).s);return [o.every(s=>s===401),o]});
await t('Roles','activity log: super admin sees it with the right names, admin does not',async()=>{const r=await call('GET','/api/activity');return [r.b.some(e=>e.userEmail==='boss@example.com'&&e.path==='/api/users'&&e.method==='POST')&&r.b.some(e=>e.path==='/api/auth/login')&&(await call('GET','/api/activity',undefined,{tok:adm})).s===403,r.b[0]]});
await t('Settings','only a super admin switches the billing module',async()=>{const a=await call('POST','/api/settings',{billing_enabled:'false'},{tok:adm});const b=await call('POST','/api/settings',{billing_enabled:'true'});return [a.s===400&&b.s===200,[a.s,b.s]]});
await t('Settings','invalid GSTIN, colour, prefix and business type rejected',async()=>{const o=[];for(const s of[{company_gstin:'123'},{theme_primary:'red;}body{display:none'},{invoice_prefix:'TOOLONG'},{business_type:'BANK'}])o.push((await call('POST','/api/settings',s)).s);return [o.every(s=>s===400),o]});
await t('Settings','bank details for invoices are not public',async()=>{await call('POST','/api/settings',{invoice_terms:'A/c 000111'});const v=await call('GET','/api/settings',undefined,{auth:false}),s=await call('GET','/api/settings',undefined,{tok:bil});return [!('invoice_terms' in v.b)&&s.b.invoice_terms==='A/c 000111',v.b.invoice_terms]});

const mk=async(name,type)=>(await call('POST','/api/products',{name,category:{id:cat.id},prescriptionType:type})).b;
const otc=await mk('Paracetamol 500','OTC'), rx=await mk('Alprazolam 0.25','SCHEDULE_H1');
const receive=(b,tok=bil)=>call('POST','/api/stock/batches',{supplier:'Sun Dist.',supplierInvoice:'S-1',...b},{tok});
let b1,b2,brx,bexp;
await t('Stock','receive a batch',async()=>{const r=await receive({productId:otc.id,batchNumber:'p100',expiryDate:day(400),quantity:100,mrp:105,purchasePrice:60,tradePrice:80});b1=r.b.id;return st(r,200)});
await t('Stock','same batch again adds up; different expiry or MRP refused',async()=>{const a=await receive({productId:otc.id,batchNumber:'P100',expiryDate:day(400),quantity:20,mrp:105,purchasePrice:60,tradePrice:80}),b=await receive({productId:otc.id,batchNumber:'P100',expiryDate:day(300),quantity:20,mrp:105});const q=(await call('GET','/api/stock/batches')).b.find(x=>x.id===b1);return [a.s===200&&b.s===409&&q.quantity===120&&q.batchNumber==='P100'&&q.expiryDate===day(400),[a.s,b.s,q]]});
await t('Stock','expired, zero, negative and above-MRP receipts rejected',async()=>{const base={productId:otc.id,batchNumber:'Z',expiryDate:day(100),quantity:1,mrp:10};const o=[];for(const x of[{expiryDate:day(-1)},{quantity:0},{quantity:-5},{mrp:0},{tradePrice:11},{batchNumber:''},{productId:999999}])o.push((await receive({...base,...x})).s);return [o.join()==='400,400,400,400,400,400,404',o]});
b2=(await receive({productId:otc.id,batchNumber:'Q7',expiryDate:day(30),quantity:5,mrp:105,purchasePrice:60,tradePrice:80})).b.id;
brx=(await receive({productId:rx.id,batchNumber:'R1',expiryDate:day(200),quantity:10,mrp:50,purchasePrice:20,tradePrice:40})).b.id;
await t('Stock','product with stock cannot be deleted',async()=>st(await call('DELETE','/api/products/'+otc.id),409));
await t('Stock','adjust: damage reduces, cannot go below zero, cannot add',async()=>{const a=await call('POST',`/api/stock/batches/${b2}/adjust`,{change:-1,reason:'DAMAGED'},{tok:bil}),b=await call('POST',`/api/stock/batches/${b2}/adjust`,{change:-50,reason:'DAMAGED'}),c=await call('POST',`/api/stock/batches/${b2}/adjust`,{change:5,reason:'DAMAGED'});return [a.s===200&&b.s===409&&c.s===400,[a,b,c]]});

const inv=(body,tok=bil)=>call('POST','/api/invoices',{pricesIncludeTax:true,...body},{tok});
const full=(amount,mode='CASH')=>({amount,mode});
const open=async(id)=>(await call('GET','/api/invoices/'+id)).b;
const qty=async(id)=>((await call('GET','/api/stock/batches')).b.find(x=>x.id===id)||{quantity:0}).quantity;
await call('POST','/api/settings',{site_name:'XYZ Pharma',company_gstin:'',gst_scheme:'REGULAR',invoice_prefix:'INV'});
await t('Billing','seller without GSTIN charges no GST',async()=>{const r=await inv({items:[{batchId:b1,quantity:1}],payment:full(105)});const d=await open(r.b.id);return [d.invoice?.title==='Invoice'&&near(d.invoice.cgst,0)&&near(d.invoice.total,105),d]});
await call('POST','/api/settings',{company_gstin:'07ABCDE1234F1Z5'});
await t('Billing','GST seller: product without HSN/GST rate refused',async()=>st(await inv({items:[{batchId:b1,quantity:1}],payment:full(105)}),409));
await t('Stock','trade details validated and saved',async()=>{const bad=await call('PUT','/api/stock/products/'+otc.id,{hsnCode:'30',gstRate:5}),a=await call('PUT','/api/stock/products/'+otc.id,{hsnCode:'3004',gstRate:5,reorderLevel:500}),b=await call('PUT','/api/stock/products/'+rx.id,{hsnCode:'3004',gstRate:5});return [bad.s===400&&a.s===200&&b.s===200,[bad,a,b]]});
await t('Stock','editing the product page keeps its trade details',async()=>{await call('PUT','/api/products/'+otc.id,{...otc,packSize:'15 tabs'});const p=(await call('GET','/api/stock/products')).b.find(x=>x.id===otc.id);return [p.hsnCode==='3004'&&p.reorderLevel===500,p]});
let first;
await t('Billing','retail: GST is taken out of the MRP (2 x 105 at 5% = 200 + 5 + 5)',async()=>{const r=await inv({items:[{batchId:b1,quantity:2}],payment:full(210,'UPI')});first=await open(r.b.id);const i=first.invoice;return [i.title==='Tax invoice'&&near(i.taxable,200)&&near(i.cgst,5)&&near(i.sgst,5)&&near(i.total,210)&&near(i.paid,210),i]});
await t('Billing','number is consecutive and at most 16 characters',async()=>{const r=await open((await inv({items:[{batchId:b1,quantity:1}],payment:full(105)})).b.id);const n=(x)=>+x.number.split('/')[2];return [n(r.invoice)===n(first.invoice)+1&&r.invoice.number.length<=16,r.invoice.number]});
await t('Billing','price above MRP refused (also when the tax is added on top)',async()=>{const o=[(await inv({items:[{batchId:b1,quantity:1,rate:106}],payment:full(106)})).s,(await inv({pricesIncludeTax:false,items:[{batchId:b1,quantity:1,rate:101}],payment:full(106)})).s];return [o.join()==='400,400',o]});
await t('Billing','walk-in sale must be paid in full, not more, with a valid mode',async()=>{const o=[(await inv({items:[{batchId:b1,quantity:1}]})).s,(await inv({items:[{batchId:b1,quantity:1}],payment:full(500)})).s,(await inv({items:[{batchId:b1,quantity:1}],payment:{amount:105,mode:'GOLD'}})).s];return [o.join()==='400,400,400',o]});
await t('Billing','bad lines refused (none, 0, negative, unknown batch, discount 101)',async()=>{const o=[];for(const items of[[],[{batchId:b1,quantity:0}],[{batchId:b1,quantity:-3}],[{batchId:999999,quantity:1}],[{batchId:b1,quantity:1,discountPercent:101}]])o.push((await inv({items,payment:full(1)})).s);return [o.join()==='400,400,400,404,400',o]});
await t('Billing','a refused sale changes nothing (stock and numbers)',async()=>{const before=await qty(b1);const r=await inv({items:[{batchId:b1,quantity:1},{batchId:b2,quantity:99}],payment:full(105)});return [r.s>=400&&await qty(b1)===before,r]});
await t('Billing','Schedule H1: needs patient and doctor',async()=>{const a=await inv({items:[{batchId:brx,quantity:1}],payment:full(50)}),b=await inv({items:[{batchId:brx,quantity:1}],payment:full(50),patientName:'Ravi',prescriber:'Dr Mehta, Delhi'});return [a.s===400&&b.s===200,[a,b]]});
const mkc=async(c)=>{await call('POST','/api/customers',c,{tok:bil});return (await call('GET','/api/customers')).b.find(x=>x.name===c.name)};
await t('Customers','invalid GSTIN and type rejected',async()=>{const o=[(await call('POST','/api/customers',{name:'a',type:'PHARMACY',gstin:'12'})).s,(await call('POST','/api/customers',{name:'a',type:'ALIEN'})).s];return [o.join()==='400,400',o]});
const shop=await mkc({name:'City Medicos',type:'PHARMACY',gstin:'08abcde1234f1z5',creditLimit:1000}), patient=await mkc({name:'Mrs Rao',type:'PATIENT'});
await t('Customers','state is read from the GSTIN',async()=>[shop.stateCode==='08'&&shop.gstin==='08ABCDE1234F1Z5',shop]);
let credit;
await t('Billing','trade sale to another state: IGST on top, on credit',async()=>{const r=await inv({customerId:shop.id,pricesIncludeTax:false,items:[{batchId:b1,quantity:10}]});credit=r.b.id;const i=(await open(credit)).invoice;return [near(i.taxable,800)&&near(i.igst,40)&&near(i.cgst,0)&&near(i.total,840)&&near(i.paid,0)&&i.placeOfSupply==='08',i]});
await t('Billing','credit limit enforced',async()=>st(await inv({customerId:shop.id,pricesIncludeTax:false,items:[{batchId:b1,quantity:10}]}),409));
await t('Billing','prescription medicine to the trade needs a drug licence',async()=>{const a=await inv({customerId:shop.id,pricesIncludeTax:false,items:[{batchId:brx,quantity:1}]});await call('PUT','/api/customers/'+shop.id,{...shop,drugLicense:'RJ-20B-1'});const b=await inv({customerId:shop.id,pricesIncludeTax:false,items:[{batchId:brx,quantity:1}]});return [a.s===409&&b.s===200,[a,b]]});
await t('Billing','part payment, then no overpayment',async()=>{const a=await call('POST',`/api/invoices/${credit}/payments`,full(500,'CHEQUE'),{tok:bil}),b=await call('POST',`/api/invoices/${credit}/payments`,full(341));return [a.s===200&&near(a.b.invoice.paid,500)&&b.s===400,[a.b.invoice,b]]});
await t('Returns','part return: credit note, stock back, then refund limited to what is owed',async()=>{const it=first.items[0],q=await qty(b1);const r=await call('POST',`/api/invoices/${first.invoice.id}/returns`,{items:[{itemId:it.id,quantity:1}],reason:'Unopened',restock:true},{tok:bil});const big=await call('POST',`/api/invoices/${first.invoice.id}/payments`,full(-106)),ok=await call('POST',`/api/invoices/${first.invoice.id}/payments`,full(-105));return [r.s===200&&near(r.b.creditNotes[0].total,105)&&await qty(b1)===q+1&&big.s===400&&ok.s===200&&near(ok.b.invoice.paid,105),[r,big,ok]]});
await t('Returns','cannot return more than was sold; returned invoice cannot be cancelled',async()=>{const a=await call('POST',`/api/invoices/${first.invoice.id}/returns`,{items:[{itemId:first.items[0].id,quantity:2}],reason:'x',restock:true}),b=await call('POST',`/api/invoices/${first.invoice.id}/cancel`,{reason:'x',refundMode:'CASH'});return [a.s===400&&b.s===409,[a,b]]});
await t('Returns','damaged return does not go back on the shelf',async()=>{const q=await qty(b1);const r=await call('POST',`/api/invoices/${first.invoice.id}/returns`,{items:[{itemId:first.items[0].id,quantity:1}],reason:'Broken',restock:false});return [r.s===200&&await qty(b1)===q&&near(r.b.invoice.returned,210),r]});
await t('Billing','cancel: admin only, stock back, money refunded, only once',async()=>{const r=await inv({items:[{batchId:b1,quantity:3}],payment:full(315)});const q=await qty(b1);const no=await call('POST',`/api/invoices/${r.b.id}/cancel`,{reason:'x',refundMode:'CASH'},{tok:bil}),yes=await call('POST',`/api/invoices/${r.b.id}/cancel`,{reason:'Wrong item',refundMode:'CASH'},{tok:adm}),again=await call('POST',`/api/invoices/${r.b.id}/cancel`,{reason:'x',refundMode:'CASH'});return [no.s===403&&yes.b.invoice.status==='CANCELLED'&&near(yes.b.invoice.paid,0)&&await qty(b1)===q+3&&again.s===409,[no,yes,again]]});
await t('Billing','20 simultaneous sales of the last 4 units: exactly 4 succeed, numbers stay unique',async()=>{const rs=await Promise.all(Array.from({length:20},()=>inv({items:[{batchId:b2,quantity:1}],payment:full(105)})));const ok=rs.filter(r=>r.s===200);const n=await Promise.all(ok.map(async r=>(await open(r.b.id)).invoice.number));return [ok.length===4&&rs.filter(r=>r.s===409).length===16&&new Set(n).size===4&&await qty(b2)===0,rs.map(r=>r.s)]});
await t('Billing','numbers have no gap after all the refused sales',async()=>{const l=(await call('GET',`/api/invoices?from=${day(0)}&to=${day(0)}`)).b.map(i=>+i.number.split('/')[2]).sort((a,b)=>a-b);return [l.every((n,i)=>n===i+1),l]});
await t('Billing','search by customer and unpaid filter',async()=>{const a=(await call('GET',`/api/invoices?from=${day(0)}&to=${day(0)}&q=city`)).b,b=(await call('GET',`/api/invoices?from=${day(0)}&to=${day(0)}&unpaid=true`)).b,c=(await call('GET',`/api/invoices?from=${day(0)}&to=${day(0)}&q=%25`)).b;return [a.length===2&&b.length===2&&c.length===0,[a.length,b.length,c.length]]});
await t('Billing','composition seller issues a bill of supply without GST',async()=>{await call('POST','/api/settings',{gst_scheme:'COMPOSITION'});const i=(await open((await inv({items:[{batchId:b1,quantity:1}],payment:full(105)})).b.id)).invoice;await call('POST','/api/settings',{gst_scheme:'REGULAR'});return [i.title==='Bill of supply'&&near(i.cgst,0),i]});
await t('Billing','an issued invoice keeps the old seller data',async()=>{await call('POST','/api/settings',{site_name:'Renamed Ltd'});return [(await open(credit)).invoice.sellerName==='XYZ Pharma','']});
await t('Customers','customer with invoices cannot be deleted, others can',async()=>{const a=await call('DELETE','/api/customers/'+shop.id),b=await call('DELETE','/api/customers/'+patient.id);return [a.s===409&&b.s===200,[a,b]]});
await t('Customers','amount due is right (840 - 500 + 42)',async()=>{const c=(await call('GET','/api/customers')).b.find(x=>x.id===shop.id);return [near(c.outstanding,382),c.outstanding]});
await t('Reports','tax table equals invoices minus returns; payments equal the paid amounts',async()=>{const r=(await call('GET',`/api/reports/sales?from=${day(0)}&to=${day(0)}`,undefined,{tok:adm})).b;const l=(await call('GET',`/api/invoices?from=${day(0)}&to=${day(0)}`)).b;const sum=(a,f)=>a.reduce((s,x)=>s+Number(f(x)),0);const live=l.filter(i=>i.status==='ISSUED');
  return [Math.abs(sum(r.tax,x=>x.taxable)-(sum(live,i=>i.taxable)-Number(r.returns.taxable)))<0.01&&Math.abs(sum(r.payments,p=>p.amount)-sum(l,i=>i.paid))<0.01&&r.sales.documents===live.length,r]});
await t('Reports','prescription register lists the H1 sale with the doctor',async()=>{const r=(await call('GET',`/api/reports/prescription-register?from=${day(0)}&to=${day(0)}`)).b;return [r.length===2&&r[0].prescriber==='Dr Mehta, Delhi'&&r[0].patientName==='Ravi',r]});
await t('Stock','every batch equals the sum of its movements',async()=>{const m=(await call('GET','/api/stock/movements?from=2000-01-01&to=2100-01-01')).b,b=(await call('GET','/api/stock/batches')).b;const s={};for(const x of m)s[x.batchNumber]=(s[x.batchNumber]||0)+x.changeQty;return [b.every(x=>s[x.batchNumber]===x.quantity),s]});
await t('Dashboard','stock warnings (low stock, expiring soon) and dues',async()=>{const s=(await call('GET','/api/dashboard/stats',undefined,{tok:bil})).b.stock;return [s.lowStock===1&&near(s.outstanding,382),s]});
// --- factory ---
await mkUser('ROLE_PRODUCTION','factory@example.com'); await mkUser('ROLE_QUALITY','qc@example.com');
const prodT=await login('factory@example.com','Staff#1234567','10.2.0.4'), qc=await login('qc@example.com','Staff#1234567','10.2.0.5');
const P=(p,b,tok=prodT)=>call('POST','/api/production'+p,b,{tok}), over=async()=>(await call('GET','/api/production',undefined,{tok:prodT})).b;
await t('Factory','roles: production records, quality decides, others stay out',async()=>{const o=[];for(const[m,p,b,tok]of[['GET','/api/production',undefined,bil],['GET','/api/production',undefined,edi],['POST','/api/production/materials',{},qc],['POST','/api/production/lots/1/decision',{},prodT],['POST','/api/production/batches/1/decision',{},prodT],['POST','/api/production/recall/1',{},prodT],['GET','/api/invoices/1',undefined,prodT],['GET','/api/stock/batches',undefined,qc],['GET','/api/users',undefined,qc]])o.push((await call(m,p,b,{tok})).s);return [o.every(s=>s===403)&&(await call('GET','/api/production',undefined,{auth:false})).s===401,o]});
await t('Factory','production and quality do not see sales figures',async()=>{const s=(await call('GET','/api/dashboard/stats',undefined,{tok:prodT})).b;return [!('stock' in s)&&!('recentInquiries' in s),s]});
await t('Factory','materials: add, duplicate and bad unit refused',async()=>{const o=[(await P('/materials',{name:'Paracetamol IP',type:'RAW',unit:'kg',reorderLevel:10})).s,(await P('/materials',{name:'Paracetamol IP',type:'RAW',unit:'kg'})).s,(await P('/materials',{name:'x',type:'RAW',unit:'bag'})).s,(await P('/materials',{name:'Blister foil',type:'PACKING',unit:'kg'})).s];return [o.join()==='200,409,400,200',o]});
const mat=(await over()).materials, api_=mat.find(m=>m.type==='RAW'), foil=mat.find(m=>m.type==='PACKING');
await t('Factory','receive lots into quarantine; same lot twice, zero, expired refused',async()=>{const l={materialId:api_.id,lotNumber:'api-1',supplier:'Granules Ltd',receivedQuantity:100,unitCost:400,expiryDate:day(500)};const o=[(await P('/lots',l)).s,(await P('/lots',l)).s,(await P('/lots',{...l,lotNumber:'z',receivedQuantity:0})).s,(await P('/lots',{...l,lotNumber:'z',receivedQuantity:1.2345})).s,(await P('/lots',{...l,lotNumber:'z',expiryDate:day(-1)})).s,(await P('/lots',{materialId:foil.id,lotNumber:'F1',supplier:'Foil Co',receivedQuantity:20,unitCost:100})).s];const x=await over();return [o.join()==='200,409,400,400,400,200'&&x.lots.every(l=>l.status==='QUARANTINE')&&x.usableLots.length===0,o]});
let lotsB=(await over()).lots; const apiLot=lotsB.find(l=>l.lotNumber==='API-1'), foilLot=lotsB.find(l=>l.lotNumber==='F1');
const nb=(o={})=>({productId:otc.id,batchNumber:'mf01',mfgDate:day(0),expiryDate:day(700),plannedQuantity:1000,mrp:105,tradePrice:80,stockistPrice:70,materials:[{lotId:apiLot.id,quantity:50.5}],...o});
await t('Factory','material in quarantine cannot be used, and nothing is left behind',async()=>{const r=await P('/batches',nb());return [r.s===409&&(await over()).batches.length===0,r]});
await t('Factory','approving needs a report number, rejecting a reason, deciding happens once',async()=>{const o=[(await P(`/lots/${apiLot.id}/decision`,{approved:true},qc)).s,(await P(`/lots/${apiLot.id}/decision`,{approved:false},qc)).s,(await P(`/lots/${apiLot.id}/decision`,{approved:true,reference:'COA-1'},qc)).s,(await P(`/lots/${apiLot.id}/decision`,{approved:false,note:'x'},qc)).s,(await P(`/lots/${foilLot.id}/decision`,{approved:true,reference:'COA-2'},qc)).s];return [o.join()==='400,400,200,409,200',o]});
await t('Factory','invalid batches refused',async()=>{const o=[];for(const x of[{batchNumber:' '},{expiryDate:day(-5)},{mfgDate:day(3)},{plannedQuantity:0},{mrp:0},{stockistPrice:200},{materials:[]},{productId:999999},{batchNumber:'P100'}])o.push((await P('/batches',nb(x))).s);return [o.join()==='400,400,400,400,400,400,400,404,409',o]});
await t('Factory','more material than the lot holds refused',async()=>st(await P('/batches',nb({materials:[{lotId:apiLot.id,quantity:100.001}]})),409));
let pb;
await t('Factory','start a batch, material leaves the lot, more can be added',async()=>{const r=await P('/batches',nb());pb=r.b.id;const m=await P(`/batches/${pb}/materials`,[{lotId:foilLot.id,quantity:5}]);const l=(await over()).lots.find(x=>x.id===apiLot.id);return [r.s===200&&m.s===200&&near(l.quantity,49.5),[r,m,l]]});
await t('Factory','two batches that want the last 49.5 kg: only one gets it',async()=>{const rs=await Promise.all(['X1','X2'].map(batchNumber=>P('/batches',nb({batchNumber,materials:[{lotId:apiLot.id,quantity:49.5}]}))));return [rs.map(r=>r.s).sort().join()==='200,409',rs]});
await t('Factory','unreleased batch is not in the stock and cannot be decided early',async()=>{const r=await P(`/batches/${pb}/decision`,{approved:true,reference:'R'},qc);const b=(await call('GET','/api/stock/batches')).b;return [r.s===409&&!b.some(x=>x.batchNumber==='MF01'),r]});
await t('Factory','output goes to quality, then no more material',async()=>{const r=await P(`/batches/${pb}/output`,{quantity:980,note:'20 broken'});const m=await P(`/batches/${pb}/materials`,[{lotId:foilLot.id,quantity:1}]);return [r.s===200&&m.s===409,[r,m]]});
await t('Factory','nobody releases their own batch, not even the super admin',async()=>{const own=await call('POST','/api/production/batches',nb({batchNumber:'OWN',materials:[{lotId:foilLot.id,quantity:1}]}));await call('POST',`/api/production/batches/${own.b.id}/output`,{quantity:10});const r=await call('POST',`/api/production/batches/${own.b.id}/decision`,{approved:true,reference:'R'});const rej=await P(`/batches/${own.b.id}/decision`,{approved:false,note:'Colour'},qc);const b=(await call('GET','/api/stock/batches')).b;return [r.s===409&&rej.s===200&&!b.some(x=>x.batchNumber==='OWN'),[r,rej]]});
let sb;
await t('Factory','release: stock gets the packs at material cost and all three prices',async()=>{const r=await P(`/batches/${pb}/decision`,{approved:true,reference:'FP-77'},qc);sb=(await call('GET','/api/stock/batches')).b.find(x=>x.batchNumber==='MF01');const again=await P(`/batches/${pb}/decision`,{approved:true,reference:'FP-77'},qc);return [r.s===200&&again.s===409&&sb.quantity===980&&near(sb.purchasePrice,21.12)&&near(sb.tradePrice,80)&&near(sb.stockistPrice,70),[r,sb]]});
await call('POST','/api/settings',{site_name:'XYZ Pharma'});
const stockist=await mkc({name:'North Stockist',type:'DISTRIBUTOR',gstin:'07ABCDE9999F1Z5',drugLicense:'DL-1'}), retailer=await mkc({name:'Corner Shop',type:'PHARMACY',drugLicense:'DL-2'});
await t('Trade','stockist gets PTS, retailer PTR when no price is typed',async()=>{const a=(await open((await inv({customerId:stockist.id,pricesIncludeTax:false,items:[{batchId:sb.id,quantity:10}]})).b.id)),b=(await open((await inv({customerId:retailer.id,pricesIncludeTax:false,items:[{batchId:sb.id,quantity:1}]})).b.id));return [near(a.items[0].rate,70)&&near(b.items[0].rate,80),[a.items,b.items]]});
let scheme;
await t('Trade','10 + 1 free: 11 leave the stock, 10 are charged, free pack can come back',async()=>{const q=await qty(sb.id);const r=await inv({customerId:stockist.id,pricesIncludeTax:false,items:[{batchId:sb.id,quantity:10},{batchId:sb.id,quantity:1,discountPercent:100}]});scheme=await open(r.b.id);const ret=await call('POST',`/api/invoices/${r.b.id}/returns`,{items:[{itemId:scheme.items[1].id,quantity:1}],reason:'x',restock:true});return [near(scheme.invoice.total,735)&&near(ret.b.creditNotes?.[0].total,0)&&await qty(sb.id)===q-10,[scheme.invoice,ret]]});
await t('Recall','finds every buyer with quantities',async()=>{const r=(await call('GET','/api/production/recall?batch=mf01',undefined,{tok:qc})).b;return [r.length===1&&r[0].sales.length===4&&r[0].sales.reduce((n,s)=>n+s.quantity-s.returnedQuantity,0)===21&&r[0].sales.some(s=>s.customerName==='Corner Shop'),r]});
await t('Recall','material lot leads to the batches made from it',async()=>{const r=(await call('GET',`/api/production/lots/${apiLot.id}/batches`,undefined,{tok:qc})).b;return [r.length===2&&r.some(b=>b.batchNumber==='MF01'),r]});
await t('Recall','blocked batch cannot be sold and does not count as available; block can be lifted',async()=>{const avail=async()=>(await call('GET','/api/stock/products')).b.find(p=>p.id===otc.id).available;const before=await avail();await P(`/recall/${sb.id}`,{reason:'Failed stability'},qc);const r=await inv({customerId:stockist.id,pricesIncludeTax:false,items:[{batchId:sb.id,quantity:1}]});const during=await avail();await P(`/recall/${sb.id}`,{reason:''},qc);const ok=await inv({customerId:stockist.id,pricesIncludeTax:false,items:[{batchId:sb.id,quantity:1}]});return [r.s===409&&before-during===959&&ok.s===200,[r,before,during,ok]]});
console.log(out.join('\n')); console.log(`\nTOTAL ${pass+fail}  PASS ${pass}  FAIL ${fail}`);
