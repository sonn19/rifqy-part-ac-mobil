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
const productSeo = {
  "1cf1fc448cf0880a19d2": [
    "Kompresor AC Toyota Avanza Old CG",
    "Kompresor untuk Avanza generasi lama dengan penanda katalog CG. Kirim foto label kompresor lama serta tahun dan tipe mobil agar toko bisa mencocokkan kode part, dudukan, dan pulley.",
    [],
    "ciri-kompresor-ac-rusak.html"
  ],
  "33b5a23ea12e5a123ecf": [
    "Evaporator AC Toyota Avanza",
    "Sebelum memesan, cocokkan kode part, bentuk sambungan pipa, dimensi, dan posisi pemasangan dengan evaporator lama. Sertakan tahun produksi dan tipe Avanza saat menghubungi toko.",
    [],
    "ciri-evaporator-ac-bocor.html"
  ],
  "99a42df9854e1eb08c09": [
    "Evaporator AC Honda New Brio",
    "Produk ini tercatat sebagai New Brio. Kirim tahun produksi dan foto sambungan evaporator lama untuk membedakannya dari pilihan katalog yang tercatat sebagai Freed, Brio, dan Mobilio.",
    [
      "09b66436f8da26f5a918"
    ],
    "ciri-evaporator-ac-bocor.html"
  ],
  "eace6d9ae4a13a3c820a": [
    "Evaporator AC Depan Toyota Innova",
    "Produk ini tercatat untuk posisi depan. Sebutkan tahun, tipe, dan posisi part saat bertanya karena katalog juga memiliki pilihan belakang dan pilihan yang tercatat sebagai New Innova.",
    [
      "8f75c5a75398821312e2",
      "277f5f0a79e80a11c879"
    ],
    "ciri-evaporator-ac-bocor.html"
  ],
  "8f75c5a75398821312e2": [
    "Evaporator AC Belakang Toyota Innova",
    "Produk ini tercatat untuk posisi belakang. Sebelum membeli, kirim foto sambungan dan label evaporator lama agar toko dapat membedakannya dari part depan dan pilihan New Innova belakang.",
    [
      "eace6d9ae4a13a3c820a",
      "e99c949d52e848fe092c"
    ],
    "ciri-evaporator-ac-bocor.html"
  ]
};
const productTitle = p => productSeo[hash(p.id)]?.[0] || p.name;
const urls=['','artikel/'];const groups=new Map();
const page=(title,path,body,data,description=title+' - katalog spare part AC mobil, cek kode part dan harga retail.')=>'<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | Part AC Mobil</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+base+path+'"><style>body{font:16px/1.65 system-ui;color:#222;max-width:850px;margin:auto;padding:24px}a{color:#176047}img{max-width:100%;max-height:320px}li{margin:10px 0}</style>'+(data?'<script type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>':'')+'<script async src="https://www.googletagmanager.com/gtag/js?id=G-VPDMK8BCCN"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag("js",new Date());gtag("config","G-VPDMK8BCCN",{allow_google_signals:false});document.addEventListener("click",function(e){const a=e.target.closest("a");if(a&&new URL(a.href).hostname==="wa.me")gtag("event","whatsapp_click",{link_domain:"wa.me"});},true);</script></head><body><header><a href="/">Part AC Mobil</a> · <a href="/kategori/">Kategori</a></header><main><h1>'+esc(title)+'</h1>'+body+'</main><footer><a href="/artikel/">Tips AC Mobil</a></footer></body></html>';
const products=rows.filter(p=>typeof p.id==='string'&&typeof p.name==='string'&&typeof p.sku==='string'&&Number.isFinite(p.retail)&&p.retail>=0);
if(products.length!==rows.length)throw Error('Unexpected catalog data');
await fs.rm('produk',{recursive:true,force:true});await fs.rm('kategori',{recursive:true,force:true});await fs.mkdir('produk');await fs.mkdir('kategori');
const productsByKey = new Map(products.map(p => [hash(p.id), p]));
function productGuide(details) {
  if (!details) return '';
  const [, description, relatedKeys, guide] = details;
  const related = relatedKeys.flatMap(key => {
    const product = productsByKey.get(key);
    return product ? ['<li><a href="/produk/'+key+'.html">'+esc(productTitle(product))+'</a></li>'] : [];
  });
  return '<section><h2>Cek kecocokan sebelum membeli</h2><p>'+esc(description)+'</p>'
    + (related.length ? '<h2>Pilihan lain di katalog</h2><ul>'+related.join('')+'</ul>' : '')
    + '<p><a href="/artikel/'+guide+'">Baca panduan pemeriksaan AC mobil</a></p></section>';
}
for(const p of products){const details=productSeo[hash(p.id)];const title=productTitle(p);const path='produk/'+hash(p.id)+'.html';const category=p.category||'Lainnya';const image=typeof p.image_url==='string'&&/^https:\/\//i.test(p.image_url)?p.image_url:null;const data={'@context':'https://schema.org','@type':'Product',name:title,...(details?{description:details[1]}:{}),sku:p.sku,...(p.brand?{brand:{'@type':'Brand',name:p.brand}}:{}),...(image?{image}:{}),offers:{'@type':'Offer',price:p.retail,priceCurrency:'IDR',availability:'https://schema.org/'+(p.available?'InStock':'OutOfStock'),url:base+path}};const body=(image?'<img src="'+esc(image)+'" alt="'+esc(productTitle(p))+'">':'')+'<p>Kode part: '+esc(p.sku)+'</p><p>Merek: '+esc(p.brand||'-')+'</p><p>Kategori: '+esc(category)+'</p><p>Kecocokan: '+esc(p.fit||'Konfirmasi kepada admin')+'</p><p>Harga retail: Rp '+p.retail.toLocaleString('id-ID')+'</p><p>'+(p.available?'Tersedia':'Belum tersedia')+' — konfirmasi stok dan harga terkini.</p><a href="https://wa.me/6282125439160?text='+encodeURIComponent('Halo, saya ingin menanyakan '+p.name+' ('+p.sku+')')+'">Tanya via WhatsApp</a> · <a href="/#katalog">Katalog terkini</a>';await fs.writeFile(path,page(title,path,body+productGuide(details),data,details?.[1]));urls.push(path);if(!groups.has(category))groups.set(category,[]);groups.get(category).push({path,p});}
const list=a=>'<ul>'+a.map(x=>'<li><a href="/'+x.path+'">'+esc(productTitle(x.p))+' — '+esc(x.p.sku)+'</a></li>').join('')+'</ul>';
let links=[];for(const [name,items] of groups){const path='kategori/'+slug(name)+'-'+hash(name).slice(0,8)+'.html';await fs.writeFile(path,page(name+' AC Mobil',path,list(items)));urls.push(path);links.push('<li><a href="/'+path+'">'+esc(name)+'</a></li>');}
await fs.writeFile('kategori/index.html',page('Kategori Spare Part AC Mobil','kategori/','<ul>'+links.join('')+'</ul>'));urls.push('kategori/');
const pricePath='daftar-harga.html';
await fs.writeFile(pricePath,page('Daftar Harga Spare Part AC Mobil',pricePath,'<p>Harga retail per unit berdasarkan katalog terakhir. Konfirmasi harga dan stok sebelum memesan.</p><ul>'+products.slice().sort((a,b)=>a.name.localeCompare(b.name,'id')).map(p=>'<li><a href="/produk/'+hash(p.id)+'.html">'+esc(productTitle(p))+'</a> — Rp '+p.retail.toLocaleString('id-ID')+' · '+(p.available?'Tersedia':'Belum tersedia')+'</li>').join('')+'</ul>'));urls.push(pricePath);
for(const file of await fs.readdir('artikel'))if(file.endsWith('.html')&&file!=='index.html')urls.push('artikel/'+file);
await fs.writeFile('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+base+u+'</loc></url>').join('\n')+'</urlset>');console.log('Generated '+products.length+' products, '+groups.size+' categories');
