(() => {
'use strict';

const K={
  users:'dl_users_v3',
  session:'dl_session_v3',
  datasets:'dl_datasets_v3',
  active:'dl_active_v3',
  messages:'dl_messages_v3',
  chart:'dl_chart_v3',
  hypothesis:'dl_hypothesis_v1'
};

const appPages=[
  'overview.html',
  'profile.html',
  'quality.html',
  'cleaning.html',
  'statistics.html',
  'correlation.html',
  'visualization.html',
  'insights.html',
  'dashboard.html',
  'datasets.html',
  'report.html',
  'contact.html'
];

const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const page=()=>location.pathname.split('/').pop()||'index.html';

const read=(k,d)=>{
  try{
    return JSON.parse(localStorage.getItem(k))??d
  }catch{
    return d
  }
};

const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
}[c]));

const toast=(msg,ok=true)=>{
  let t=$('#dlToast');

  if(!t){
    t=document.createElement('div');
    t.id='dlToast';
    t.className='toast';
    document.body.appendChild(t);
  }

  t.textContent=msg;
  t.style.background=ok?'#233b4b':'#8b3030';

  requestAnimationFrame(()=>{
    t.classList.add('show')
  });

  setTimeout(()=>{
    t.classList.remove('show')
  },2600);
};

function session(){
  return read(K.session,null)
}

function guard(){
  if(appPages.includes(page())&&!session()){
    location.replace('login.html');
    return false
  }

  if((page()==='login.html'||page()==='register.html')&&session()){
    location.replace('overview.html');
    return false
  }

  return true
}

function auth(){

  if(page()==='register.html'){

    const f=$('form');
    const b=$('.primary');

    if(!f||!b)return;

    b.type='submit';

    f.addEventListener('submit',e=>{
      e.preventDefault();

      const i=$$('input',f);
      const full=i[0].value.trim();
      const user=i[1].value.trim();
      const email=i[2].value.trim().toLowerCase();
      const pass=i[3].value;

      if(
        full.length<2||
        user.length<3||
        pass.length<4
      ){
        return toast(
          'أدخل بيانات صحيحة، وكلمة مرور 4 أحرف على الأقل.',
          false
        )
      }

      let users=read(K.users,[]);

      if(
        users.some(
          x=>x.username.toLowerCase()===user.toLowerCase()
        )
      ){
        return toast(
          'اسم المستخدم موجود مسبقاً.',
          false
        )
      }

      if(users.some(x=>x.email===email)){
        return toast(
          'البريد الإلكتروني مستخدم مسبقاً.',
          false
        )
      }

      users.push({
        id:Date.now(),
        fullName:full,
        username:user,
        email,
        password:pass,
        createdAt:new Date().toISOString()
      });

      write(K.users,users);

      toast(
        'تم إنشاء الحساب بنجاح. يمكنك تسجيل الدخول.'
      );

      setTimeout(()=>{
        location.href='login.html'
      },700);
    })
  }

  if(page()==='login.html'){

    const f=$('form');
    const b=$('.primary');

    if(!f||!b)return;

    b.type='submit';

    f.addEventListener('submit',e=>{
      e.preventDefault();

      const i=$$('input',f);

      const u=i[0].value.trim().toLowerCase();
      const p=i[1].value;

      const user=read(K.users,[]).find(
        x=>
          (
            x.username.toLowerCase()===u||
            x.email===u
          )&&
          x.password===p
      );

      if(!user){
        return toast(
          'اسم المستخدم أو كلمة المرور غير صحيحة.',
          false
        )
      }

      write(K.session,{
        id:user.id,
        username:user.username,
        fullName:user.fullName,
        loginAt:new Date().toISOString()
      });

      location.href='overview.html'
    })
  }
}

function shell(){

  if(!appPages.includes(page()))return;

  const s=session();

  const header=$('header');

  if(header){

    let menu=document.createElement('button');

    menu.className='mobile-menu';
    menu.type='button';

    menu.setAttribute(
      'aria-label',
      'فتح القائمة'
    );

    menu.textContent='☰';

    header.prepend(menu);

    let chip=document.createElement('span');

    chip.className='user-chip';

    chip.textContent=
      s?`مرحباً، ${s.fullName}`:'';

    $('.header-actions',header)?.prepend(chip);

    menu.onclick=()=>{
      $('.sidebar')?.classList.toggle('open');
      $('.sidebar-backdrop')?.classList.toggle('open')
    }
  }

  let back=document.createElement('div');

  back.className='sidebar-backdrop';

  document.body.appendChild(back);

  back.onclick=()=>{
    $('.sidebar')?.classList.remove('open');
    back.classList.remove('open')
  };

  $$('.sidebar a.danger').forEach(a=>
    a.onclick=e=>{
      e.preventDefault();

      localStorage.removeItem(K.session);

      location.href='login.html'
    }
  );

  $$('.sidebar nav a').forEach(a=>
    a.onclick=()=>{
      $('.sidebar')?.classList.remove('open')
    }
  )
}


/* ============================================================
   CSV
   ============================================================ */

function splitCSV(line){

  let a=[];
  let v='';
  let q=false;

  for(let i=0;i<line.length;i++){

    let c=line[i];

    if(c==='"'){

      if(q&&line[i+1]==='"'){
        v+='"';
        i++
      }else{
        q=!q
      }

    }else if(c===','&&!q){

      a.push(v.trim());
      v='';

    }else{

      v+=c
    }
  }

  a.push(v.trim());

  return a
}


function parseCSV(t){

  t=String(t||'')
    .replace(/^\uFEFF/,'')
    .replace(/\r/g,'');

  let lines=t
    .split('\n')
    .filter(x=>x.trim());

  if(lines.length<2){
    throw Error(
      'ملف CSV لا يحتوي على بيانات كافية.'
    )
  }

  let h=splitCSV(lines[0]);

  if(!h.length){
    throw Error(
      'تعذر قراءة عناوين أعمدة CSV.'
    )
  }

  return lines
    .slice(1)
    .map(l=>{

      let v=splitCSV(l);
      let o={};

      h.forEach((k,i)=>{
        let key=String(k||`Column_${i+1}`).trim();

        if(!key){
          key=`Column_${i+1}`
        }

        o[key]=v[i]??''
      });

      return o

    })
    .filter(row=>
      Object.values(row).some(v=>
        String(v).trim()!==''
      )
    )
}


/* ============================================================
   JSON
   ============================================================ */

function parseJSON(t){

  let x;

  try{
    x=JSON.parse(t)
  }catch{
    throw Error(
      'ملف JSON غير صالح أو يحتوي على خطأ في الصيغة.'
    )
  }

  if(Array.isArray(x)){

    if(!x.length){
      throw Error(
        'ملف JSON لا يحتوي على سجلات.'
      )
    }

    return x
  }

  if(
    x&&
    typeof x==='object'&&
    Array.isArray(x.data)
  ){

    if(!x.data.length){
      throw Error(
        'ملف JSON لا يحتوي على سجلات.'
      )
    }

    return x.data
  }

  throw Error(
    'JSON يجب أن يكون مصفوفة سجلات أو يحتوي على مصفوفة باسم data.'
  )
}


/* ============================================================
   EXCEL
   ============================================================ */

async function parseExcel(file){

  if(typeof XLSX==='undefined'){

    throw Error(
      'مكتبة Excel غير محملة. أضف مكتبة SheetJS إلى index.html.'
    )
  }

  let buffer=await file.arrayBuffer();

  let workbook;

  try{

    workbook=XLSX.read(buffer,{
      type:'array',
      cellDates:true
    });

  }catch(error){

    throw Error(
      'تعذر قراءة ملف Excel. تأكد أن الملف صالح.'
    )
  }

  if(
    !workbook||
    !workbook.SheetNames||
    !workbook.SheetNames.length
  ){

    throw Error(
      'ملف Excel لا يحتوي على أي Sheet.'
    )
  }

  const firstSheetName=
    workbook.SheetNames[0];

  const sheet=
    workbook.Sheets[firstSheetName];

  if(!sheet){

    throw Error(
      'تعذر الوصول إلى أول Sheet في ملف Excel.'
    )
  }

  let rows=XLSX.utils.sheet_to_json(
    sheet,
    {
      defval:'',
      raw:false
    }
  );

  if(!Array.isArray(rows)||!rows.length){

    throw Error(
      'أول Sheet في ملف Excel لا يحتوي على بيانات.'
    )
  }

  rows=rows.map(row=>{

    let clean={};

    Object.keys(row).forEach((key,index)=>{

      let newKey=String(key||'').trim();

      if(!newKey){
        newKey=`Column_${index+1}`
      }

      clean[newKey]=row[key]??''
    });

    return clean
  });

  return {
    rows,
    sheetName:firstSheetName,
    sheetNames:[...workbook.SheetNames]
  }
}


/* ============================================================
   قراءة أي ملف مدعوم
   ============================================================ */

async function parseFile(file){

  const name=file.name.toLowerCase();

  if(name.endsWith('.csv')){

    const text=await file.text();

    return {
      rows:parseCSV(text),
      sheetName:null,
      sheetNames:[]
    }
  }

  if(name.endsWith('.json')){

    const text=await file.text();

    return {
      rows:parseJSON(text),
      sheetName:null,
      sheetNames:[]
    }
  }

  if(
    name.endsWith('.xlsx')||
    name.endsWith('.xls')
  ){

    return await parseExcel(file)
  }

  throw Error(
    'نوع الملف غير مدعوم. استخدم CSV أو JSON أو XLSX أو XLS.'
  )
}


/* ============================================================
   Dataset
   ============================================================ */

function datasets(){
  return read(K.datasets,[])
}

function active(){

  let ds=datasets();
  let id=read(K.active,null);

  return ds.find(x=>x.id===id)||ds[0]||null
}

function saveDS(ds){

  let all=datasets();

  let i=all.findIndex(
    x=>x.id===ds.id
  );

  if(i>=0){
    all[i]=ds
  }else{
    all.unshift(ds)
  }

  write(K.datasets,all);
  write(K.active,ds.id)
}


/* ============================================================
   واجهة رفع الملفات
   ============================================================ */

function updateUploadInputs(){

  const accept='*/*';

  $$('input[type=file]').forEach(input=>{

    input.setAttribute(
      'accept',
      accept
    );

    input.removeAttribute('capture');

  });


  $$('label.upload-mini').forEach(label=>{

    const text=
      label.textContent
        .replace(/\s+/g,' ')
        .trim()
        .toLowerCase();

    if(
      text.includes('csv')||
      text.includes('dataset')||
      text.includes('رفع')
    ){

      const input=$('input[type=file]',label);

      if(!input)return;

      if(
        label.id==='pageFile'||
        input.id==='pageFile'
      ){

        label.childNodes.forEach(node=>{
          if(node.nodeType===Node.TEXT_NODE){
            node.textContent=
              ' رفع CSV / JSON / Excel ';
          }
        });

      }else{

        label.childNodes.forEach(node=>{
          if(node.nodeType===Node.TEXT_NODE){
            node.textContent=
              ' رفع Dataset (CSV / JSON / Excel) ';
          }
        })
      }
    }
  });


  const noDataText=$('.no-data .muted');

  if(noDataText){

    noDataText.textContent=
      'ارفع ملف CSV أو JSON أو Excel من صفحة نظرة عامة أو مكتبة البيانات أولاً.'
  }
}


/* ============================================================
   رفع الملفات
   ============================================================ */

function uploads(){

  $$('input[type=file]').forEach(inp=>{

    if(inp.dataset.dlUploadBound==='1'){
      return
    }

    inp.dataset.dlUploadBound='1';

    inp.addEventListener('change',async()=>{

      const f=inp.files?.[0];

      if(!f)return;

      const name=f.name.toLowerCase();

      const allowed=
        name.endsWith('.csv')||
        name.endsWith('.json')||
        name.endsWith('.xlsx')||
        name.endsWith('.xls');

      if(!allowed){

        toast(
          'نوع الملف غير مدعوم. استخدم CSV أو JSON أو XLSX أو XLS.',
          false
        );

        inp.value='';

        return
      }

      if(f.size===0){

        toast(
          'الملف فارغ.',
          false
        );

        inp.value='';

        return
      }

      toast(
        `جاري قراءة الملف: ${f.name}`
      );

      try{

        const result=
          await parseFile(f);

        const rows=result.rows;

        if(!Array.isArray(rows)||!rows.length){

          throw Error(
            'لا توجد سجلات قابلة للتحليل في الملف.'
          )
        }

        const ds={

          id:Date.now(),

          name:f.name,

          type:f.name
            .split('.')
            .pop()
            .toUpperCase(),

          rows,

          createdAt:new Date().toISOString(),

          owner:session()?.id,

          sheetName:
            result.sheetName||null,

          sheetNames:
            result.sheetNames||[]
        };

        saveDS(ds);

        let extra='';

        if(
          result.sheetName&&
          result.sheetNames?.length>1
        ){

          extra=
            ` — تم اختيار أول Sheet: ${result.sheetName}`
        }

        toast(
          `تم رفع ${rows.length} سجل${extra}`
        );

        setTimeout(()=>{
          location.reload()
        },500);

      }catch(e){

        console.error(
          'DataLens file upload error:',
          e
        );

        toast(
          e?.message||
          'تعذر قراءة الملف.',
          false
        );

      }finally{

        inp.value='';
      }

    })
  })
}


/* ============================================================
   أدوات التحليل
   ============================================================ */

const cols=r=>
  r.length?Object.keys(r[0]):[];

const missing=v=>
  v===''||
  v===null||
  v===undefined||
  String(v).trim()==='';

const nums=(r,k)=>
  r
    .filter(x=>!missing(x[k]))
    .map(x=>Number(x[k]))
    .filter(Number.isFinite);

const mean=a=>
  a.length?
    a.reduce((s,x)=>s+x,0)/a.length:
    0;

const med=a=>{

  if(!a.length)return 0;

  let b=[...a]
    .sort((x,y)=>x-y);

  let m=Math.floor(b.length/2);

  return b.length%2?
    b[m]:
    (b[m-1]+b[m])/2
};

const sd=a=>{

  if(a.length<2)return 0;

  let m=mean(a);

  return Math.sqrt(
    a.reduce(
      (s,x)=>s+(x-m)**2,
      0
    )/(a.length-1)
  )
};

const q=(a,p)=>{

  if(!a.length)return 0;

  let b=[...a]
    .sort((x,y)=>x-y);

  let i=(b.length-1)*p;

  let l=Math.floor(i);
  let h=Math.ceil(i);

  return l===h?
    b[l]:
    b[l]+(b[h]-b[l])*(i-l)
};


function stats(a){

  let freq=new Map();

  a.forEach(x=>{
    freq.set(x,(freq.get(x)||0)+1)
  });

  let maxFrequency=Math.max(...freq.values());
  let modes=[...freq.entries()]
    .filter(([,count])=>count===maxFrequency)
    .map(([value])=>value);

  let avg=mean(a);
  let sumSquares=a.reduce(
    (sum,x)=>sum+(x-avg)**2,
    0
  );

  let populationVariance=sumSquares/a.length;
  let sampleVariance=a.length>1?
    sumSquares/(a.length-1):
    null;

  let min=a.reduce((m,x)=>Math.min(m,x),Infinity);
  let max=a.reduce((m,x)=>Math.max(m,x),-Infinity);
  let q1=q(a,.25);
  let q3=q(a,.75);

  return {
    n:a.length,
    mean:avg,
    median:med(a),
    mode:maxFrequency===1?
      'لا يوجد منوال':
      modes.join('، '),
    modeFrequency:maxFrequency,
    populationVariance,
    sampleVariance,
    populationSd:Math.sqrt(populationVariance),
    sampleSd:sampleVariance===null?
      null:
      Math.sqrt(sampleVariance),
    sd:sampleVariance===null?
      null:
      Math.sqrt(sampleVariance),
    min,
    q1,
    q3,
    max,
    range:max-min,
    iqr:q3-q1
  }
}


function logGamma(z){
  const coefficients=[
    676.5203681218851,
    -1259.1392167224028,
    771.3234287776531,
    -176.6150291621406,
    12.507343278686905,
    -0.13857109526572012,
    9.984369578019572e-6,
    1.5056327351493116e-7
  ];
  if(z<.5)return Math.log(Math.PI)-Math.log(Math.sin(Math.PI*z))-logGamma(1-z);
  z-=1;
  let x=.99999999999980993;
  coefficients.forEach((value,index)=>{x+=value/(z+index+1);});
  const t=z+7.5;
  return .5*Math.log(2*Math.PI)+(z+.5)*Math.log(t)-t+Math.log(x);
}

function betaContinuedFraction(a,b,x){
  const maxIterations=200,epsilon=3e-14,minValue=1e-300;
  const qab=a+b,qap=a+1,qam=a-1;
  let c=1,d=1-qab*x/qap;
  if(Math.abs(d)<minValue)d=minValue;
  d=1/d;
  let h=d;
  for(let m=1;m<=maxIterations;m++){
    const m2=2*m;
    let aa=m*(b-m)*x/((qam+m2)*(a+m2));
    d=1+aa*d;if(Math.abs(d)<minValue)d=minValue;
    c=1+aa/c;if(Math.abs(c)<minValue)c=minValue;
    d=1/d;h*=d*c;
    aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));
    d=1+aa*d;if(Math.abs(d)<minValue)d=minValue;
    c=1+aa/c;if(Math.abs(c)<minValue)c=minValue;
    d=1/d;
    const delta=d*c;h*=delta;
    if(Math.abs(delta-1)<epsilon)break;
  }
  return h;
}

function regularizedBeta(x,a,b){
  if(x<=0)return 0;
  if(x>=1)return 1;
  const factor=Math.exp(
    logGamma(a+b)-logGamma(a)-logGamma(b)+
    a*Math.log(x)+b*Math.log1p(-x)
  );
  if(x<(a+1)/(a+b+2)){
    return factor*betaContinuedFraction(a,b,x)/a;
  }
  return 1-factor*betaContinuedFraction(b,a,1-x)/b;
}

function twoTailedTPValue(t,df){
  if(!(df>0)||Number.isNaN(t))return null;
  if(!Number.isFinite(t))return 0;
  const x=df/(df+t*t);
  return Math.max(0,Math.min(1,regularizedBeta(x,df/2,.5)));
}

function oneSampleTTest(values,nullMean,alpha){
  if(values.length<2)return {error:'يلزم وجود قيمتين رقميتين على الأقل.'};
  const summary=stats(values);
  const difference=summary.mean-nullMean;
  const standardError=summary.sampleSd/Math.sqrt(values.length);
  let t, p;
  if(standardError===0){
    t=difference===0?0:(difference>0?Infinity:-Infinity);
    p=difference===0?1:0;
  }else{
    t=difference/standardError;
    p=twoTailedTPValue(t,values.length-1);
  }
  return {
    kind:'one',
    n:values.length,
    mean:summary.mean,
    sd:summary.sampleSd,
    nullMean,
    t,
    df:values.length-1,
    p,
    alpha,
    significant:p!==null&&p<alpha
  };
}

function normalTwoTailedP(z){
  const x=Math.abs(z)/Math.SQRT2;
  const t=1/(1+.5*x);
  const tau=t*Math.exp(
    -x*x-1.26551223+
    t*(1.00002368+
    t*(.37409196+
    t*(.09678418+
    t*(-.18628806+
    t*(.27886807+
    t*(-1.13520398+
    t*(1.48851587+
    t*(-.82215223+
    t*.17087277))))))))
  );
  return Math.max(0,Math.min(1,tau));
}

function oneSampleZTest(values,nullMean,populationSd,alpha){
  if(values.length<2)return {error:'يلزم وجود قيمتين رقميتين على الأقل.'};
  if(!(populationSd>0)||!Number.isFinite(populationSd))return {error:'أدخل انحرافاً معيارياً مجتمعياً معروفاً أكبر من صفر لاختبار Z.'};
  const sampleMean=mean(values);
  const z=(sampleMean-nullMean)/(populationSd/Math.sqrt(values.length));
  const p=normalTwoTailedP(z);
  return {
    kind:'z',
    n:values.length,
    mean:sampleMean,
    nullMean,
    populationSd,
    z,
    p,
    alpha,
    significant:p<alpha
  };
}

function welchTTest(first,second,alpha){
  if(first.length<2||second.length<2)return {error:'يلزم وجود قيمتين رقميتين على الأقل في كل مجموعة.'};
  const a=stats(first),b=stats(second);
  const v1=a.sampleVariance,v2=b.sampleVariance;
  const term1=v1/first.length,term2=v2/second.length;
  const standardError=Math.sqrt(term1+term2);
  let t,df,p;
  if(standardError===0){
    const difference=a.mean-b.mean;
    t=difference===0?0:(difference>0?Infinity:-Infinity);
    df=first.length+second.length-2;
    p=difference===0?1:0;
  }else{
    t=(a.mean-b.mean)/standardError;
    const denominator=(term1*term1)/(first.length-1)+(term2*term2)/(second.length-1);
    df=(term1+term2)*(term1+term2)/denominator;
    p=twoTailedTPValue(t,df);
  }
  return {
    kind:'welch',
    n1:first.length,n2:second.length,
    mean1:a.mean,mean2:b.mean,
    t,df,p,alpha,
    significant:p!==null&&p<alpha
  };
}

function regularizedGammaQ(a,x){
  if(!(a>0)||x<0)return null;
  if(x===0)return 1;
  if(x===Infinity)return 0;
  if(x<a+1){
    let term=1/a,sum=term,ap=a;
    for(let n=1;n<=300;n++){
      ap++;
      term*=x/ap;
      sum+=term;
      if(Math.abs(term)<Math.abs(sum)*3e-14)break;
    }
    const p=sum*Math.exp(-x+a*Math.log(x)-logGamma(a));
    return Math.max(0,Math.min(1,1-p));
  }
  const maxIterations=300,epsilon=3e-14,minValue=1e-300;
  let b=x+1-a,c=1/minValue,d=1/b,h=d;
  for(let i=1;i<=maxIterations;i++){
    const an=-i*(i-a);
    b+=2;
    d=an*d+b;if(Math.abs(d)<minValue)d=minValue;
    c=b+an/c;if(Math.abs(c)<minValue)c=minValue;
    d=1/d;
    const delta=d*c;h*=delta;
    if(Math.abs(delta-1)<epsilon)break;
  }
  const q=Math.exp(-x+a*Math.log(x)-logGamma(a))*h;
  return Math.max(0,Math.min(1,q));
}

function chiSquareIndependence(rows,columnA,columnB,alpha){
  const validPairs=rows.map(row=>[
    String(row[columnA]??'').trim(),
    String(row[columnB]??'').trim()
  ]).filter(pair=>pair[0]!==''&&pair[1]!=='');
  if(!validPairs.length)return {error:'لا توجد سجلات مشتركة صالحة للمتغيرين المحددين.'};
  const categoriesA=[...new Set(validPairs.map(pair=>pair[0]))];
  const categoriesB=[...new Set(validPairs.map(pair=>pair[1]))];
  if(categoriesA.length<2||categoriesB.length<2)return {error:'اختبار كاي تربيع يحتاج فئتين على الأقل في كل متغير.'};
  const matrix=categoriesA.map(()=>categoriesB.map(()=>0));
  const total=validPairs.length;
  validPairs.forEach(pair=>{
    const i=categoriesA.indexOf(pair[0]),j=categoriesB.indexOf(pair[1]);
    matrix[i][j]++;
  });
  const rowTotals=matrix.map(row=>row.reduce((sum,value)=>sum+value,0));
  const columnTotals=categoriesB.map((_,j)=>matrix.reduce((sum,row)=>sum+row[j],0));
  let statistic=0,smallExpected=0;
  matrix.forEach((row,i)=>{
    row.forEach((observed,j)=>{
      const expected=rowTotals[i]*columnTotals[j]/total;
      if(expected<5)smallExpected++;
      statistic+=(observed-expected)**2/expected;
    });
  });
  const df=(categoriesA.length-1)*(categoriesB.length-1);
  const p=regularizedGammaQ(df/2,statistic/2);
  return {kind:'chi',columnA,columnB,categoriesA,categoriesB,matrix,total,statistic,df,p,alpha,smallExpected,significant:p<alpha};
}

function oneWayAnova(groups,alpha){
  const valid=groups.filter(group=>group.values.length>=2);
  if(valid.length<2)return {error:'تحليل ANOVA يحتاج مجموعتين على الأقل، وبكل مجموعة قيمتين رقميتين على الأقل.'};
  const totalN=valid.reduce((sum,group)=>sum+group.values.length,0);
  const overallMean=valid.reduce((sum,group)=>sum+group.values.reduce((s,x)=>s+x,0),0)/totalN;
  let between=0,within=0;
  const summaries=valid.map(group=>{
    const n=group.values.length,groupMean=mean(group.values);
    between+=n*(groupMean-overallMean)**2;
    within+=group.values.reduce((sum,value)=>sum+(value-groupMean)**2,0);
    return {label:group.label,n,mean:groupMean};
  });
  const dfBetween=valid.length-1,dfWithin=totalN-valid.length;
  const msBetween=between/dfBetween,msWithin=within/dfWithin;
  const F=msWithin===0?(msBetween===0?0:Infinity):msBetween/msWithin;
  const p=F===Infinity?0:regularizedBeta(dfWithin/(dfWithin+dfBetween*F),dfWithin/2,dfBetween/2);
  return {kind:'anova',groups:summaries,totalN,dfBetween,dfWithin,F,p,alpha,significant:p<alpha};
}

function setupHypothesisTests(rows,numericKeys,ds){
  const testType=$('#hypothesisTest');
  const valueColumn=$('#hypothesisValue');
  const nullMean=$('#hypothesisMean');
  const populationSd=$('#hypothesisSigma');
  const groupColumn=$('#hypothesisGroup');
  const groupA=$('#hypothesisGroupA');
  const groupB=$('#hypothesisGroupB');
  const categoryA=$('#hypothesisCategoryA');
  const categoryB=$('#hypothesisCategoryB');
  const alphaSelect=$('#hypothesisAlpha');
  const runButton=$('#runHypothesis');
  const result=$('#hypothesisResult');
  if(!testType||!valueColumn||!runButton||!result)return;

  valueColumn.innerHTML=numericKeys.map(key=>'<option value="'+esc(key)+'">'+esc(key)+'</option>').join('');
  const fillGroups=()=>{
    const selected=valueColumn.value;
    const availableGroups=cols(rows).filter(column=>column!==selected);
    groupColumn.innerHTML=availableGroups.map(key=>'<option value="'+esc(key)+'">'+esc(key)+'</option>').join('');
    const key=groupColumn.value||availableGroups[0]||'';
    const categories=key?[...new Set(rows.map(row=>String(row[key]??'').trim()).filter(value=>value!==''))]:[];
    const options=categories.map(value=>'<option value="'+esc(value)+'">'+esc(value)+'</option>').join('');
    groupA.innerHTML=options;
    groupB.innerHTML=options;
    if(categories.length>1)groupB.selectedIndex=1;
  };
  const fillCategoryColumns=()=>{
    const available=cols(rows);
    const options=available.map(key=>'<option value="'+esc(key)+'">'+esc(key)+'</option>').join('');
    categoryA.innerHTML=options;
    categoryB.innerHTML=options;
    if(available.length>1)categoryB.selectedIndex=1;
  };
  const fillCategoryValues=()=>{
    const key=groupColumn.value;
    const categories=key?[...new Set(rows.map(row=>String(row[key]??'').trim()).filter(value=>value!==''))]:[];
    const options=categories.map(value=>'<option value="'+esc(value)+'">'+esc(value)+'</option>').join('');
    groupA.innerHTML=options;groupB.innerHTML=options;
    if(categories.length>1)groupB.selectedIndex=1;
  };
  const updateMode=()=>{
    const mode=testType.value;
    $$('.hypothesis-one-sample').forEach(node=>node.hidden=!(mode==='one'||mode==='z'));
    $$('.hypothesis-z').forEach(node=>node.hidden=mode!=='z');
    $$('.hypothesis-two-sample').forEach(node=>node.hidden=mode!=='welch');
    $$('.hypothesis-group-column').forEach(node=>node.hidden=!(mode==='welch'||mode==='anova'));
    $$('.hypothesis-anova').forEach(node=>node.hidden=mode!=='anova');
    $$('.hypothesis-chi').forEach(node=>node.hidden=mode!=='chi');
    valueColumn.closest('label').hidden=mode==='chi';
    fillGroups();
    fillCategoryColumns();
  };
  testType.addEventListener('change',updateMode);
  valueColumn.addEventListener('change',fillGroups);
  groupColumn.addEventListener('change',fillCategoryValues);
  categoryA.addEventListener('change',()=>{
    if(categoryA.value===categoryB.value){
      const other=cols(rows).find(key=>key!==categoryA.value);
      if(other)categoryB.value=other;
    }
  });
  updateMode();

  runButton.onclick=()=>{
    const alpha=Number(alphaSelect.value);
    const mode=testType.value;
    let test,record={datasetId:ds?.id||null,method:mode,variable:valueColumn.value,groupColumn:groupColumn.value,groupA:groupA.value,groupB:groupB.value,categoryA:categoryA.value,categoryB:categoryB.value,createdAt:new Date().toISOString()};
    if(mode==='one'||mode==='z'){
      const mu=Number(nullMean.value);
      if(!Number.isFinite(mu))return toast('أدخل قيمة صحيحة للمتوسط المفترض H₀.',false);
      if(mode==='z'){
        const sigma=Number(populationSd.value);
        test=oneSampleZTest(nums(rows,valueColumn.value),mu,sigma,alpha);
      }else{
        test=oneSampleTTest(nums(rows,valueColumn.value),mu,alpha);
      }
    }else if(mode==='welch'){
      const groupKey=groupColumn.value,a=groupA.value,b=groupB.value;
      if(!groupKey||!a||!b||a===b)return toast('اختر مجموعتين مختلفتين للمقارنة.',false);
      const first=rows.filter(row=>String(row[groupKey]??'').trim()===a).map(row=>row[valueColumn.value]);
      const second=rows.filter(row=>String(row[groupKey]??'').trim()===b).map(row=>row[valueColumn.value]);
      test=welchTTest(
        first.filter(value=>!missing(value)&&Number.isFinite(Number(value))).map(Number),
        second.filter(value=>!missing(value)&&Number.isFinite(Number(value))).map(Number),
        alpha
      );
    }else if(mode==='anova'){
      const groupKey=groupColumn.value;
      const labels=[...new Set(rows.map(row=>String(row[groupKey]??'').trim()).filter(value=>value!==''))];
      const groups=labels.map(label=>({
        label,
        values:rows.filter(row=>String(row[groupKey]??'').trim()===label)
          .map(row=>row[valueColumn.value])
          .filter(value=>!missing(value)&&Number.isFinite(Number(value)))
          .map(Number)
      }));
      test=oneWayAnova(groups,alpha);
    }else{
      if(!categoryA.value||!categoryB.value||categoryA.value===categoryB.value)return toast('اختر متغيرين فئويين مختلفين.',false);
      test=chiSquareIndependence(rows,categoryA.value,categoryB.value,alpha);
    }
    if(test.error){
      result.innerHTML='<p class="muted">'+esc(test.error)+'</p>';
      return;
    }
    record.result=test;
    write(K.hypothesis,record);
    const fmt=value=>Number.isFinite(value)?value.toFixed(5):(value===Infinity?'∞':value===-Infinity?'−∞':'—');
    const decision=test.significant?'نرفض الفرضية الصفرية H₀':'لا نرفض الفرضية الصفرية H₀';
    let title='',details='',statistic='',dfText='',warning='';
    if(test.kind==='one'||test.kind==='z'||test.kind==='welch'){
      title=test.kind==='one'?'One-Sample T-Test':test.kind==='z'?'One-Sample Z-Test':'Welch Two-Sample T-Test';
      details=(test.kind==='one'||test.kind==='z')?
        '<p>حجم العينة: <b>'+test.n+'</b> — المتوسط: <b>'+fmt(test.mean)+'</b></p><p>المتوسط المفترض: <b>'+fmt(test.nullMean)+'</b></p>'+(test.kind==='z'?'<p>الانحراف المعياري للمجتمع (σ): <b>'+fmt(test.populationSd)+'</b></p>':''): 
        '<p>المجموعة الأولى: <b>'+esc(record.groupA)+'</b> (n='+test.n1+', mean='+fmt(test.mean1)+')</p><p>المجموعة الثانية: <b>'+esc(record.groupB)+'</b> (n='+test.n2+', mean='+fmt(test.mean2)+')</p>';
      statistic=(test.kind==='z'?'Z = '+fmt(test.z):'T = '+fmt(test.t));
      dfText=test.kind==='z'?'التوزيع الطبيعي المعياري':'df = '+fmt(test.df);
    }else if(test.kind==='anova'){
      title='One-Way ANOVA';
      details='<p>عدد المجموعات: <b>'+test.groups.length+'</b> — إجمالي المشاهدات: <b>'+test.totalN+'</b></p>'+
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>المجموعة</th><th>n</th><th>المتوسط</th></tr></thead><tbody>'+
        test.groups.map(group=>'<tr><td>'+esc(group.label)+'</td><td>'+group.n+'</td><td>'+fmt(group.mean)+'</td></tr>').join('')+
        '</tbody></table></div>';
      statistic='F = '+fmt(test.F);
      dfText='df بين المجموعات = '+test.dfBetween+'، وداخل المجموعات = '+test.dfWithin;
    }else{
      title='Chi-Square Test of Independence';
      details='<p>المتغيران: <b>'+esc(test.columnA)+'</b> و <b>'+esc(test.columnB)+'</b> — عدد السجلات: <b>'+test.total+'</b></p>'+
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>'+esc(test.columnA)+' / '+esc(test.columnB)+'</th>'+test.categoriesB.map(value=>'<th>'+esc(value)+'</th>').join('')+'</tr></thead><tbody>'+
        test.matrix.map((row,i)=>'<tr><th>'+esc(test.categoriesA[i])+'</th>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+
        '</tbody></table></div>';
      statistic='χ² = '+fmt(test.statistic);
      dfText='df = '+test.df;
      if(test.smallExpected)warning='<p class="muted">تنبيه: '+test.smallExpected+' خلية متوقع فيها أقل من 5؛ قد يكون تقريب كاي تربيع غير مناسب لهذه البيانات.</p>';
    }
    result.innerHTML=
      '<h3>نتائج '+title+'</h3>'+details+
      '<p>'+statistic+' — '+dfText+'</p>'+
      '<p>القيمة الاحتمالية (p-value): <b>'+fmt(test.p)+'</b></p>'+
      '<p>مستوى الدلالة (α): <b>'+test.alpha+'</b></p>'+
      '<h3>'+decision+'</h3>'+warning+
      '<p class="muted">القرار مبني على مقارنة p-value بمستوى الدلالة. اختبارات T وANOVA وChi-square هنا ثنائية الطرف أو ذات ذيل علوي حسب الاختبار.</p>';
  };
}


function corrRows(rows,a,b){

  let pairs=rows
    .map(r=>{
      if(missing(r[a])||missing(r[b])){
        return null;
      }

      let x=Number(r[a]);
      let y=Number(r[b]);

      return Number.isFinite(x)&&Number.isFinite(y)?
        [x,y]:
        null;
    })
    .filter(x=>x!==null);

  if(pairs.length<2)return 0;

  let x=pairs.map(z=>z[0]);
  let y=pairs.map(z=>z[1]);

  let mx=mean(x);
  let my=mean(y);

  let n=0;
  let dx=0;
  let dy=0;

  for(let i=0;i<x.length;i++){

    let A=x[i]-mx;
    let B=y[i]-my;

    n+=A*B;
    dx+=A*A;
    dy+=B*B;
  }

  return dx&&dy?
    n/Math.sqrt(dx*dy):
    0
}


function pairCorrelation(rows,a,b,method='pearson'){

  const pairs=rows.map(row=>{
    if(missing(row[a])||missing(row[b]))return null;
    const x=Number(row[a]);
    const y=Number(row[b]);
    return Number.isFinite(x)&&Number.isFinite(y)?[x,y]:null;
  }).filter(Boolean);

  if(pairs.length<2)return {value:null,n:pairs.length};

  let x=pairs.map(pair=>pair[0]);
  let y=pairs.map(pair=>pair[1]);

  if(method==='spearman'){
    x=rankValues(x);
    y=rankValues(y);
  }

  const mx=mean(x);
  const my=mean(y);
  let numerator=0,dx=0,dy=0;

  for(let i=0;i<x.length;i++){
    const ax=x[i]-mx;
    const by=y[i]-my;
    numerator+=ax*by;
    dx+=ax*ax;
    dy+=by*by;
  }

  return {
    value:dx>0&&dy>0?numerator/Math.sqrt(dx*dy):null,
    n:pairs.length
  };
}


function rankValues(values){

  const sorted=values.map((value,index)=>({value,index}))
    .sort((a,b)=>a.value-b.value);
  const ranks=Array(values.length);
  let i=0;

  while(i<sorted.length){
    let j=i+1;
    while(j<sorted.length&&sorted[j].value===sorted[i].value)j++;
    const averageRank=((i+1)+j)/2;
    for(let k=i;k<j;k++)ranks[sorted[k].index]=averageRank;
    i=j;
  }

  return ranks;
}


function correlationStrength(value){
  const absolute=Math.abs(value);
  const strength=absolute<0.1?'لا توجد علاقة خطية تُذكر':
    absolute<0.3?'ضعيف':
    absolute<0.5?'ضعيف إلى متوسط':
    absolute<0.7?'متوسط':
    absolute<0.9?'قوي':'قوي جداً';
  return `${strength}، ${value<0?'عكسي':'طردي'}`;
}


function quality(rows){

  const columns=cols(rows);
  const totalCells=rows.length*columns.length;

  let missingCount=0;
  columns.forEach(key=>{
    rows.forEach(row=>{
      if(missing(row[key]))missingCount++;
    });
  });

  const duplicateKeys=new Set();
  let duplicateRows=0;
  rows.forEach(row=>{
    const signature=JSON.stringify(columns.map(key=>row[key]??null));
    if(duplicateKeys.has(signature))duplicateRows++;
    else duplicateKeys.add(signature);
  });

  const numericColumns=columns.filter(key=>nums(rows,key).length>0);
  let invalidNumeric=0;
  let numericObserved=0;
  let outlierCount=0;
  const columnDetails=columns.map(key=>{
    const values=rows.map(row=>row[key]);
    const missingValues=values.filter(missing).length;
    const isNumeric=numericColumns.includes(key);
    let invalid=0,outliers=0,validNumeric=[];
    if(isNumeric){
      values.forEach(value=>{
        if(missing(value))return;
        const number=Number(value);
        if(Number.isFinite(number)){
          numericObserved++;
          validNumeric.push(number);
        }else{
          invalid++;
          invalidNumeric++;
          numericObserved++;
        }
      });
      if(validNumeric.length>=4){
        const q1=q(validNumeric,.25),q3=q(validNumeric,.75),iqr=q3-q1;
        const low=q1-1.5*iqr,high=q3+1.5*iqr;
        outliers=validNumeric.filter(value=>value<low||value>high).length;
        outlierCount+=outliers;
      }
    }
    return {
      name:key,
      type:isNumeric?'رقمي':'فئوي / نصي',
      missing:missingValues,
      invalid,
      outliers,
      observed:values.length-missingValues
    };
  });

  const completeness=totalCells?
    (1-missingCount/totalCells)*100:100;
  const uniqueness=rows.length?
    (1-duplicateRows/rows.length)*100:100;
  const validity=numericObserved?
    (1-invalidNumeric/numericObserved)*100:100;
  const score=Math.round(
    completeness*.4+
    uniqueness*.3+
    validity*.3
  );

  return {
    score,
    completeness:Math.round(completeness*10)/10,
    uniqueness:Math.round(uniqueness*10)/10,
    validity:Math.round(validity*10)/10,
    missing:missingCount,
    duplicates:duplicateRows,
    invalidNumeric,
    outliers:outlierCount,
    rows:rows.length,
    columns:columns.length,
    numericColumns:numericColumns.length,
    columnDetails
  };
}


/* ============================================================
   لا توجد بيانات
   ============================================================ */

function noData(){

  let c=$('.content');

  if(
    c&&
    !$('.no-data',c)
  ){

    let p=document.createElement('div');

    p.className='card no-data';

    p.innerHTML=
      '<h2>لا توجد بيانات</h2>'+
      '<p class="muted">'+
      'ارفع ملف CSV أو JSON أو Excel من صفحة نظرة عامة أو مكتبة البيانات أولاً.'+
      '</p>'+
      '<a class="ghost" href="overview.html">'+
      'الذهاب إلى نظرة عامة'+
      '</a>';

    c.prepend(p)
  }
}


/* ============================================================
   Render
   ============================================================ */

function render(){

  let ds=active();

  let rows=ds?.rows||[];

  if(
    appPages.includes(page())&&
    !rows.length&&
    ![
      'overview.html',
      'datasets.html',
      'contact.html'
    ].includes(page())
  ){

    noData()
  }


  if(
    page()==='overview.html'&&
    rows.length
  ){

    let h=$$('.grid .card h2');

    let c=cols(rows);

    let qq=quality(rows);

    if(h[0])
      h[0].textContent=rows.length;

    if(h[1])
      h[1].textContent=c.length;

    if(h[2])
      h[2].textContent=qq.score+'%';

    $('.content .card .muted')
      ?.insertAdjacentHTML(
        'afterend',
        `<p class="dataset-note">
          <b>الملف النشط:</b> ${esc(ds.name)}
        </p>`
      )
  }


  if(
    page()==='profile.html'&&
    rows.length
  ){

    let tb=$('tbody');

    tb.innerHTML=
      cols(rows)
      .map(k=>{

        let vals=rows.map(
          r=>r[k]
        );

        let m=
          vals.filter(
            missing
          ).length;

        let n=
          nums(rows,k);

        let type=
          n.length>=
          Math.max(
            1,
            vals.filter(
              v=>!missing(v)
            ).length*.7
          )?
          'رقمي':
          'نصي';

        return `
          <tr>
            <td>${esc(k)}</td>
            <td>${type}</td>
            <td>${m}</td>
            <td>${new Set(vals).size}</td>
            <td>
              <span class="badge ${m?'warn':'good'}">
                ${m?'يحتاج مراجعة':'جيد'}
              </span>
            </td>
          </tr>
        `
      })
      .join('')
  }


  if(
    page()==='quality.html'&&
    rows.length
  ){

    const x=quality(rows);
    const scoreCard=$('#qualityScoreCard');
    const issuesCard=$('#qualityIssuesCard');
    const columnsBox=$('#qualityColumns');

    if(scoreCard){
      scoreCard.innerHTML=
        '<h2>درجة جودة البيانات</h2>'+
        '<div class="quality-ring" style="--score:'+x.score+'%"><strong>'+x.score+'%</strong></div>'+
        '<p class="muted">المؤشر الكلي يجمع الاكتمال والتفرّد والصلاحية.</p>'+
        '<div class="quality-breakdown">'+
          '<p>الاكتمال <b>'+x.completeness+'%</b> — وزن 40%</p>'+
          '<p>التفرّد <b>'+x.uniqueness+'%</b> — وزن 30%</p>'+
          '<p>الصلاحية <b>'+x.validity+'%</b> — وزن 30%</p>'+
        '</div>';
    }

    if(issuesCard){
      issuesCard.innerHTML=
        '<h2>ملخص فحوص الجودة</h2>'+
        '<p>عدد السجلات: <b>'+x.rows+'</b></p>'+
        '<p>عدد الأعمدة: <b>'+x.columns+'</b></p>'+
        '<p>الخلايا المفقودة: <b>'+x.missing+'</b></p>'+
        '<p>الصفوف المكررة: <b>'+x.duplicates+'</b></p>'+
        '<p>القيم غير الصالحة في الأعمدة الرقمية: <b>'+x.invalidNumeric+'</b></p>'+
        '<p>القيم الشاذة المحتملة: <b>'+x.outliers+'</b></p>'+
        '<p class="muted">القيم الشاذة مؤشر للمراجعة وليست خطأً مؤكداً، لذلك لا تُخصم من الدرجة.</p>';
    }

    if(columnsBox){
      columnsBox.innerHTML=
        '<div class="table-wrap"><table class="data-table">'+
        '<thead><tr><th>العمود</th><th>النوع</th><th>المفقود</th><th>غير الصالح</th><th>الشاذ المحتمل</th></tr></thead>'+
        '<tbody>'+
        x.columnDetails.map(item=>
          '<tr><td>'+esc(item.name)+'</td><td>'+item.type+'</td><td>'+item.missing+'</td><td>'+item.invalid+'</td><td>'+item.outliers+'</td></tr>'
        ).join('')+
        '</tbody></table></div>';
    }
  }


  if(
    page()==='statistics.html'&&
    rows.length
  ){

    let sel=$('#statsColumn');
    let result=$('#statsResult');

    let keys=
      cols(rows)
      .filter(
        k=>nums(rows,k).length
      );

    sel.innerHTML=
      '<option value="">اختر عموداً رقمياً</option>'+
      keys
        .map(
          k=>`<option value="${esc(k)}">${esc(k)}</option>`
        )
        .join('');

    if(!keys.length){
      result.innerHTML=
        '<p class="muted">لا توجد أعمدة رقمية قابلة للتحليل في مجموعة البيانات الحالية.</p>';
    }

    sel.onchange=()=>{

      if(!sel.value){
        result.innerHTML='';
        return;
      }

      let a=nums(rows,sel.value);

      if(!a.length){
        result.innerHTML=
          '<p class="muted">لا توجد قيم رقمية صالحة في هذا العمود.</p>';
        return;
      }

      let s=stats(a);
      let missingCount=rows.filter(
        r=>missing(r[sel.value])
      ).length;
      let invalidCount=rows.filter(
        r=>!missing(r[sel.value])&&
          !Number.isFinite(Number(r[sel.value]))
      ).length;

      let fmt=v=>Number.isFinite(v)?
        v.toFixed(4):
        '—';

      let cards=[
        ['عدد القيم الرقمية',s.n],
        ['المتوسط الحسابي',fmt(s.mean)],
        ['الوسيط',fmt(s.median)],
        ['المنوال',esc(s.mode)],
        ['أقل قيمة',fmt(s.min)],
        ['أعلى قيمة',fmt(s.max)],
        ['المدى',fmt(s.range)],
        ['الربيع الأول Q1',fmt(s.q1)],
        ['الربيع الثالث Q3',fmt(s.q3)],
        ['المدى الربيعي IQR',fmt(s.iqr)]
      ];

      result.innerHTML=
        `<h3>نتائج العمود: ${esc(sel.value)}</h3>
        <div class="grid">
          ${cards.map(([label,value])=>`
            <div class="card metric">
              <div class="label">${label}</div>
              <div class="value">${value}</div>
            </div>
          `).join('')}
        </div>
        <div class="table-wrap" style="margin-top:16px">
          <table class="data-table">
            <thead>
              <tr><th>المقياس</th><th>قيمة المجتمع</th><th>قيمة العينة</th></tr>
            </thead>
            <tbody>
              <tr><td>التباين</td><td>${fmt(s.populationVariance)}</td><td>${fmt(s.sampleVariance)}</td></tr>
              <tr><td>الانحراف المعياري</td><td>${fmt(s.populationSd)}</td><td>${fmt(s.sampleSd)}</td></tr>
            </tbody>
          </table>
        </div>
        <p class="muted dataset-note">
          إجمالي الصفوف: ${rows.length} |
          القيم المفقودة: ${missingCount} |
          القيم غير الرقمية: ${invalidCount}
        </p>`;
    }

    setupHypothesisTests(rows,keys,ds);
  }


  if(
    page()==='correlation.html'&&
    rows.length
  ){

    const keys=cols(rows).filter(
      k=>nums(rows,k).length>1
    );
    const box=$('#correlationResult');
    const method=$('#correlationMethod');

    const renderCorrelation=()=>{
      if(keys.length<2){
        box.innerHTML='<p class="muted">نحتاج متغيرين رقميين على الأقل لحساب الارتباط.</p>';
        return;
      }

      const selectedMethod=method.value;
      const methodName=selectedMethod==='spearman'?'سبيرمان':'بيرسون';
      const matrixRows=keys.map(a=>{
        const cells=keys.map(b=>{
          const result=pairCorrelation(rows,a,b,selectedMethod);
          const value=result.value===null?'—':result.value.toFixed(3);
          const meaning=result.value===null?
            'غير معرّف: عدد القيم أو التباين غير كافٍ':
            correlationStrength(result.value);
          return `<td title="${esc(meaning)} | عدد الأزواج: ${result.n}">${value}<small class="corr-count">n=${result.n}</small></td>`;
        }).join('');
        return `<tr><th>${esc(a)}</th>${cells}</tr>`;
      }).join('');

      box.innerHTML=`
        <p class="muted">طريقة الحساب: ارتباط ${methodName}. تتراوح قيمة المعامل بين -1 و +1؛ الإشارة تحدد اتجاه العلاقة والقيمة المطلقة تعكس قوتها.</p>
        <div class="table-wrap correlation-scroll">
          <table class="corr-table">
            <thead><tr><th>المتغير</th>${keys.map(k=>`<th>${esc(k)}</th>`).join('')}</tr></thead>
            <tbody>${matrixRows}</tbody>
          </table>
        </div>
        <p class="muted dataset-note">كل خلية تعرض عدد أزواج المشاهدات الصالحة المستخدمة (n). الرمز — يعني أن المعامل غير معرّف بسبب قلة البيانات أو ثبات أحد المتغيرين.</p>
      `;
    };

    if(!method.dataset.bound){
      method.addEventListener('change',renderCorrelation);
      method.dataset.bound='1';
    }
    renderCorrelation();
  }


  if(page()==='datasets.html')
    renderLibrary();

  if(
    page()==='cleaning.html'&&
    rows.length
  )
    renderCleaning(ds);

  if(
    page()==='visualization.html'&&
    rows.length
  )
    renderViz(rows,ds);

  if(
    page()==='insights.html'&&
    rows.length
  )
    renderInsights(rows);

  if(
    page()==='dashboard.html'&&
    rows.length
  )
    renderDashboard(rows,ds);

  if(
    page()==='report.html'&&
    rows.length
  )
    renderReport(rows,ds);

  if(page()==='contact.html')
    renderContact();
}


/* ============================================================
   مكتبة البيانات
   ============================================================ */

function renderLibrary(){

  const tb=$('tbody');
  const all=datasets();
  const aid=active()?.id;
  const compareButton=$('#compareDatasetsBtn');
  const compareResult=$('#datasetCompareResult');

  if(compareButton&&!compareButton.dataset.bound){
    compareButton.onclick=()=>{
      const selected=$$('.dataset-compare:checked').map(input=>Number(input.dataset.id));
      if(selected.length!==2){
        compareResult.innerHTML='<p class="muted">حدد مجموعتي بيانات فقط لإجراء المقارنة.</p>';
        return;
      }
      const current=datasets();
      const first=current.find(item=>item.id===selected[0]);
      const second=current.find(item=>item.id===selected[1]);
      if(!first||!second){
        compareResult.innerHTML='<p class="muted">تعذر العثور على إحدى مجموعتي البيانات المحددتين.</p>';
        return;
      }

      const qa=quality(first.rows),qb=quality(second.rows);
      const columnsA=cols(first.rows),columnsB=cols(second.rows);
      const shared=columnsA.filter(key=>columnsB.includes(key));
      const onlyA=columnsA.filter(key=>!columnsB.includes(key));
      const onlyB=columnsB.filter(key=>!columnsA.includes(key));
      const numericShared=shared.filter(key=>nums(first.rows,key).length>0&&nums(second.rows,key).length>0);
      const fmt=value=>Number.isFinite(value)?value.toFixed(3):'—';
      const metricRows=[
        ['عدد السجلات',first.rows.length,second.rows.length],
        ['عدد الأعمدة',columnsA.length,columnsB.length],
        ['درجة الجودة',qa.score+'%',qb.score+'%'],
        ['الخلايا المفقودة',qa.missing,qb.missing],
        ['الصفوف المكررة',qa.duplicates,qb.duplicates],
        ['القيم الرقمية غير الصالحة',qa.invalidNumeric,qb.invalidNumeric],
        ['القيم الشاذة المحتملة',qa.outliers,qb.outliers]
      ].map(row=>'<tr><th>'+row[0]+'</th><td>'+row[1]+'</td><td>'+row[2]+'</td></tr>').join('');
      const numericRows=numericShared.map(key=>{
        const valuesA=nums(first.rows,key),valuesB=nums(second.rows,key);
        const meanA=mean(valuesA),meanB=mean(valuesB);
        return '<tr><td>'+esc(key)+'</td><td>'+fmt(meanA)+'</td><td>'+fmt(meanB)+'</td><td>'+fmt(meanB-meanA)+'</td></tr>';
      }).join('');

      compareResult.innerHTML=
        '<h3>مقارنة: '+esc(first.name)+' مقابل '+esc(second.name)+'</h3>'+
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>المؤشر</th><th>'+esc(first.name)+'</th><th>'+esc(second.name)+'</th></tr></thead><tbody>'+metricRows+'</tbody></table></div>'+
        '<h3>الأعمدة المشتركة ('+shared.length+')</h3>'+
        '<p>'+ (shared.length?shared.map(esc).join('، '):'لا توجد أعمدة مشتركة.') +'</p>'+
        '<p>أعمدة موجودة فقط في المجموعة الأولى: '+(onlyA.length?onlyA.map(esc).join('، '):'لا يوجد')+'</p>'+
        '<p>أعمدة موجودة فقط في المجموعة الثانية: '+(onlyB.length?onlyB.map(esc).join('، '):'لا يوجد')+'</p>'+
        '<h3>مقارنة متوسطات الأعمدة الرقمية المشتركة</h3>'+
        (numericRows?
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>المتغير</th><th>متوسط الأولى</th><th>متوسط الثانية</th><th>الفرق (الثانية − الأولى)</th></tr></thead><tbody>'+numericRows+'</tbody></table></div>':
          '<p class="muted">لا توجد أعمدة رقمية مشتركة قابلة للمقارنة.</p>')+
        '<p class="muted">المقارنة وصفية؛ اختلاف المتوسطات لا يعني وحده وجود فرق ذي دلالة إحصائية.</p>';
    };
    compareButton.dataset.bound='1';
  }

  if(!all.length){
    if(tb)tb.innerHTML='<tr><td colspan="5">لا توجد ملفات بعد</td></tr>';
    return;
  }

  tb.innerHTML=all.map(d=>
    '<tr>'+
      '<td><input type="checkbox" class="dataset-compare" data-id="'+d.id+'" aria-label="اختيار '+esc(d.name)+' للمقارنة"></td>'+
      '<td>'+esc(d.name)+(d.id===aid?' <span class="badge good">نشط</span>':'')+'</td>'+
      '<td>'+esc(d.type)+'</td>'+
      '<td>'+new Date(d.createdAt).toLocaleString('ar')+'</td>'+
      '<td class="actions">'+
        '<button class="ghost use-ds" data-id="'+d.id+'">استخدام</button>'+
        '<button class="danger del-ds" data-id="'+d.id+'">حذف</button>'+
      '</td>'+
    '</tr>'
  ).join('');

  $$('.dataset-compare').forEach(input=>{
    input.onchange=()=>{
      if($$('.dataset-compare:checked').length>2){
        input.checked=false;
        toast('يمكن مقارنة مجموعتي بيانات فقط في كل مرة.',false);
      }
    };
  });

  $$('.use-ds').forEach(button=>
    button.onclick=()=>{
      write(K.active,Number(button.dataset.id));
      location.reload();
    }
  );

  $$('.del-ds').forEach(button=>
    button.onclick=()=>{
      if(!confirm('حذف الملف؟'))return;
      const id=Number(button.dataset.id);
      const remaining=datasets().filter(item=>item.id!==id);
      write(K.datasets,remaining);
      if(read(K.active,null)===id)write(K.active,remaining[0]?.id||null);
      const savedTest=read(K.hypothesis,null);
      if(savedTest?.datasetId===id)localStorage.removeItem(K.hypothesis);
      location.reload();
    }
  );
}


/* ============================================================
   Cleaning
   ============================================================ */

function renderCleaning(ds){

  let card=$('.content .card');

  card.insertAdjacentHTML(
    'beforeend',
    '<div class="clean-options">'+
      '<label>'+
        '<input id="fillMissing" type="checkbox" checked>'+
        ' معالجة القيم المفقودة'+
      '</label>'+
      '<label>'+
        '<input id="trimText" type="checkbox" checked>'+
        ' إزالة المسافات الزائدة'+
      '</label>'+
    '</div>'+
    '<div id="cleanResult" class="analysis-result muted"></div>'
  );

  let btns=$$('button',card);

  btns[0].onclick=()=>{

    let rows=
      ds.rows.map(
        r=>({...r})
      );

    let c=cols(rows);

    c.forEach(k=>{

      let a=nums(rows,k);

      let replacement=
        a.length?
          mean(a):
          'غير محدد';

      rows.forEach(r=>{

        if(
          $('#trimText')?.checked&&
          typeof r[k]==='string'
        ){
          r[k]=r[k].trim()
        }

        if(
          $('#fillMissing')?.checked&&
          missing(r[k])
        ){
          r[k]=replacement
        }
      })
    });

    rows=[
      ...new Map(
        rows.map(
          r=>[
            JSON.stringify(r),
            r
          ]
        )
      ).values()
    ];

    ds.rows=rows;

    saveDS(ds);

    $('#cleanResult').textContent=
      `تم التنظيف. عدد السجلات الآن: ${rows.length}`;

    toast(
      'تم تنظيف البيانات وحفظ النسخة محلياً'
    )
  };


  btns[1].onclick=()=>{

    ds.rows=[
      ...new Map(
        ds.rows.map(
          r=>[
            JSON.stringify(r),
            r
          ]
        )
      ).values()
    ];

    saveDS(ds);

    toast(
      'تم حذف التكرارات'
    );

    setTimeout(
      ()=>location.reload(),
      300
    )
  }
}


/* ============================================================
   Visualization
   ============================================================ */

function renderViz(rows,ds){

  const card=$('.content .card');
  if(!card)return;

  const builder=$('#chartBuilder');
  if(!builder)return;

  const keys=cols(rows);
  const numeric=keys.filter(key=>nums(rows,key).length>0);
  let chartSequence=0;

  const typeOptions=[
    ['bar','Bar Chart — أعمدة'],
    ['line','Line Chart — خطي'],
    ['pie','Pie Chart — دائري'],
    ['scatter','Scatter Plot — مبعثر'],
    ['histogram','Histogram — مدرج تكراري'],
    ['boxplot','Box Plot — مخطط الصندوق']
  ];

  const makeChart=(config={})=>{
    const id=config.id||('chart-'+Date.now()+'-'+(++chartSequence));
    const item=document.createElement('section');
    item.className='chart-item card';
    item.dataset.chartId=id;
    item.innerHTML=`
      <div class="chart-item-head">
        <h3>رسم بياني <span class="chart-number"></span></h3>
        <button type="button" class="ghost remove-chart">حذف الرسم</button>
      </div>
      <div class="grid chart-fields">
        <label>نوع الرسم
          <select class="chart-type">${typeOptions.map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('')}</select>
        </label>
        <label>المحور X / المتغير
          <select class="chart-x"><option value="">اختر متغيراً</option></select>
        </label>
        <label>المحور Y
          <select class="chart-y"><option value="">اختر متغيراً رقمياً</option></select>
        </label>
      </div>
      <div class="chart-actions">
        <button type="button" class="primary draw-chart">إنشاء الرسم</button>
      </div>
      <canvas class="chart-canvas" width="900" height="360" aria-label="الرسم البياني"></canvas>
    `;

    const type=item.querySelector('.chart-type');
    const sx=item.querySelector('.chart-x');
    const sy=item.querySelector('.chart-y');
    const canvas=item.querySelector('canvas');

    type.value=config.type||'bar';

    const fillAxes=()=>{
      const selectedType=type.value;
      const numericOnly=['scatter','histogram','boxplot'].includes(selectedType);
      const noY=['pie','histogram','boxplot'].includes(selectedType);
      const xKeys=numericOnly?numeric:keys;
      const oldX=sx.value;
      const oldY=sy.value;

      sx.innerHTML='<option value="">اختر متغيراً</option>'+xKeys.map(key=>'<option value="'+esc(key)+'">'+esc(key)+'</option>').join('');
      sy.innerHTML='<option value="">اختر متغيراً رقمياً</option>'+numeric.map(key=>'<option value="'+esc(key)+'">'+esc(key)+'</option>').join('');
      sy.disabled=noY;
      sy.closest('label')?.classList.toggle('field-disabled',noY);

      if(xKeys.includes(config.x||oldX))sx.value=config.x||oldX;
      if(!noY&&numeric.includes(config.y||oldY))sy.value=config.y||oldY;
      if(noY)sy.value='';
      config.x='';
      config.y='';
    };

    fillAxes();
    type.addEventListener('change',()=>{
      config.x=sx.value;
      config.y=sy.value;
      fillAxes();
    });

    sx.addEventListener('change',()=>{config.x=sx.value;});
    sy.addEventListener('change',()=>{config.y=sy.value;});

    item.querySelector('.draw-chart').onclick=()=>{
      draw(canvas,rows,type.value,sx.value,sy.value,ds?.id||null,id);
    };

    item.querySelector('.remove-chart').onclick=()=>{
      item.remove();
      const remaining=read(K.chart,[]);
      const saved=Array.isArray(remaining)?remaining:[];
      write(K.chart,saved.filter(chart=>chart.id!==id));
      renumber();
      if(!builder.querySelector('.chart-item')){
        makeChart();
      }
    };

    builder.querySelector('.chart-list').appendChild(item);
    renumber();
    return item;
  };

  const renumber=()=>{
    builder.querySelectorAll('.chart-item').forEach((item,index)=>{
      const number=item.querySelector('.chart-number');
      if(number)number.textContent=String(index+1);
    });
  };

  builder.innerHTML=`
    <div class="chart-builder-toolbar">
      <div>
        <strong>الرسوم البيانية</strong>
        <p class="muted">أضف رسماً جديداً وحدد نوعه وأعمدته بصورة مستقلة. جميع الرسوم تستخدم مجموعة البيانات المفتوحة حالياً.</p>
      </div>
      <button type="button" class="primary add-chart">+ إضافة رسم</button>
    </div>
    <div class="chart-list"></div>
  `;

  builder.querySelector('.add-chart').onclick=()=>makeChart();
  makeChart();
}

/* ============================================================
   حفظ الرسم البياني للتقرير
   ============================================================ */

function saveChartForReport(
  canvas,
  type,
  xk,
  yk,
  datasetId,
  chartId
){

  if(!canvas)return false;

  try{
    const image=canvas.toDataURL('image/png');
    if(!image||image==='data:,')return false;

    const stored=read(K.chart,[]);
    const charts=Array.isArray(stored)?stored:(stored?.image?[{...stored,id:'legacy-chart'}]:[]);
    const record={
      id:chartId||('chart-'+Date.now()),
      datasetId:datasetId||null,
      type:String(type||''),
      x:xk||'',
      y:yk||'',
      image,
      createdAt:new Date().toISOString()
    };
    const index=charts.findIndex(chart=>chart.id===record.id);
    if(index>=0)charts[index]=record;
    else charts.push(record);
    write(K.chart,charts);
    return true;
  }catch(error){
    console.error('DataLens chart save error:',error);
    return false;
  }
}

/* ============================================================
   حذف الرسم المحفوظ
   ============================================================ */

function clearSavedChart(){

  try{
    localStorage.removeItem(K.chart);
  }catch(error){
    console.error(
      'DataLens chart clear error:',
      error
    );
  }
}


/* ============================================================
   Draw
   ============================================================ */

function draw(
  cv,
  rows,
  type,
  xk,
  yk,
  datasetId,
  chartId
){

  if(!xk){

    return toast(
      'اختر المحور X',
      false
    );

  }

  let ctx=
    cv.getContext('2d');

  if(!ctx){
    return;
  }

  let W=cv.width;
  let H=cv.height;

  ctx.clearRect(
    0,
    0,
    W,
    H
  );

  ctx.fillStyle='#fff';

  ctx.fillRect(
    0,
    0,
    W,
    H
  );

  ctx.fillStyle='#233b4b';

  ctx.font='16px serif';

  const chartType=
    String(type||'')
    .toLowerCase();

  const isScatter=chartType==='scatter';
  const finishAndSave=(savedType=type,savedY=yk)=>{
    const saved=saveChartForReport(cv,savedType,xk,savedY,datasetId,chartId);
    if(saved)toast('تم إنشاء الرسم وحفظه للتقرير');
  };


  /* ============================================================
     PIE CHART
     ============================================================ */

  if(chartType==='pie'){

    let frequency={};

    rows.forEach(r=>{

      let value=
        String(
          r[xk]??''
        ).trim();

      if(value){
        frequency[value]=
          (frequency[value]||0)+1;
      }

    });

    let pieData=
      Object.entries(frequency)
        .sort(
          (a,b)=>b[1]-a[1]
        );

    if(!pieData.length){

      return toast(
        'لا توجد بيانات صالحة للرسم الدائري',
        false
      );

    }

    const maxCategories=8;

    if(pieData.length>maxCategories){

      const main=
        pieData.slice(
          0,
          maxCategories-1
        );

      const other=
        pieData
          .slice(maxCategories-1)
          .reduce(
            (sum,item)=>
              sum+Number(item[1]),
            0
          );

      main.push([
        'أخرى',
        other
      ]);

      pieData=main;
    }

    const total=
      pieData.reduce(
        (sum,item)=>
          sum+Number(item[1]),
        0
      );

    if(!total){

      return toast(
        'لا توجد بيانات صالحة للرسم الدائري',
        false
      );

    }

    const centerX=285;
    const centerY=175;
    const radius=125;

    const pieColors=[
      '#53758a',
      '#6B6240',
      '#8B5E5E',
      '#557C55',
      '#6C6A8F',
      '#9A7352',
      '#4F7D7A',
      '#7B6874'
    ];

    let startAngle=
      -Math.PI/2;

    pieData.forEach(
      (item,index)=>{

        const value=
          Number(item[1])||0;

        const sliceAngle=
          (value/total)*
          Math.PI*2;

        const endAngle=
          startAngle+
          sliceAngle;

        ctx.beginPath();

        ctx.moveTo(
          centerX,
          centerY
        );

        ctx.arc(
          centerX,
          centerY,
          radius,
          startAngle,
          endAngle
        );

        ctx.closePath();

        ctx.fillStyle=
          pieColors[
            index%pieColors.length
          ];

        ctx.fill();

        ctx.strokeStyle='#ffffff';
        ctx.lineWidth=2;

        ctx.stroke();


        const middleAngle=
          startAngle+
          sliceAngle/2;

        const labelRadius=
          radius*0.64;

        const labelX=
          centerX+
          Math.cos(middleAngle)*
          labelRadius;

        const labelY=
          centerY+
          Math.sin(middleAngle)*
          labelRadius;

        const percentage=
          (value/total)*100;


        if(percentage>=5){

          ctx.fillStyle='#ffffff';

          ctx.font=
            'bold 13px serif';

          ctx.textAlign='center';

          ctx.textBaseline='middle';

          ctx.fillText(
            percentage.toFixed(1)+'%',
            labelX,
            labelY
          );

        }

        startAngle=endAngle;

      }
    );


    ctx.textAlign='center';

    ctx.textBaseline='alphabetic';

    ctx.fillStyle='#233b4b';

    ctx.font=
      'bold 17px serif';

    ctx.fillText(
      'توزيع '+xk,
      centerX,
      25
    );


    const legendX=500;

    let legendY=65;

    ctx.font=
      '13px serif';

    ctx.textAlign='left';

    pieData.forEach(
      (item,index)=>{

        const value=
          Number(item[1])||0;

        const percentage=
          (value/total)*100;

        ctx.fillStyle=
          pieColors[
            index%pieColors.length
          ];

        ctx.fillRect(
          legendX,
          legendY-12,
          16,
          16
        );

        ctx.fillStyle='#233b4b';

        ctx.fillText(
          String(item[0])+
          ' — '+
          percentage.toFixed(1)+
          '%',
          legendX+25,
          legendY
        );

        legendY+=28;

      }
    );


    ctx.fillStyle='#66757f';

    ctx.font=
      '12px serif';

    ctx.textAlign='left';

    ctx.fillText(
      'عدد الفئات: '+pieData.length,
      legendX,
      315
    );

    ctx.fillText(
      'إجمالي القيم: '+total,
      legendX,
      335
    );


    finishAndSave(type,'');
    return;
  }


  /* ============================================================
     HISTOGRAM
     ============================================================ */

  if(chartType==='histogram'){
    const values=nums(rows,xk).sort((a,b)=>a-b);
    if(!values.length)return toast('لا توجد قيم رقمية صالحة لإنشاء المدرج التكراري',false);
    const binCount=Math.max(1,Math.min(20,Math.ceil(Math.sqrt(values.length))));
    const min=values[0],max=values[values.length-1];
    const width=max===min?1:(max-min)/binCount;
    const bins=Array.from({length:binCount},(_,i)=>({count:0}));
    values.forEach(value=>{
      const index=max===min?0:Math.min(binCount-1,Math.floor((value-min)/width));
      bins[index].count++;
    });
    const left=65,right=25,top=30,bottom=305;
    const plotWidth=W-left-right,plotHeight=bottom-top;
    const maxCount=Math.max(...bins.map(bin=>bin.count),1);
    ctx.strokeStyle='#9aa8b1';ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(left,bottom);ctx.lineTo(W-right,bottom);ctx.stroke();
    const barWidth=plotWidth/binCount;
    bins.forEach((bin,i)=>{
      const height=bin.count/maxCount*plotHeight;
      const x=left+i*barWidth+2;
      ctx.fillStyle='#53758a';ctx.fillRect(x,bottom-height,Math.max(1,barWidth-4),height);
      if(bin.count){ctx.fillStyle='#233b4b';ctx.font='11px serif';ctx.textAlign='center';ctx.fillText(String(bin.count),x+barWidth/2,bottom-height-5);}
    });
    ctx.fillStyle='#233b4b';ctx.font='14px serif';ctx.textAlign='center';ctx.fillText(xk,W/2,345);
    finishAndSave(type,'');
    return;
  }


  /* ============================================================
     BOX PLOT
     ============================================================ */

  if(chartType==='boxplot'){
    const values=nums(rows,xk).sort((a,b)=>a-b);
    if(values.length<2)return toast('يحتاج مخطط الصندوق إلى قيمتين رقميتين على الأقل',false);
    const summary=stats(values);
    const q1=summary.q1,median=summary.median,q3=summary.q3,iqr=q3-q1;
    const lowerFence=q1-1.5*iqr,upperFence=q3+1.5*iqr;
    const whiskerMin=values.find(value=>value>=lowerFence);
    const whiskerMax=[...values].reverse().find(value=>value<=upperFence);
    const min=values[0],max=values[values.length-1];
    let scaleMin=Math.min(min,q1),scaleMax=Math.max(max,q3);
    if(scaleMin===scaleMax){scaleMin-=1;scaleMax+=1;}
    const left=85,right=35,center=175,plotWidth=W-left-right;
    const x=value=>left+(value-scaleMin)/(scaleMax-scaleMin)*plotWidth;
    ctx.strokeStyle='#9aa8b1';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(left,center);ctx.lineTo(W-right,center);ctx.stroke();
    ctx.strokeStyle='#233b4b';ctx.fillStyle='#e8e5d8';
    ctx.beginPath();ctx.rect(x(q1),center-38,Math.max(2,x(q3)-x(q1)),76);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(x(median),center-38);ctx.lineTo(x(median),center+38);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x(whiskerMin),center);ctx.lineTo(x(q1),center);ctx.moveTo(x(q3),center);ctx.lineTo(x(whiskerMax),center);ctx.stroke();
    [whiskerMin,whiskerMax].forEach(value=>{ctx.beginPath();ctx.moveTo(x(value),center-18);ctx.lineTo(x(value),center+18);ctx.stroke();});
    ctx.fillStyle='#6B6240';
    values.filter(value=>value<lowerFence||value>upperFence).forEach(value=>{ctx.beginPath();ctx.arc(x(value),center,4,0,Math.PI*2);ctx.fill();});
    ctx.fillStyle='#233b4b';ctx.font='13px serif';ctx.textAlign='center';
    ctx.fillText('Min: '+min+' | Q1: '+q1.toFixed(2)+' | Median: '+median.toFixed(2)+' | Q3: '+q3.toFixed(2)+' | Max: '+max,W/2,275);
    ctx.fillText('القيم المتطرفة: '+values.filter(value=>value<lowerFence||value>upperFence).length,W/2,310);
    ctx.fillText(xk,W/2,345);
    finishAndSave(type,'');
    return;
  }


  /* ============================================================
     SCATTER PLOT
     ============================================================ */

  if(isScatter){

    if(!yk){

      return toast(
        'اختر المحور Y للرسم المبعثر',
        false
      );

    }

    let data=
      rows
        .map(r=>[
          missing(r[xk])?NaN:Number(r[xk]),
          missing(r[yk])?NaN:Number(r[yk])
        ])
        .filter(
          z=>
            Number.isFinite(z[0])&&
            Number.isFinite(z[1])
        );

    if(!data.length){

      return toast(
        'لا توجد بيانات رقمية صالحة للرسم المبعثر',
        false
      );

    }

    let xs=
      data.map(
        z=>z[0]
      );

    let ys=
      data.map(
        z=>z[1]
      );

    let minX=
      Math.min(...xs);

    let maxX=
      Math.max(...xs);

    let minY=
      Math.min(...ys);

    let maxY=
      Math.max(...ys);

    if(minX===maxX){

      let pad=
        Math.abs(minX)*0.1||1;

      minX-=pad;
      maxX+=pad;

    }

    if(minY===maxY){

      let pad=
        Math.abs(minY)*0.1||1;

      minY-=pad;
      maxY+=pad;

    }

    const left=70;
    const right=25;
    const top=25;
    const bottom=305;

    const plotWidth=
      W-left-right;

    const plotHeight=
      bottom-top;

    const scaleX=value=>
      left+
      (
        (value-minX)/
        (maxX-minX)
      )*
      plotWidth;

    const scaleY=value=>
      bottom-
      (
        (value-minY)/
        (maxY-minY)
      )*
      plotHeight;

    ctx.strokeStyle='#e2e6e8';
    ctx.lineWidth=1;

    ctx.fillStyle='#66757f';
    ctx.font='12px serif';

    const ticks=5;

    for(
      let i=0;
      i<=ticks;
      i++
    ){

      let ratio=
        i/ticks;

      let py=
        bottom-
        ratio*
        plotHeight;

      ctx.beginPath();

      ctx.moveTo(
        left,
        py
      );

      ctx.lineTo(
        W-right,
        py
      );

      ctx.stroke();

      let yValue=
        minY+
        ratio*
        (maxY-minY);

      ctx.fillText(
        formatAxisNumber(yValue),
        8,
        py+4
      );

      let px=
        left+
        ratio*
        plotWidth;

      ctx.beginPath();

      ctx.moveTo(
        px,
        top
      );

      ctx.lineTo(
        px,
        bottom
      );

      ctx.stroke();

      let xValue=
        minX+
        ratio*
        (maxX-minX);

      ctx.fillText(
        formatAxisNumber(xValue),
        px-15,
        bottom+20
      );

    }

    ctx.strokeStyle='#9aa8b1';
    ctx.lineWidth=1.5;

    ctx.beginPath();

    ctx.moveTo(
      left,
      top
    );

    ctx.lineTo(
      left,
      bottom
    );

    ctx.lineTo(
      W-right,
      bottom
    );

    ctx.stroke();

    ctx.fillStyle='#6B6240';

    data.forEach(
      point=>{

        const x=
          scaleX(
            point[0]
          );

        const y=
          scaleY(
            point[1]
          );

        ctx.beginPath();

        ctx.arc(
          x,
          y,
          4,
          0,
          Math.PI*2
        );

        ctx.fill();

      }
    );

    ctx.fillStyle='#233b4b';
    ctx.font='16px serif';

    ctx.fillText(
      `${xk} × ${yk}`,
      left,
      350
    );

    const saved=
      saveChartForReport(
        cv,
        type,
        xk,
        yk,
        datasetId,
        chartId
      );

    if(saved){

      toast(
        'تم إنشاء الرسم وحفظه للتقرير'
      );

    }

    return;
  }


  /* ============================================================
     BAR / LINE
     ============================================================ */

  let data;

  if(!yk){
    const frequencies=new Map();
    rows.forEach(row=>{
      const label=String(row[xk]??'').trim();
      if(label)frequencies.set(label,(frequencies.get(label)||0)+1);
    });
    const sorted=[...frequencies.entries()].sort((a,b)=>b[1]-a[1]);
    const visible=sorted.slice(0,11);
    if(sorted.length>11)visible.push(['أخرى',sorted.slice(11).reduce((sum,item)=>sum+item[1],0)]);
    data=visible;
  }else{
    const grouped=new Map();
    rows.forEach(row=>{
      const label=String(row[xk]??'').trim();
      if(!label||missing(row[yk]))return;
      const value=Number(row[yk]);
      if(!Number.isFinite(value))return;
      const group=grouped.get(label)||{sum:0,count:0};
      group.sum+=value;group.count++;
      grouped.set(label,group);
    });
    data=[...grouped.entries()].map(([label,group])=>[label,group.sum/group.count]).slice(0,30);
  }

  if(!data.length){

    return toast(
      'لا توجد بيانات صالحة للرسم',
      false
    );

  }

  let max=
    Math.max(
      ...data.map(
        z=>Number(z[1])||0
      ),
      1
    );

  let left=55;
  let bottom=310;

  let w=
    (W-left-20)/
    data.length;

  ctx.strokeStyle='#9aa8b1';

  ctx.beginPath();

  ctx.moveTo(
    left,
    20
  );

  ctx.lineTo(
    left,
    bottom
  );

  ctx.lineTo(
    W-15,
    bottom
  );

  ctx.stroke();

  ctx.fillStyle='#53758a';

  data.forEach(
    (z,i)=>{

      let h=
        (Number(z[1])||0)/
        max*
        250;

      let x=
        left+
        i*w+
        3;

      if(chartType==='line'){

        if(i===0){

          ctx.beginPath();

          ctx.moveTo(
            x,
            bottom-h
          );

        }else{

          ctx.lineTo(
            x,
            bottom-h
          );

          ctx.strokeStyle='#24465b';

          ctx.stroke();

        }

      }else{

        ctx.fillStyle='#53758a';

        ctx.fillRect(
          x,
          bottom-h,
          Math.max(
            3,
            w-6
          ),
          h
        );

      }

    }
  );

  ctx.fillStyle='#233b4b';

  ctx.font='16px serif';

  ctx.fillText(
    `${xk}${yk?' × '+yk+' (متوسط القيمة لكل فئة)':''}`,
    left,
    345
  );

  finishAndSave(type,yk);
}


/* ============================================================
   تنسيق أرقام محاور Scatter Plot
   ============================================================ */

function formatAxisNumber(value){

  if(!Number.isFinite(value)){
    return '';
  }

  const abs=
    Math.abs(value);

  if(
    abs>=1000000||
    (
      abs>0&&
      abs<0.001
    )
  ){

    return value.toExponential(1);

  }

  if(
    Number.isInteger(value)
  ){

    return String(value);

  }

  return Number(
    value.toFixed(2)
  ).toString();
}


/* ============================================================
   Insights
   ============================================================ */

function renderInsights(rows){

  const box=$('.static-placeholder');
  if(!box)return;

  const columns=cols(rows);
  const report=quality(rows);
  const numeric=columns.filter(key=>nums(rows,key).length>1);
  const totalCells=rows.length*columns.length;
  const missingRate=totalCells?report.missing/totalCells*100:0;
  const numericSummaries=numeric.map(key=>{
    const values=nums(rows,key),summary=stats(values);
    return {key,summary};
  });

  const variableRows=numericSummaries.map(item=>
    '<tr><td>'+esc(item.key)+'</td><td>'+item.summary.n+'</td><td>'+item.summary.mean.toFixed(3)+'</td><td>'+item.summary.median.toFixed(3)+'</td><td>'+item.summary.sampleSd.toFixed(3)+'</td></tr>'
  ).join('');

  const categoryInsights=columns.filter(key=>!numeric.includes(key)).map(key=>{
    const counts=new Map();
    rows.forEach(row=>{
      const value=String(row[key]??'').trim();
      if(value)counts.set(value,(counts.get(value)||0)+1);
    });
    const top=[...counts.entries()].sort((a,b)=>b[1]-a[1])[0];
    return top?'<p><b>'+esc(key)+'</b>: الأكثر تكراراً «'+esc(top[0])+'» بعدد '+top[1]+'.</p>':'';
  }).filter(Boolean).slice(0,5).join('');

  let strongest=null;
  for(let i=0;i<numeric.length;i++){
    for(let j=i+1;j<numeric.length;j++){
      const result=pairCorrelation(rows,numeric[i],numeric[j],'pearson');
      if(result.value!==null&&(!strongest||Math.abs(result.value)>Math.abs(strongest.value))){
        strongest={a:numeric[i],b:numeric[j],value:result.value,n:result.n};
      }
    }
  }

  const correlationText=strongest?
    '<p>أقوى ارتباط خطي مرصود بين <b>'+esc(strongest.a)+'</b> و<b>'+esc(strongest.b)+'</b>: معامل Pearson = <b>'+strongest.value.toFixed(3)+'</b>، باستخدام '+strongest.n+' زوجاً صالحاً.</p>':
    '<p class="muted">لا تتوفر أزواج كافية من المتغيرات الرقمية لحساب ارتباط قابل للتفسير.</p>';

  const qualityNotes=[
    '<p>درجة الجودة: <b>'+report.score+'%</b>.</p>',
    '<p>اكتمال الخلايا: <b>'+(100-missingRate).toFixed(1)+'%</b>، وعدد القيم المفقودة '+report.missing+'.</p>',
    '<p>الصفوف المكررة: <b>'+report.duplicates+'</b>.</p>',
    report.invalidNumeric?'<p>قيم غير صالحة في أعمدة رقمية: <b>'+report.invalidNumeric+'</b>.</p>':'',
    report.outliers?'<p>قيم شاذة محتملة تستحق المراجعة: <b>'+report.outliers+'</b>.</p>':''
  ].join('');

  box.style.display='block';
  box.innerHTML=
    '<div class="grid">'+
      '<div class="card metric"><div class="label">عدد السجلات</div><div class="value">'+rows.length+'</div></div>'+
      '<div class="card metric"><div class="label">عدد الأعمدة</div><div class="value">'+columns.length+'</div></div>'+
      '<div class="card metric"><div class="label">الأعمدة الرقمية</div><div class="value">'+numeric.length+'</div></div>'+
      '<div class="card metric"><div class="label">درجة الجودة</div><div class="value">'+report.score+'%</div></div>'+
    '</div>'+
    '<div class="card"><h3>جودة البيانات</h3>'+qualityNotes+'</div>'+
    '<div class="card"><h3>ملخص المتغيرات الرقمية</h3>'+
      (numeric.length?
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>المتغير</th><th>عدد القيم</th><th>المتوسط</th><th>الوسيط</th><th>الانحراف المعياري</th></tr></thead><tbody>'+variableRows+'</tbody></table></div>':
        '<p class="muted">لا توجد متغيرات رقمية كافية لعرض ملخص إحصائي.</p>')+
    '</div>'+
    '<div class="card"><h3>العلاقة بين المتغيرات الرقمية</h3>'+correlationText+'</div>'+
    (categoryInsights?'<div class="card"><h3>أكثر الفئات تكراراً</h3>'+categoryInsights+'</div>':'')+
    '<p class="muted">هذه الرؤى وصفية ومبنية على البيانات المتاحة؛ الارتباط لا يثبت السببية، ولا تمثل النتائج اختباراً للدلالة الإحصائية.</p>';
}


/* ============================================================
   Dashboard
   ============================================================ */

function renderDashboard(rows,ds){

  const container=$('.content');
  if(!container)return;
  const report=quality(rows);
  const keys=cols(rows);
  const numeric=keys.filter(key=>nums(rows,key).length>0);
  const numericSummary=numeric.map(key=>{
    const summary=stats(nums(rows,key));
    const fmt=value=>Number.isFinite(value)?value.toFixed(3):'—';
    return '<tr><td>'+esc(key)+'</td><td>'+summary.n+'</td><td>'+fmt(summary.mean)+'</td><td>'+fmt(summary.median)+'</td><td>'+fmt(summary.sampleSd)+'</td></tr>';
  }).join('');

  const correlations=[];
  const eligible=numeric.filter(key=>nums(rows,key).length>1);
  for(let i=0;i<eligible.length;i++){
    for(let j=i+1;j<eligible.length;j++){
      const item=pairCorrelation(rows,eligible[i],eligible[j],'pearson');
      if(item.value!==null)correlations.push({a:eligible[i],b:eligible[j],value:item.value,n:item.n});
    }
  }
  correlations.sort((a,b)=>Math.abs(b.value)-Math.abs(a.value));
  const correlationRows=correlations.slice(0,5).map(item=>
    '<tr><td>'+esc(item.a)+'</td><td>'+esc(item.b)+'</td><td>'+item.value.toFixed(3)+'</td><td>'+esc(correlationStrength(item.value))+'</td><td>'+item.n+'</td></tr>'
  ).join('');

  container.innerHTML=
    '<div class="grid">'+
      '<div class="card metric"><div class="label">مجموعة البيانات</div><div class="value">'+esc(ds.name)+'</div></div>'+
      '<div class="card metric"><div class="label">السجلات</div><div class="value">'+rows.length+'</div></div>'+
      '<div class="card metric"><div class="label">الأعمدة</div><div class="value">'+keys.length+'</div></div>'+
      '<div class="card metric"><div class="label">الأعمدة الرقمية</div><div class="value">'+numeric.length+'</div></div>'+
      '<div class="card metric"><div class="label">درجة الجودة</div><div class="value">'+report.score+'%</div></div>'+
      '<div class="card metric"><div class="label">الخلايا المفقودة</div><div class="value">'+report.missing+'</div></div>'+
      '<div class="card metric"><div class="label">الصفوف المكررة</div><div class="value">'+report.duplicates+'</div></div>'+
      '<div class="card metric"><div class="label">القيم الرقمية غير الصالحة</div><div class="value">'+report.invalidNumeric+'</div></div>'+
    '</div>'+
    '<div class="grid" style="margin-top:14px">'+
      '<div class="card"><h2>مؤشرات جودة البيانات</h2>'+
        '<p>الاكتمال: <b>'+report.completeness+'%</b></p>'+
        '<p>التفرّد: <b>'+report.uniqueness+'%</b></p>'+
        '<p>الصلاحية الرقمية: <b>'+report.validity+'%</b></p>'+
        '<p>القيم الشاذة المحتملة: <b>'+report.outliers+'</b></p>'+
        '<p class="muted">القيم الشاذة مؤشرات للمراجعة وليست أخطاء مؤكدة.</p>'+
      '</div>'+
      '<div class="card"><h2>روابط التحليل</h2>'+
        '<p><a href="statistics.html">الإحصاءات الوصفية واختبارات الفرضيات</a></p>'+
        '<p><a href="correlation.html">تحليل الارتباط</a></p>'+
        '<p><a href="visualization.html">التصور البياني</a></p>'+
        '<p><a href="insights.html">الرؤى الذكية</a></p>'+
        '<p><a href="report.html">إنشاء التقرير</a></p>'+
      '</div>'+
    '</div>'+
    '<div class="card" style="margin-top:14px"><h2>ملخص المتغيرات الرقمية</h2>'+
      (numericSummary?
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>المتغير</th><th>عدد القيم</th><th>المتوسط</th><th>الوسيط</th><th>الانحراف المعياري للعينة</th></tr></thead><tbody>'+numericSummary+'</tbody></table></div>':
        '<p class="muted">لا توجد أعمدة رقمية قابلة للتحليل.</p>')+
    '</div>'+
    '<div class="card" style="margin-top:14px"><h2>أقوى الارتباطات الخطية</h2>'+
      (correlationRows?
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>المتغير الأول</th><th>المتغير الثاني</th><th>Pearson r</th><th>التفسير</th><th>عدد الأزواج</th></tr></thead><tbody>'+correlationRows+'</tbody></table></div>':
        '<p class="muted">لا توجد أزواج رقمية كافية لحساب معاملات ارتباط قابلة للتفسير.</p>')+
    '</div>';
}


/* ============================================================
   Report — بناء التقرير
   ============================================================ */

function renderReport(rows,ds){

  let card=$('.content .card');

  if(!card)return;

  let qq=quality(rows);

  let keys=cols(rows);

  let num=
    keys.filter(
      k=>nums(rows,k).length
    );

  const statRows=num.map(k=>{

    let s=stats(nums(rows,k));

    return `
      <tr>
        <td>${esc(k)}</td>
        <td>${s.n}</td>
        <td>${s.mean.toFixed(2)}</td>
        <td>${s.median.toFixed(2)}</td>
        <td>${s.sd===null?'—':s.sd.toFixed(2)}</td>
        <td>${s.min.toFixed(2)}</td>
        <td>${s.max.toFixed(2)}</td>
      </tr>
    `

  }).join('');

  card.innerHTML=`

    <div class="report-main-heading">

      <h2>تقرير التحليل</h2>

      <p class="muted">
        تم إنشاء التقرير من مجموعة البيانات النشطة في DataLens.
      </p>

    </div>


    <div
      id="reportSummary"
      class="report-section"
    >

      <b>مجموعة البيانات:</b>
      ${esc(ds.name)}

      <br>

      <b>السجلات:</b>
      ${rows.length}

      |

      <b>الأعمدة:</b>
      ${keys.length}

    </div>


    <div class="report-main-actions">

      <button
        class="primary"
        id="previewReportBtn"
        type="button">

        📄 معاينة التقرير

      </button>

    </div>
  `;


  const previewBtn=$('#previewReportBtn');

  if(previewBtn){

    previewBtn.onclick=()=>{

      openReportPreview(
        rows,
        ds,
        qq,
        keys,
        num,
        statRows
      );

    }

  }
}


/* ============================================================
   Report Preview
   ============================================================ */

function buildReportPaper(
  rows,
  ds,
  qq,
  keys,
  num,
  statRows
){

  const generatedAt=
    new Date().toLocaleString('ar');


  /* ============================================================
     الرسم البياني المحفوظ
     ============================================================ */

  const storedCharts=read(K.chart,[]);
  const savedCharts=Array.isArray(storedCharts)?storedCharts:(storedCharts?.image?[storedCharts]:[]);
  const reportCharts=savedCharts.filter(chart=>
    chart?.image&&(!chart.datasetId||chart.datasetId===ds.id)
  );
  let chartSummary='';

  if(reportCharts.length){
    chartSummary=`
      <div class="report-section report-chart-section">
        <h3>التصور البياني</h3>
        <div class="report-chart-grid">
          ${reportCharts.map((chart,index)=>`
            <div class="report-chart-card">
              <h4>الرسم ${index+1} — ${esc(chart.type||'غير محدد')}</h4>
              <div class="report-chart-info">
                <span>المحور X: <b>${esc(chart.x||'—')}</b></span>
                ${chart.y?'<span>المحور Y: <b>'+esc(chart.y)+'</b></span>':''}
              </div>
              <div class="report-chart-image-wrap">
                <img class="report-chart-image" src="${chart.image}" alt="الرسم البياني ${index+1}">
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }else{
    chartSummary=`
      <div class="report-section report-chart-section">
        <h3>التصور البياني</h3>
        <p>لم يتم إنشاء رسوم بيانية لهذا الملف بعد. انتقل إلى صفحة التصور البياني وأنشئ الرسوم أولاً، ثم عد إلى التقرير.</p>
      </div>
    `;
  }

  /* ============================================================
     الإحصاءات الوصفية
     ============================================================ */

  const numericSummary=
    num.length?
      `
        <div class="report-table-scroll">

          <table class="report-stat-table">

            <thead>

              <tr>
                <th>المتغير</th>
                <th>العدد</th>
                <th>المتوسط</th>
                <th>الوسيط</th>
                <th>الانحراف المعياري</th>
                <th>الأدنى</th>
                <th>الأعلى</th>
              </tr>

            </thead>

            <tbody>
              ${statRows}
            </tbody>

          </table>

        </div>
      `:
      `
        <p>
          لا توجد أعمدة رقمية قابلة للتحليل الإحصائي.
        </p>
      `;


  /* ============================================================
     مصفوفة الارتباط
     ============================================================ */

  const correlationKeys=
    keys.filter(
      k=>nums(rows,k).length>1
    );


  let correlationSummary='';


  if(correlationKeys.length>=2){

    const correlationRows=
      correlationKeys.map(a=>{

        return `
          <tr>

            <th>
              ${esc(a)}
            </th>

            ${correlationKeys.map(b=>{

              const correlation=
                pairCorrelation(
                  rows,
                  a,
                  b,
                  'pearson'
                );
              const value=correlation.value===null?'—':correlation.value.toFixed(3);

              return `
                <td title="عدد الأزواج الصالحة: ${correlation.n}">
                  ${value}
                </td>
              `;

            }).join('')}

          </tr>
        `;

      }).join('');


    const correlationHeaders=
      correlationKeys.map(k=>`
        <th>
          ${esc(k)}
        </th>
      `).join('');


    correlationSummary=`
      <div class="report-section report-correlation-section">

        <h3>
          مصفوفة الارتباط
        </h3>

        <p class="report-correlation-note">
          تم حساب معاملات ارتباط بيرسون بين المتغيرات الرقمية.
          تتراوح قيمة معامل الارتباط بين -1 و +1.
        </p>

        <div class="report-correlation-scroll">

          <table class="report-correlation-table">

            <thead>

              <tr>

                <th>
                  المتغير
                </th>

                ${correlationHeaders}

              </tr>

            </thead>

            <tbody>

              ${correlationRows}

            </tbody>

          </table>

        </div>

      </div>
    `;

  }else{

    correlationSummary=`
      <div class="report-section report-correlation-section">

        <h3>
          مصفوفة الارتباط
        </h3>

        <p>
          لا توجد متغيرات رقمية كافية لحساب مصفوفة الارتباط.
        </p>

      </div>
    `;
  }


  /* ============================================================
     اختبار الفرضيات المحفوظ
     ============================================================ */

  const savedHypothesis=read(K.hypothesis,null);
  let hypothesisSummary='';

  if(savedHypothesis&&savedHypothesis.datasetId===ds.id){
    const test=savedHypothesis.result;
    const fmtTest=value=>Number.isFinite(value)?value.toFixed(5):(value===Infinity?'∞':value===-Infinity?'−∞':'—');
    const pValue=Number.isFinite(test.p)?test.p.toExponential(4):'—';
    let title='',details='',statisticLabel='',statisticValue='',dfLabel='',warning='';
    if(test.kind==='one'){
      title='One-Sample T-Test';
      statisticLabel='T';
      statisticValue=test.t;
      dfLabel='df = '+fmtTest(test.df);
      details='<p>المتغير: <b>'+esc(savedHypothesis.variable)+'</b></p>'+
        '<p>المتوسط المفترض H₀: <b>'+fmtTest(test.nullMean)+'</b></p>'+
        '<p>حجم العينة: <b>'+test.n+'</b> — المتوسط: <b>'+fmtTest(test.mean)+'</b></p>';
    }else if(test.kind==='z'){
      title='One-Sample Z-Test';
      statisticLabel='Z';
      statisticValue=test.z;
      dfLabel='التوزيع الطبيعي المعياري';
      details='<p>المتغير: <b>'+esc(savedHypothesis.variable)+'</b></p>'+
        '<p>المتوسط المفترض H₀: <b>'+fmtTest(test.nullMean)+'</b></p>'+
        '<p>حجم العينة: <b>'+test.n+'</b> — المتوسط: <b>'+fmtTest(test.mean)+'</b></p>'+
        '<p>الانحراف المعياري للمجتمع σ: <b>'+fmtTest(test.populationSd)+'</b></p>';
    }else if(test.kind==='welch'){
      title='Welch Two-Sample T-Test';
      statisticLabel='T';
      statisticValue=test.t;
      dfLabel='df = '+fmtTest(test.df);
      details='<p>المتغير: <b>'+esc(savedHypothesis.variable)+'</b></p>'+
        '<p>مجموعتا المقارنة: <b>'+esc(savedHypothesis.groupA)+'</b> و <b>'+esc(savedHypothesis.groupB)+'</b> حسب '+esc(savedHypothesis.groupColumn)+'.</p>'+
        '<p>حجم العينة الأولى: <b>'+test.n1+'</b> — المتوسط: <b>'+fmtTest(test.mean1)+'</b></p>'+
        '<p>حجم العينة الثانية: <b>'+test.n2+'</b> — المتوسط: <b>'+fmtTest(test.mean2)+'</b></p>';
    }else if(test.kind==='anova'){
      title='One-Way ANOVA';
      statisticLabel='F';
      statisticValue=test.F;
      dfLabel='df بين المجموعات = '+test.dfBetween+'، وداخل المجموعات = '+test.dfWithin;
      details='<p>المتغير الرقمي: <b>'+esc(savedHypothesis.variable)+'</b> — متغير التجميع: <b>'+esc(savedHypothesis.groupColumn)+'</b></p>'+
        '<p>إجمالي المشاهدات: <b>'+test.totalN+'</b></p>'+
        '<div class="report-table-scroll"><table class="report-stat-table"><thead><tr><th>المجموعة</th><th>n</th><th>المتوسط</th></tr></thead><tbody>'+
        test.groups.map(group=>'<tr><td>'+esc(group.label)+'</td><td>'+group.n+'</td><td>'+fmtTest(group.mean)+'</td></tr>').join('')+
        '</tbody></table></div>';
    }else{
      title='Chi-Square Test of Independence';
      statisticLabel='χ²';
      statisticValue=test.statistic;
      dfLabel='df = '+test.df;
      details='<p>المتغيران الفئويان: <b>'+esc(test.columnA)+'</b> و <b>'+esc(test.columnB)+'</b> — عدد السجلات: <b>'+test.total+'</b></p>'+
        '<div class="report-table-scroll"><table class="report-stat-table"><thead><tr><th>'+esc(test.columnA)+' / '+esc(test.columnB)+'</th>'+test.categoriesB.map(value=>'<th>'+esc(value)+'</th>').join('')+'</tr></thead><tbody>'+
        test.matrix.map((row,i)=>'<tr><th>'+esc(test.categoriesA[i])+'</th>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')+
        '</tbody></table></div>';
      if(test.smallExpected)warning='<p class="report-correlation-note">تنبيه: توجد '+test.smallExpected+' خلايا بتكرار متوقع أقل من 5؛ يجب الحذر عند تفسير تقريب كاي تربيع.</p>';
    }
    hypothesisSummary=
      '<div class="report-section"><h3>اختبار الفرضيات</h3>'+
      '<p>الاختبار: <b>'+title+'</b></p>'+
      details+
      '<p>'+statisticLabel+' = <b>'+fmtTest(statisticValue)+'</b> — '+dfLabel+'</p>'+
      '<p>p-value: <b>'+pValue+'</b> — مستوى الدلالة α: <b>'+test.alpha+'</b></p>'+
      '<p><b>'+(test.significant?'نرفض الفرضية الصفرية H₀':'لا نرفض الفرضية الصفرية H₀')+'</b></p>'+
      warning+
      '<p class="muted">آخر اختبار محفوظ لهذه المجموعة؛ تفسير النتيجة يعتمد على افتراضات الاختبار وجودة البيانات.</p></div>';
  }else{
    hypothesisSummary=
      '<div class="report-section"><h3>اختبار الفرضيات</h3><p>لم يتم حفظ نتيجة اختبار لهذه المجموعة. نفّذ اختباراً من صفحة الإحصاءات لإضافته إلى التقرير.</p></div>';
  }


  /* ============================================================
     التقرير الكامل
     ============================================================ */

  return `

    <div class="report-paper">

      <!-- رأس التقرير -->

      <div class="report-paper-header">

        <div class="report-paper-logo">
          DL
        </div>

        <h1>
          DataLens
        </h1>

        <p>
          Intelligent Data Quality & Analytics Platform
        </p>

        <p>
          تقرير تحليل البيانات
        </p>

      </div>


      <!-- معلومات التقرير -->

      <div class="report-meta">

        <div class="report-meta-item">

          <span>
            مجموعة البيانات
          </span>

          <strong>
            ${esc(ds.name)}
          </strong>

        </div>


        <div class="report-meta-item">

          <span>
            تاريخ إنشاء التقرير
          </span>

          <strong>
            ${esc(generatedAt)}
          </strong>

        </div>


        <div class="report-meta-item">

          <span>
            عدد السجلات
          </span>

          <strong>
            ${rows.length}
          </strong>

        </div>


        <div class="report-meta-item">

          <span>
            عدد الأعمدة
          </span>

          <strong>
            ${keys.length}
          </strong>

        </div>

      </div>


      <!-- ملخص البيانات -->

      <div class="report-section">

        <h3>
          ملخص البيانات
        </h3>

        <p>

          يحتوي ملف البيانات على

          <b>
            ${rows.length}
          </b>

          سجل و

          <b>
            ${keys.length}
          </b>

          عمود.

        </p>


        <p>

          نوع الملف:

          <b>
            ${esc(ds.type||'غير محدد')}
          </b>

        </p>


        ${
          ds.sheetName?
          `
            <p>

              ورقة Excel المستخدمة:

              <b>
                ${esc(ds.sheetName)}
              </b>

            </p>
          `:
          ''
        }

      </div>


      <!-- جودة البيانات -->

      <div class="report-section">

        <h3>
          جودة البيانات
        </h3>


        <div class="report-quality-grid">

          <div class="report-quality-item">

            <span>
              درجة الجودة
            </span>

            <strong>
              ${qq.score}%
            </strong>

          </div>


          <div class="report-quality-item">

            <span>
              القيم المفقودة
            </span>

            <strong>
              ${qq.missing}
            </strong>

          </div>


          <div class="report-quality-item">

            <span>
              التكرارات
            </span>

            <strong>
              ${qq.duplicates}
            </strong>

          </div>


          <div class="report-quality-item">

            <span>
              القيم الشاذة
            </span>

            <strong>
              ${qq.outliers}
            </strong>

          </div>

          <div class="report-quality-item">
            <span>القيم غير الصالحة</span>
            <strong>${qq.invalidNumeric}</strong>
          </div>

          <div class="report-quality-item">
            <span>الاكتمال</span>
            <strong>${qq.completeness}%</strong>
          </div>

          <div class="report-quality-item">
            <span>التفرّد</span>
            <strong>${qq.uniqueness}%</strong>
          </div>

          <div class="report-quality-item">
            <span>الصلاحية</span>
            <strong>${qq.validity}%</strong>
          </div>

        </div>

      </div>


      ${hypothesisSummary}


      <!-- الإحصاءات -->

      <div class="report-section">

        <h3>
          الإحصاءات الوصفية
        </h3>

        ${numericSummary}

      </div>


      <!-- الرسم البياني -->

      ${chartSummary}


      <!-- مصفوفة الارتباط -->

      ${correlationSummary}


      <!-- ملاحظات التحليل -->

      <div class="report-section">

        <h3>
          ملاحظات التحليل
        </h3>

        <p>

          تم حساب الإحصاءات الوصفية للمتغيرات الرقمية
          المتاحة في مجموعة البيانات.

        </p>

        <p>

          تشمل المؤشرات المستخدمة المتوسط والوسيط
          والانحراف المعياري والقيم الدنيا والعليا.

        </p>

        <p>

          تم حساب مصفوفة الارتباط باستخدام
          معامل ارتباط بيرسون للمتغيرات الرقمية.

        </p>

        <p>

          درجة جودة البيانات هي درجة تقديرية مبنية على
          الاكتمال (40%)، والتفرّد (30%)، وصلاحية القيم الرقمية (30%). القيم الشاذة المحتملة تُعرض للمراجعة ولا تُخصم من الدرجة.

        </p>

      </div>


      <!-- التذييل -->

      <div class="report-footer">

        DataLens — From Raw Data to Clear Insights.

        <br>

        تم إنشاء هذا التقرير محلياً بواسطة منصة DataLens.

      </div>

    </div>

  `;
}


/* ============================================================
   فتح معاينة التقرير
   ============================================================ */

function openReportPreview(
  rows,
  ds,
  qq,
  keys,
  num,
  statRows
){

  closeReportPreview();

  const overlay=
    document.createElement('div');

  overlay.id='reportPreviewOverlay';

  overlay.className=
    'report-preview-overlay open';

  overlay.innerHTML=`

    <div
      class="report-preview-modal"
      role="dialog"
      aria-modal="true"
      aria-label="معاينة تقرير DataLens">

      <div class="report-preview-head">

        <div class="report-preview-title">

          <strong>
            معاينة التقرير
          </strong>

          <small>
            راجع التقرير قبل الطباعة أو حفظ PDF
          </small>

        </div>


        <button
          type="button"
          class="report-preview-close"
          id="closeReportPreview"
          aria-label="إغلاق">

          ×

        </button>

      </div>


      <div class="report-preview-body">

        ${buildReportPaper(
          rows,
          ds,
          qq,
          keys,
          num,
          statRows
        )}

      </div>


      <div class="report-preview-actions">

        <button
          type="button"
          class="ghost"
          id="closeReportBtn">

          رجوع

        </button>


        <button
          type="button"
          class="primary"
          id="printReportBtn">

          🖨️ طباعة / حفظ PDF

        </button>

      </div>

    </div>
  `;


  document.body.appendChild(overlay);

  const closeBtn=
    $('#closeReportPreview',overlay);

  const backBtn=
    $('#closeReportBtn',overlay);

  const printBtn=
    $('#printReportBtn',overlay);


  closeBtn?.addEventListener(
    'click',
    closeReportPreview
  );

  backBtn?.addEventListener(
    'click',
    closeReportPreview
  );

  printBtn?.addEventListener(
    'click',
    printReport
  );


  overlay.addEventListener(
    'click',
    e=>{
      if(e.target===overlay){
        closeReportPreview()
      }
    }
  );


  document.body.style.overflow='hidden';
}


/* ============================================================
   إغلاق معاينة التقرير
   ============================================================ */

function closeReportPreview(){

  const overlay=
    $('#reportPreviewOverlay');

  if(overlay){
    overlay.remove()
  }

  document.body.classList.remove(
    'report-printing'
  );

  document.body.style.overflow='';
}


/* ============================================================
   طباعة / حفظ PDF
   ============================================================ */

function printReport(){

  const overlay=
    $('#reportPreviewOverlay');

  if(!overlay){

    return toast(
      'افتح معاينة التقرير أولاً.',
      false
    )
  }

  document.body.classList.add(
    'report-printing'
  );

  setTimeout(()=>{

    window.print();

  },150);
}


/* ============================================================
   بعد إغلاق نافذة الطباعة
   ============================================================ */

window.addEventListener(
  'afterprint',
  ()=>{

    document.body.classList.remove(
      'report-printing'
    );

  }
);


/* ============================================================
   ESC لإغلاق معاينة التقرير
   ============================================================ */

document.addEventListener(
  'keydown',
  e=>{

    if(
      e.key==='Escape'&&
      $('#reportPreviewOverlay')
    ){

      closeReportPreview();

    }

  }
);


/* ============================================================
   Contact
   ============================================================ */

function renderContact(){

  let f = $('form');

  if(!f) return;

  f.onsubmit = async e => {

    e.preventDefault();

    let fields = $$(
      'input,textarea',
      f
    );

    let name = fields[0].value.trim();
    let email = fields[1].value.trim();
    let subject = fields[2].value.trim();
    let message = fields[3].value.trim();

    if(!name || !email || !subject || !message){
      toast('يرجى ملء جميع الحقول');
      return;
    }

    let btn = $('button[type="submit"]', f);

    if(btn){
      btn.disabled = true;
      btn.textContent = 'جاري الإرسال...';
    }

    try{

      let body = new URLSearchParams();

      body.append('name', name);
      body.append('email', email);
      body.append('subject', subject);
      body.append('message', message);

      let response = await fetch(
'https://datalens.rf.gd/contact.php',
        {
          method:'POST',
          mode:'cors',
          body:body
        }
      );

      let text = await response.text();

      console.log('Contact API response:', text);

      
      let result;

      try{
        result = JSON.parse(text);
      }catch(parseError){

        console.error(
          'Invalid JSON response:',
          text
        );

        toast(
          'الخادم أرسل استجابة غير مفهومة'
        );

        return;
      }

      if(result.success){

        f.reset();

        toast(
          result.message ||
          'تم إرسال الرسالة بنجاح'
        );

      }else{

        toast(
          result.message ||
          'تعذر إرسال الرسالة'
        );

      }

    }catch(error){

  console.error(
    'Contact request error:',
    error
  );

  toast(
    'خطأ في الاتصال: ' +
    (error.message || 'خطأ غير معروف')
  );

}finally{

      if(btn){

        btn.disabled = false;
        btn.textContent = 'إرسال الرسالة';

      }

    }

  };
}

/* ============================================================
   تشغيل النظام
   ============================================================ */

document.addEventListener(
  'DOMContentLoaded',
  ()=>{

    if(!guard())return;

    auth();

    shell();

    updateUploadInputs();

    uploads();

    render();
    renderContact();

  }
);

})();
