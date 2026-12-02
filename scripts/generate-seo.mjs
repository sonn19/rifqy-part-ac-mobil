import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base='https://partacmobil.my.id/';
const source=await fs.readFile('catalog.js','utf8');
const api=source.match(/const PUBLIC_API='([^']+)'/)[1], key=source.match(/const PUBLIC_KEY='([^']+)'/)[1];
const response=await fetch(api,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:'{}'});
if(!response.ok)throw Error('Catalog HTTP '+response.status);
const rows=await response.json();
if(!Array.isArray(rows)||!rows.length)throw Error('Empty catalog; preserving previous pages');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash=s=>createHash('sha256').update(String(s)).digest('hex').slice(0,20);
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'part';
const urls=['','artikel/'];const groups=new Map();
const page=(title,path,body,data)=>'<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | Part AC Mobil</title><meta name="description" content="'+esc(title+' - katalog spare part AC mobil, cek kode part dan harga retail.')+'"><link rel="canonical" href="'+base+path+'"><style>body{font:16px/1.65 system-ui;color:#222;max-width:850px;margin:auto;padding:24px}a{color:#176047}img{max-width:100%;max-height:320px}li{margin:10px 0}</style>'+(data?'<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>':'')+'</head><body><header><a href="/">Part AC Mobil</a> · <a href="/kategori/">Kategori</a></header><main><h1>'+esc(title)+'</h1>'+body+'</main><footer><a href="/artikel/">Tips AC Mobil</a></footer></body></html>';
const products=rows.filter(p=>typeof p.id==='string'&&typeof p.name==='string'&&typeof p.sku==='string'&&Number.isFinite(p.retail)&&p.retail>=0);
if(products.length!==rows.length)throw Error('Unexpected catalog data');
await fs.rm('produk',{recursive:true,force:true});await fs.rm('kategori',{recursive:true,force:true});await fs.mkdir('produk');await fs.mkdir('kategori');
for(const p of products){const path='produk/'+hash(p.id)+'.html';const category=p.category||'Lainnya';const image=typeof p.image_url==='string'&&/^https:\/\//i.test(p.image_url)?p.image_url:null;const data={'@context':'https://schema.org','@type':'Product',name:p.name,sku:p.sku,...(p.brand?{brand:{'@type':'Brand',name:p.brand}}:{}),...(image?{image}:{}),offers:{'@type':'Offer',price:p.retail,priceCurrency:'IDR',availability:'https://schema.org/'+(p.available?'InStock':'OutOfStock'),url:base+path}};const body=(image?'<img src="'+esc(image)+'" alt="'+esc(p.name)+'">':'')+'<p>Kode part: '+esc(p.sku)+'</p><p>Merek: '+esc(p.brand||'-')+'</p><p>Kategori: '+esc(category)+'</p><p>Kecocokan: '+esc(p.fit||'Konfirmasi kepada admin')+'</p><p>Harga retail: Rp '+p.retail.toLocaleString('id-ID')+'</p><p>'+(p.available?'Tersedia':'Belum tersedia')+' — konfirmasi stok dan harga terkini.</p><a href="https://wa.me/6282125439160?text='+encodeURIComponent('Halo, saya ingin menanyakan '+p.name+' ('+p.sku+')')+'">Tanya via WhatsApp</a> · <a href="/#katalog">Katalog terkini</a>';await fs.writeFile(path,page(p.name,path,body,data));urls.push(path);if(!groups.has(category))groups.set(category,[]);groups.get(category).push({path,p});}
const list=a=>'<ul>'+a.map(x=>'<li><a href="/'+x.path+'">'+esc(x.p.name)+' — '+esc(x.p.sku)+'</a></li>').join('')+'</ul>';
let links=[];for(const [name,items] of groups){const path='kategori/'+slug(name)+'-'+hash(name).slice(0,8)+'.html';await fs.writeFile(path,page(name+' AC Mobil',path,list(items)));urls.push(path);links.push('<li><a href="/'+path+'">'+esc(name)+'</a></li>');}
await fs.writeFile('kategori/index.html',page('Kategori Spare Part AC Mobil','kategori/','<ul>'+links.join('')+'</ul>'));urls.push('kategori/');
const pricePath='daftar-harga.html';
await fs.writeFile(pricePath,page('Daftar Harga Spare Part AC Mobil',pricePath,'<p>Harga retail per unit berdasarkan katalog terakhir. Konfirmasi harga dan stok sebelum memesan.</p><ul>'+products.slice().sort((a,b)=>a.name.localeCompare(b.name,'id')).map(p=>'<li><a href="/produk/'+hash(p.id)+'.html">'+esc(p.name)+'</a> — Rp '+p.retail.toLocaleString('id-ID')+' · '+(p.available?'Tersedia':'Belum tersedia')+'</li>').join('')+'</ul>'));urls.push(pricePath);
for(const file of await fs.readdir('artikel'))if(file.endsWith('.html')&&file!=='index.html')urls.push('artikel/'+file);
await fs.writeFile('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+base+u+'</loc></url>').join('\n')+'</urlset>');console.log('Generated '+products.length+' products, '+groups.size+' categories');
