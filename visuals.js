export const paths={atlas:'assets/v2/atlas.avif',extra:'assets/v3/extra.avif',promos:'assets/v2/promos.avif',catcher:'assets/v2/catcher.avif',hero:'assets/update/pluggy-game-banner-v2.jpg',stage:'assets/v2/stage.avif',showroom:'assets/v3/showroom.avif',brand:'assets/v3/brand.webp',hammer:'assets/v3/hammer-pluggy.avif',pluggy:'assets/pose2.webp',guide:'assets/pose1.webp',celebrate:'assets/pose2.webp',appLogo:'assets/festive/app-logo.webp',festiveProducts:'assets/festive/products.webp',sign0:'assets/update/buster-red.webp',sign1:'assets/update/buster-green.webp'};
export const images={};

export const products=[{"name": "โน้ตบุ๊ก", "src": "assets/update/products/product-01.webp"}, {"name": "ทีวี", "src": "assets/update/products/product-02.webp"}, {"name": "หูฟัง", "src": "assets/update/products/product-03.webp"}, {"name": "หูฟังไร้สาย", "src": "assets/update/products/product-04.webp"}, {"name": "มือถือ", "src": "assets/update/products/product-05.webp"}, {"name": "แท็บเล็ต", "src": "assets/update/products/product-06.webp"}, {"name": "สมาร์ทวอตช์", "src": "assets/update/products/product-07.webp"}, {"name": "จอยเกม", "src": "assets/update/products/product-08.webp"}, {"name": "เครื่องเล่นเกม", "src": "assets/update/products/product-09.webp"}, {"name": "โดรน", "src": "assets/update/products/product-12.webp"}, {"name": "ลำโพงบลูทูธ", "src": "assets/update/products/product-13.webp"}, {"name": "ตู้เย็น", "src": "assets/update/products/product-14.webp"}, {"name": "เครื่องซักผ้า", "src": "assets/update/products/product-15.webp"}, {"name": "เครื่องอบผ้า", "src": "assets/update/products/product-16.webp"}, {"name": "แอร์", "src": "assets/update/products/product-17.webp"}, {"name": "เครื่องฟอกอากาศ", "src": "assets/update/products/product-18.webp"}, {"name": "พัดลม", "src": "assets/update/products/product-19.webp"}, {"name": "ไมโครเวฟ", "src": "assets/update/products/product-20.webp"}, {"name": "หม้อหุงข้าว", "src": "assets/update/products/product-21.webp"}, {"name": "หม้ออบลมร้อน", "src": "assets/update/products/product-22.webp"}, {"name": "เตาแม่เหล็กไฟฟ้า", "src": "assets/update/products/product-23.webp"}, {"name": "กาต้มน้ำ", "src": "assets/update/products/product-24.webp"}, {"name": "เครื่องปั่น", "src": "assets/update/products/product-25.webp"}, {"name": "เครื่องดูดฝุ่น", "src": "assets/update/products/product-26.webp"}, {"name": "หุ่นยนต์ดูดฝุ่น", "src": "assets/update/products/product-27.webp"}, {"name": "เครื่องรีดไอน้ำ", "src": "assets/update/products/product-28.webp"}, {"name": "เครื่องโกนหนวด", "src": "assets/update/products/product-29.webp"}, {"name": "ไดร์เป่าผม", "src": "assets/update/products/product-30.webp"}, {"name": "ที่หนีบผม", "src": "assets/update/products/product-31.webp"}];
export const applianceNames=products.map(p=>p.name);
export const productImages=[];
const loads=new Map();
function image(path,key){const cacheKey=(key||'')+':'+path;if(loads.has(cacheKey))return loads.get(cacheKey);const task=(async()=>{const i=new Image();if(path.startsWith('https:'))i.crossOrigin='anonymous';i.src=path;await i.decode();if(key)images[key]=i;return i})();loads.set(cacheKey,task);task.catch(()=>loads.delete(cacheKey));return task}
export async function loadGameAssets(id,background){if(id==='express')return;if(id==='hunt'){await Promise.all([image(background),image('assets/update/hunt-pluggy.webp'),image('assets/update/hunt-powerbuy-logo.webp'),...products.map(p=>image(p.src))]);return;}const keys=id==='catch'?['atlas','extra','catcher','appLogo']:id==='shuffle'||id==='run'?['atlas','guide']:['atlas','hammer'];await Promise.all([...(background?[image(background)]:[]),...keys.map(k=>image(paths[k],k)),...(id==='catch'?products.map(async(p,n)=>{productImages[n]=await image(p.src)}):id==='buster'?busterItems.map(p=>image(p.src)):[])]);}
// Kept for older imports; home never downloads game sprites eagerly.
export const ready=Promise.resolve();
export function productSprite(index){const p=products[index];return `<img class="product-sprite" src="${p.src}" alt="${p.name}" width="320" height="320">`}
export function drawProduct(ctx,index,x,y,size){const im=productImages[index];if(im)ctx.drawImage(im,x-size/2,y-size/2,size,size)}
export function sprite(index,{promo=false,classes='',label=''}={}){const festive=index>=32,extra=index>=16&&!festive,n=promo||festive?2:4,i=festive?index-32:extra?index-16:index,x=i%n,y=Math.floor(i/n);return `<span role="img" aria-label="${label}" data-sprite="${index}" class="sprite ${promo?'promo':''} ${extra?'extra':''} ${festive?'festive-product':''} ${classes}" style="--sx:${x/(n-1)*100}%;--sy:${y/(n-1)*100}%"></span>`}
export function drawSprite(ctx,index,x,y,size,promo=false){const festive=index>=32,extra=index>=16&&!festive,im=images[promo?'promos':festive?'festiveProducts':extra?'extra':'atlas'];if(!im)return;const n=promo||festive?2:4,i=festive?index-32:extra?index-16:index,sw=im.width/n,sh=im.height/n;ctx.drawImage(im,i%n*sw,Math.floor(i/n)*sh,sw,sh,x-size/2,y-size/2,size,size)}

export const busterItems=[
{name:'แอร์',src:'assets/update/products/product-17.webp',hit:true},
{name:'ตู้เย็น',src:'assets/update/products/product-14.webp',hit:true},
{name:'ทีวี',src:'assets/update/products/product-02.webp',hit:true},
{name:'มือถือ',src:'assets/update/products/product-05.webp',hit:true},
{name:'หูฟัง',src:'assets/update/products/product-03.webp',hit:true},
{name:'เตารีด',src:'assets/products-v2/iron.webp',hit:true},
{name:'เกม',src:'assets/update/products/product-09.webp',hit:true},
{name:'เสื้อผ้า',src:'assets/products-v2/clothing.webp',hit:false},
{name:'หนังสือ',src:'assets/products-v2/book.webp',hit:false},
{name:'ก๋วยเตี๋ยว',src:'assets/products-v2/noodles.webp',hit:false},
{name:'ต้นไม้',src:'assets/products-v2/plant.webp',hit:false}];
export const busterReady=Promise.resolve();
export const loadScoreAssets=()=>Promise.all(['showroom','celebrate'].map(k=>image(paths[k],k)));
