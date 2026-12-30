// NODE_PATH must include Playwright, as for tests/browser/shop-tour.cjs.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1400,height:2200}});
    await page.goto(pathToFileURL(require.resolve('../index.html')).href+'#shop');
    const rows=await page.evaluate(async()=>{
      const host=document.createElement('main');
      const root=host.attachShadow({mode:'open'});
      root.innerHTML=`<style>
        :host{display:block;width:1400px;padding:0;margin:0}
        article{padding:22px;background:#0b1c31;font:600 15px/1.25 system-ui;color:white}
        section{display:grid;gap:5px;margin-top:6px}section+section{margin-top:15px}
        b{color:#8eeddf;font-size:18px}span{display:grid;grid-template-rows:74px auto 23px;place-items:center;min-width:0;background:#183652;border-radius:8px;text-align:center;padding:3px 2px}
        img{width:100%;height:70px;object-fit:contain}strong{color:#ffcf68}
      </style><article></article>`;
      document.body.replaceChildren(host);
      const rows=[];
      for(const [kind,label] of Object.entries({sticks:'Клюшки',pucks:'Шайбы',helmets:'Шлемы',visors:'Визоры',goalie:'Вратарь',skates:'Коньки',gloves:'Перчатки',practice:'Тренировочная форма',mascot:'Талисман',rink:'Ледовая площадка',arena:'Табло и свет',terrace:'Фан-зона'})){
        const row=document.createElement('section'),title=document.createElement('b');
        const prices=[];
        for(let i=0;;i++){
          const item=Equipment.product(kind,i);if(!item)break;
          const card=document.createElement('span'),price=document.createElement('strong'),image=new Image();
          let svg=item.art;
          if(Equipment.stock[kind]){
            const source=new DOMParser().parseFromString(lokoArt[kind],'image/svg+xml').documentElement;
            const model=source.querySelector('#item-'+i);model.removeAttribute('transform');
            source.replaceChildren(source.querySelector('defs'),model);
            source.setAttribute('viewBox','-96 -102 192 192');
            svg=new XMLSerializer().serializeToString(source);
          }
          image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
          price.textContent=item.price+' ★';prices.push(item.price);
          card.append(image,item.name,price);row.append(card);
        }
        row.style.gridTemplateColumns=`repeat(${prices.length},1fr)`;
        title.textContent=label+'  ·  '+prices.length;
        root.querySelector('article').append(title,row);
        rows.push([label,prices.length,Math.min(...prices),Math.max(...prices),prices.reduce((a,b)=>a+b,0)]);
      }
      await Promise.all([...root.querySelectorAll('img')].map(img=>img.decode()));
      return rows;
    });
    console.table(rows);
    await page.locator('article').screenshot({path:path.resolve(__dirname,'../wiki/images/shop.png')});
  }finally{await browser.close()}
})();
