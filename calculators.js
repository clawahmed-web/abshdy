(()=>{
const bank=[["شدة التيار", "I = Q / t", "A", [["Q (C)", 12.0], ["t (s)", 3.0]],(a,b)=>a/b],
["الشحنة المارة", "Q = It", "C", [["I (A)", 4.0], ["t (s)", 3.0]],(a,b)=>a*b],
["عدد الإلكترونات", "N = Q/e", "electron", [["Q (C)", 1.0]],(a)=>a/1.602176634e-19],
["الشغل الكهربائي", "W = VQ", "J", [["V", 12.0], ["Q (C)", 3.0]],(a,b)=>a*b],
["الجهد من الشغل", "V = W/Q", "V", [["W (J)", 24.0], ["Q (C)", 4.0]],(a,b)=>a/b],
["مقاومة سلك", "R = ρL/A", "Ω", [["ρ (Ω·m)", 1.7e-08], ["L (m)", 10.0], ["A (mm²)", 0.5]],(a,b,c)=>a*b*1e6/c],
["التوصيلية", "σ = 1/ρ", "S/m", [["ρ (Ω·m)", 1.7e-08]],(a)=>1/a],
["مساحة مقطع دائري", "A = πd²/4", "mm²", [["d (mm)", 2.0]],(a)=>Math.PI*a*a/4],
["قانون أوم", "I = V/R", "A", [["V", 12.0], ["R (Ω)", 4.0]],(a,b)=>a/b],
["توالي ثلاث مقاومات", "Rs = R₁+R₂+R₃", "Ω", [["R₁ Ω", 3.0], ["R₂ Ω", 6.0], ["R₃ Ω", 9.0]],(a,b,c)=>a+b+c],
["توازي مقاومتين", "Rp = R₁R₂/(R₁+R₂)", "Ω", [["R₁ Ω", 3.0], ["R₂ Ω", 6.0]],(a,b)=>a*b/(a+b)],
["مقسم الجهد دون حمل", "V₂ = V R₂/(R₁+R₂)", "V", [["V", 12.0], ["R₁ Ω", 3.0], ["R₂ Ω", 6.0]],(a,b,c)=>a*c/(b+c)],
["مقسم التيار", "I₁ = I R₂/(R₁+R₂)", "A", [["I (A)", 9.0], ["R₁ Ω", 3.0], ["R₂ Ω", 6.0]],(a,b,c)=>a*c/(b+c)],
["قدرة حمل مقاوم", "P = I²R", "W", [["I (A)", 2.0], ["R Ω", 6.0]],(a,b)=>a*a*b],
["طاقة الاستهلاك", "E = Pt/1000", "kWh", [["P (W)", 1200.0], ["t (h)", 2.0]],(a,b)=>a*b/1000],
["تيار دائرة كاملة", "I = ε/(R+r)", "A", [["ε (V)", 12.0], ["R Ω", 5.0], ["r Ω", 1.0]],(a,b,c)=>a/(b+c)],
["الجهد الطرفي عند التفريغ", "V = ε − Ir", "V", [["ε (V)", 12.0], ["I (A)", 2.0], ["r Ω", 1.0]],(a,b,c)=>a-b*c],
["كفاءة بطارية مع حمل مقاوم", "η = 100R/(R+r)", "%", [["R Ω", 5.0], ["r Ω", 1.0]],(a,b)=>100*a/(a+b)],
["أقصى قدرة للحمل", "Pmax = ε²/4r", "W", [["ε (V)", 12.0], ["r Ω", 1.0]],(a,b)=>a*a/(4*b)],
["كيرشوف عند عقدة", "I₃ = I₁ + I₂ − I₄", "A", [["I₁ in", 2.0], ["I₂ in", 5.0], ["I₄ out", 3.0]],(a,b,c)=>a+b-c],
["فيض خلال سطح", "Φ = BA cos θ", "Wb", [["B (T)", 0.5], ["A (m²)", 0.1], ["θ normal °", 60.0]],(a,b,c)=>a*b*Math.cos(c*Math.PI/180)],
["مجال سلك طويل في الهواء", "B = μ₀I/(2πd)", "µT", [["I (A)", 5.0], ["d (cm)", 10.0]],(a,b)=>20*a/b],
["مركز ملف دائري في الهواء", "B = μ₀NI/(2r)", "mT", [["N", 200.0], ["I (A)", 2.0], ["r (cm)", 10.0]],(a,b,c)=>0.02*Math.PI*a*b/c],
["داخل ملف لولبي هوائي طويل", "B = μ₀NI/L", "mT", [["N", 500.0], ["I (A)", 1.0], ["L (m)", 0.5]],(a,b,c)=>4e-4*Math.PI*a*b/c],
["قوة على سلك", "F = BIL sin θ", "N", [["B (T)", 0.2], ["I (A)", 3.0], ["L (m)", 0.5], ["θ °", 90.0]],(a,b,c,d)=>a*b*c*Math.sin(d*Math.PI/180)],
["قوة لكل متر بين سلكين في الهواء", "F/L = μ₀I₁I₂/(2πd)", "N/m", [["I₁ A", 3.0], ["I₂ A", 5.0], ["d (m)", 0.1]],(a,b,c)=>2e-7*a*b/c],
["محصلة مجالين متعامدين", "B = √(B₁²+B₂²)", "mT", [["B₁ mT", 3.0], ["B₂ mT", 4.0]],(a,b)=>Math.hypot(a,b)],
["العزم المغناطيسي", "m = NIA", "A·m²", [["N", 100.0], ["I (A)", 2.0], ["A (m²)", 0.01]],(a,b,c)=>a*b*c],
["عزم ازدواج ملف", "τ = mB sin θ", "N·m", [["m (A·m²)", 2.0], ["B (T)", 0.5], ["θ normal °", 90.0]],(a,b,c)=>a*b*Math.sin(c*Math.PI/180)],
["مجزئ تيار الأميتر", "Rs = IgRg/(I−Ig)", "Ω", [["Ig mA", 1.0], ["Rg Ω", 100.0], ["I mA", 10.0]],(a,b,c)=>c>a?a*b/(c-a):NaN],
["مضاعف جهد الفولتميتر", "Rm = V/Ig−Rg", "Ω", [["V", 10.0], ["Ig mA", 1.0], ["Rg Ω", 100.0]],(a,b,c)=>a*1000/b>=c?a*1000/b-c:NaN],
["قراءة أوميتر توالٍ", "Rx = E/I−R₀", "Ω", [["E (V)", 1.5], ["I mA", 0.5], ["R₀ Ω", 1500.0]],(a,b,c)=>a*1000/b>=c?a*1000/b-c:NaN],
["حساسية الجلفانومتر للتيار", "S = θ/I", "div/mA", [["θ div", 30.0], ["I mA", 0.5]],(a,b)=>a/b],
["فاراداي", "ε = −N ΔΦ/Δt", "V", [["N", 50.0], ["±ΔΦ Wb", 0.02], ["Δt s", 0.1]],(a,b,c)=>-a*b/c],
["الحث الذاتي", "ε = −LΔI/Δt", "V", [["L (H)", 0.4], ["±ΔI A", 3.0], ["Δt s", 0.2]],(a,b,c)=>-a*b/c],
["الحث المتبادل", "M = abs(ε₂ Δt/ΔI₁)", "H", [["ε₂ V", 12.0], ["Δt s", 0.2], ["ΔI₁ A", 3.0]],(a,b,c)=>a*b/c],
["طاقة الملف", "U = LI²/2", "J", [["L (H)", 0.4], ["I (A)", 3.0]],(a,b)=>a*b*b/2],
["الحث الحركي عند التعامد", "ε = BLv", "V", [["B (T)", 0.2], ["L (m)", 0.4], ["v (m/s)", 5.0]],(a,b,c)=>a*b*c],
["سرعة زاوية", "ω = 2πf", "rad/s", [["f Hz", 50.0]],(a)=>2*Math.PI*a],
["مولد بزوج واحد من الأقطاب", "f = RPM/60", "Hz", [["RPM", 3000.0]],(a)=>a/60],
["قمة جهد المولد", "εₘ = NBAω", "V", [["N", 100.0], ["B (T)", 0.2], ["A m²", 0.01], ["ω rad/s", 314.0]],(a,b,c,d)=>a*b*c*d],
["جهد لحظي لمولد جيبي", "ε = εₘ sin(ωt)", "V", [["εₘ V", 311.0], ["ω rad/s", 314.0], ["t s", 0.005]],(a,b,c)=>a*Math.sin(b*c)],
["جهد المحول المثالي", "Vs = Vp Ns/Np", "V", [["Vp V", 220.0], ["Ns", 100.0], ["Np", 1000.0]],(a,b,c)=>a*b/c],
["تيار المحول المثالي", "Is = Ip Np/Ns", "A", [["Ip A", 0.2], ["Np", 1000.0], ["Ns", 100.0]],(a,b,c)=>a*b/c],
["كفاءة محول", "η = 100 Pout/Pin", "%", [["Pout W", 90.0], ["Pin W", 100.0]],(a,b)=>a<=b?100*a/b:NaN],
["فقد خط النقل بحمل مقاوم", "Ploss = R(P/V)²", "W", [["R Ω", 2.0], ["P W", 10000.0], ["V", 1000.0]],(a,b,c)=>a*(b/c)**2],
["الجهد العكسي للمحرك", "Eb = V−IR", "V", [["V", 220.0], ["I A", 5.0], ["R Ω", 2.0]],(a,b,c)=>a-b*c],
["الزمن الدوري", "T = 1/f", "ms", [["f Hz", 50.0]],(a)=>1000/a],
["التيار الفعال الجيبي", "Irms = Im/√2", "A", [["Im A", 14.142]],(a)=>a/Math.SQRT2],
["قمة الجهد الجيبي", "Vm = √2 Vrms", "V", [["Vrms V", 220.0]],(a)=>a*Math.SQRT2],
["المفاعلة الحثية", "XL = 2πfL", "Ω", [["f Hz", 50.0], ["L mH", 100.0]],(a,b)=>2*Math.PI*a*b/1000],
["المفاعلة السعوية", "XC = 1/(2πfC)", "Ω", [["f Hz", 50.0], ["C µF", 100.0]],(a,b)=>1e6/(2*Math.PI*a*b)],
["شحنة المكثف", "Q = CV", "µC", [["C µF", 470.0], ["V", 12.0]],(a,b)=>a*b],
["طاقة مكثف", "U = CV²/2", "mJ", [["C µF", 100.0], ["V", 12.0]],(a,b)=>a*b*b/2000],
["سعة توالي مكثفين", "C = C₁C₂/(C₁+C₂)", "µF", [["C₁ µF", 20.0], ["C₂ µF", 30.0]],(a,b)=>a*b/(a+b)],
["سعة توازي مكثفين", "C = C₁+C₂", "µF", [["C₁ µF", 20.0], ["C₂ µF", 30.0]],(a,b)=>a+b],
["معاوقة دائرة توالٍ", "Z = √(R²+(XL−XC)²)", "Ω", [["R Ω", 3.0], ["XL Ω", 9.0], ["XC Ω", 5.0]],(a,b,c)=>Math.hypot(a,b-c)],
["فرق الطور في دائرة توالٍ", "θ = atan2(XL−XC,R)", "°", [["R Ω", 3.0], ["XL Ω", 9.0], ["XC Ω", 5.0]],(a,b,c)=>Math.hypot(a,b-c)>0?Math.atan2(b-c,a)*180/Math.PI:NaN],
["معامل القدرة", "cos θ = R/Z", "", [["R Ω", 3.0], ["Z Ω", 5.0]],(a,b)=>a<=b?a/b:NaN],
["القدرة المتوسطة", "P = Vrms Irms cos θ", "W", [["Vrms V", 220.0], ["Irms A", 2.0], ["cos θ", 0.8]],(a,b,c)=>c<=1?a*b*c:NaN],
["تردد الرنين", "f₀ = 1/(2π√LC)", "Hz", [["L mH", 100.0], ["C µF", 100.0]],(a,b)=>1/(2*Math.PI*Math.sqrt(a*b*1e-9))],
["ضبط محطة راديو", "C = 1/(4π²f²L)", "pF", [["f MHz", 1.0], ["L µH", 200.0]],(a,b)=>1e6/(4*Math.PI**2*a*a*b)],
["التيار الأقصى في LC مثالية", "Im = Vm√(C/L)", "A", [["Vm V", 10.0], ["C µF", 100.0], ["L mH", 100.0]],(a,b,c)=>a*Math.sqrt(b/(1000*c))],
["قانون فين", "λₘ = b/T", "nm", [["T K", 5800.0]],(a)=>2897772/a],
["تردد الضوء في الفراغ", "f = c/λ", "THz", [["λ nm", 600.0]],(a)=>299792.458/a],
["طاقة الفوتون", "E = hc/λ", "eV", [["λ nm", 620.0]],(a)=>1239.841984/a],
["زخم الفوتون", "p = h/λ", "kg·m/s", [["λ nm", 600.0]],(a)=>6.62607015e-25/a],
["عدد الفوتونات في الثانية", "N/t = Pλ/(hc)", "s⁻¹", [["P mW", 5.0], ["λ nm", 633.0]],(a,b)=>a*b*1e-12/(6.62607015e-34*299792458)],
["الطول الموجي الحرج", "λ₀ = hc/φ", "nm", [["φ eV", 2.5]],(a)=>1239.841984/a],
["جهد الإيقاف فوق العتبة", "Vs = (hf−φ)/e", "V", [["f THz", 900.0], ["φ eV", 2.0]],(a,b)=>a*.004135667696>=b?a*.004135667696-b:NaN],
["تردد العتبة", "f₀ = φ/h", "THz", [["φ eV", 2.5]],(a)=>a/.004135667696],
["ضغط الإشعاع لامتصاص كامل عمودي", "p = I/c", "Pa", [["I W/m²", 1000.0]],(a)=>a/299792458],
["ضغط الإشعاع لانعكاس كامل عمودي", "p = 2I/c", "Pa", [["I W/m²", 1000.0]],(a)=>2*a/299792458],
["إزاحة كومبتون للإلكترون", "Δλ = h(1−cos θ)/(mc)", "pm", [["θ °", 90.0]],(a)=>a<=180?2.42631024*(1-Math.cos(a*Math.PI/180)):NaN],
["موجة دي برولي", "λ = h/p", "m", [["p kg·m/s", 6.63e-24]],(a)=>6.62607015e-34/a],
["موجة إلكترون معجّل من السكون عند جهد منخفض", "λ ≈ h/√(2meV)", "nm", [["V", 150.0]],(a)=>1.22643/Math.sqrt(a)],
["طاقة مستوى الهيدروجين", "En ≈ −13.6/n²", "eV", [["n", 2.0]],(a)=>Number.isInteger(a)?-13.6/(a*a):NaN],
["تأين الهيدروجين من مستوى", "Ei ≈ 13.6/n²", "eV", [["n", 3.0]],(a)=>Number.isInteger(a)?13.6/(a*a):NaN],
["خط انبعاث الهيدروجين", "λ ≈ hc/ΔE", "nm", [["n high", 3.0], ["n low", 2.0]],(a,b)=>Number.isInteger(a)&&Number.isInteger(b)&&a>b&&b>0?1239.841984/(13.6*(1/b**2-1/a**2)):NaN],
["أقصر موجة سينية", "λmin = hc/(eV)", "pm", [["V kV", 12.4]],(a)=>1239.841984/a],
["طاقة نبضة الليزر", "E = Pt", "mJ", [["P W", 5.0], ["t ms", 10.0]],(a,b)=>a*b],
["شدة شعاع منتظم", "I = P/(πr²)", "W/m²", [["P mW", 5.0], ["r mm", 1.0]],(a,b)=>1000*a/(Math.PI*b*b)],
["تركيز الفجوات عند الاتزان", "p = ni²/n", "cm⁻³", [["ni cm⁻³", 10000000000.0], ["n cm⁻³", 1000000000000000.0]],(a,b)=>a*a/b],
["تيار الباعث", "IE = IC+IB", "mA", [["IC mA", 2.0], ["IB µA", 20.0]],(a,b)=>a+b/1000],
["معامل تكبير التيار", "β = IC/IB", "", [["IC mA", 2.0], ["IB µA", 20.0]],(a,b)=>1000*a/b],
["كسب القاعدة المشتركة", "α = β/(β+1)", "", [["β", 100.0]],(a)=>a/(a+1)],
["تيار مجمع الترانزستور النشط", "IC = βIB", "mA", [["β", 100.0], ["IB µA", 20.0]],(a,b)=>a*b/1000],
["مقاومة حماية LED على التوالي", "R = (Vs−Vf)/I", "Ω", [["Vs V", 5.0], ["Vf V", 2.0], ["I mA", 10.0]],(a,b,c)=>a>b?(a-b)*1000/c:NaN],
["تردد تقويم الموجة الكاملة", "fout = 2fin", "Hz", [["fin Hz", 50.0]],(a)=>2*a]],host=document.createElement('details')
host.id='calculators'
host.innerHTML='<summary>معمل القوانين • '+bank.length+' حاسبة تفاعلية</summary><div style="padding:14px;display:grid;gap:12px"><input type="search" placeholder="ابحث بالاسم أو رمز القانون" aria-label="بحث القوانين"><select aria-label="القانون"></select><code></code><div class="fields"></div><output aria-live="polite"></output><button>استرجاع المثال</button><button class="keep">تسجيل النتيجة</button><div class="trail" aria-live="polite"></div><button class="wipe">مسح سجل الحسابات</button></div>'
document.querySelector('main').before(host)
const q=s=>host.querySelector(s)
bank.forEach(([name],j)=>q('select').add(new Option((j+1)+' • '+name,j)))
function mount(){
 const [name,formula,unit,args,fn]=bank[+q('select').value]
 q('code').textContent=formula
 q('.fields').replaceChildren()
 args.forEach(([label,n])=>{
 const row=document.createElement('label'),el=document.createElement('input');el.type='number';el.value=n;el.step='any';el.style.width='45%';el.dir='ltr';el.oninput=calc;row.append(label,el);q('.fields').append(row)
 })
 function calc(){
 const vals=Array.from(host.querySelectorAll('.fields input'),el=>el.valueAsNumber)
 const valid=vals.every(Number.isFinite)&&args.every(([s],j)=>s.startsWith('±')||vals[j]>=0)
 const v=valid?fn(...vals):NaN
 q('.keep').disabled=!Number.isFinite(v);q('output').textContent=Number.isFinite(v)?Number(v.toPrecision(7))+' '+unit:'راجع القيم ومجال القانون'
 }
 calc()
}
const search=q('input[type=search]')
search.oninput=()=>{
 const text=search.value.trim().toLowerCase()
 q('select').replaceChildren()
 bank.forEach(([title,formula,unit],j)=>{if([title,formula,unit].join(' ').toLowerCase().includes(text))q('select').add(new Option(title,j))})
 const any=q('select').length>0
 q('.fields').hidden=q('select').hidden=q('.keep').hidden=q('button').hidden=!any
 if(any)mount()
 else {q('code').textContent='مفيش قانون مطابق، جرّب كلمة أقصر';q('output').textContent=''}
}
let trail=[]
try{const saved=JSON.parse(localStorage.getItem('calc89')||'[]');if(Array.isArray(saved))trail=saved.slice(0,30)}catch{}
function update(){
 q('.trail').replaceChildren()
 for(const item of trail){let row=document.createElement('p');row.dir='auto';row.textContent=item; q('.trail').append(row)}
 q('.wipe').hidden=!trail.length
 try{localStorage.setItem('calc89',JSON.stringify(trail))}catch{}
}
q('.keep').onclick=()=>{
 const [title,,,args]=bank[+q('select').value]
 let vals=Array.from(host.querySelectorAll('.fields input'),(el,j)=>args[j][0]+' = '+el.value)
 trail.unshift(title+' • '+vals.join('، ')+' ← '+q('output').textContent);trail=trail.slice(0,30);update()
}
q('.wipe').onclick=()=>{trail=[];update()}; update()
q('button').onclick=q('select').onchange=mount;mount()
})()
