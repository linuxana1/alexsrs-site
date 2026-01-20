const UI = {
  lang: null,
  xp: 0,
  hearts: 5,
  lessons: [],
  idx: 0
};

const $ = (id)=>document.getElementById(id);

const txt = {
  ar: { title:"خير اللغة", sub:"اختر لغة الواجهة. تقدر تبدّلها لاحقًا.", start:"ابدأ", explain:"الشرح", try:"جرّب (Termux داخل المتصفح)", next:"التالي", back:"تبديل اللغة" },
  en: { title:"Choose language", sub:"Pick UI language. You can change it later.", start:"Start", explain:"Explanation", try:"Try (Browser Terminal)", next:"Next", back:"Change language" },
  fr: { title:"Choisir la langue", sub:"Choisissez la langue. Vous pouvez la changer après.", start:"Démarrer", explain:"Explication", try:"Tester (Terminal navigateur)", next:"Suivant", back:"Changer la langue" }
};

function setText(lang){
  $("t_title").textContent = txt[lang].title;
  $("t_sub").textContent = txt[lang].sub;
  $("start").textContent = txt[lang].start;
  $("t_explain").textContent = txt[lang].explain;
  $("t_try").textContent = txt[lang].try;
  $("next").textContent = txt[lang].next;
  $("backLang").textContent = txt[lang].back;
}

async function loadLessons(lang){
  if(lang === "ar"){
    const res = await fetch("data/lessons_ar.json");
    return await res.json();
  }
  // مؤقتًا: نخلي EN/FR نفس العربي حتى نزيد ملفاتهم
  const res = await fetch("data/lessons_ar.json");
  return await res.json();
}

function saveProgress(){
  localStorage.setItem("alexs_lang", UI.lang);
  localStorage.setItem("alexs_xp", String(UI.xp));
  localStorage.setItem("alexs_hearts", String(UI.hearts));
  localStorage.setItem("alexs_idx", String(UI.idx));
}

function loadProgress(){
  const lang = localStorage.getItem("alexs_lang");
  if(lang) UI.lang = lang;
  UI.xp = Number(localStorage.getItem("alexs_xp") || 0);
  UI.hearts = Number(localStorage.getItem("alexs_hearts") || 5);
  UI.idx = Number(localStorage.getItem("alexs_idx") || 0);
}

function show(screenLang){
  $("screen-lang").classList.toggle("hidden", !screenLang);
  $("screen-game").classList.toggle("hidden", screenLang);
}

function render(){
  const L = UI.lessons[UI.idx];
  $("xp").textContent = UI.xp;
  $("hearts").textContent = UI.hearts;
  $("level").textContent = UI.idx + 1;
  $("total").textContent = UI.lessons.length;

  const progress = Math.round((UI.idx / UI.lessons.length) * 100);
  $("bar").style.width = progress + "%";

  $("lessonTitle").textContent = L.title;
  $("qtext").textContent = L.q;
  $("explain").textContent = L.explain;

  $("choices").innerHTML = "";
  $("toast").style.display = "none";
  $("toast").className = "toast";
  $("next").disabled = true;

  L.choices.forEach((c, idx)=>{
    const b = document.createElement("button");
    b.className = "btn";
    b.textContent = c;
    b.onclick = ()=>pick(idx);
    $("choices").appendChild(b);
  });

  termSetPrompt(L.try, L.term_check);
}

function pick(idx){
  const L = UI.lessons[UI.idx];
  const buttons = [...$("choices").querySelectorAll("button")];
  buttons.forEach(b=>b.disabled=true);

  if(idx === L.correct){
    UI.xp += 10;
    $("toast").className = "toast ok";
    $("toast").textContent = "✅ صحيح! +10 XP";
  } else {
    UI.hearts -= 1;
    $("toast").className = "toast no";
    $("toast").textContent = "❌ خطأ! نقصت ❤️ واحدة";
    buttons[L.correct].classList.add("selected");
  }

  $("toast").style.display = "block";
  $("next").disabled = UI.hearts <= 0;
  saveProgress();

  if(UI.hearts <= 0){
    $("toast").className = "toast no";
    $("toast").textContent = "انتهت القلوب ❤️. أعد فتح الصفحة أو امسح بيانات الموقع للبدء من جديد.";
  }
}

$("next").onclick = ()=>{
  if(UI.hearts <= 0) return;
  UI.idx++;
  if(UI.idx >= UI.lessons.length){
    $("bar").style.width = "100%";
    $("qtext").textContent = "🎉 كملت المراحل الحالية!";
    $("choices").innerHTML = "";
    $("explain").textContent = "نزيد لك مستويات حتى الاحتراف (دوال/حلقات/قوائم/ملفات/OOP/مشاريع).";
    $("toast").className = "toast ok";
    $("toast").textContent = `النتيجة: ${UI.xp} XP`;
    $("toast").style.display = "block";
    $("next").disabled = true;
    saveProgress();
    return;
  }
  saveProgress();
  render();
};

$("backLang").onclick = ()=>{
  show(true);
};

document.querySelectorAll(".btn[data-lang]").forEach(b=>{
  b.onclick = async ()=>{
    document.querySelectorAll(".btn[data-lang]").forEach(x=>x.classList.remove("selected"));
    b.classList.add("selected");
    UI.lang = b.dataset.lang;
    setText(UI.lang);
    $("start").disabled = false;
    saveProgress();
  };
});

$("start").onclick = async ()=>{
  UI.lessons = await loadLessons(UI.lang || "ar");
  show(false);
  render();
};

function boot(){
  loadProgress();
  if(UI.lang){
    setText(UI.lang);
    document.querySelectorAll(".btn[data-lang]").forEach(x=>{
      if(x.dataset.lang === UI.lang) x.classList.add("selected");
    });
    $("start").disabled = false;
  }
  $("xp").textContent = UI.xp;
  $("hearts").textContent = UI.hearts;
}
boot();

/* -------- Terminal (مميز وبسيط) -------- */
let termState = { expectedTry: "", check: null };

function termPrint(line){
  const t = $("terminal");
  t.innerHTML += `<div>${escapeHtml(line)}</div>`;
  t.scrollTop = t.scrollHeight;
}

function termPrompt(){
  const t = $("terminal");
  const line = document.createElement("div");
  line.innerHTML = `<span style="color:#b7f7cf;font-weight:900;">alexs@termux</span>:<span style="color:#93c5fd">~</span>$ `;
  const inp = document.createElement("input");
  inp.className = "term-input";
  inp.autocomplete = "off";
  inp.spellcheck = false;
  inp.onkeydown = (e)=>{
    if(e.key === "Enter"){
      const cmd = inp.value.trim();
      inp.disabled = true;
      handleCmd(cmd);
      termPrompt();
    }
  };
  line.appendChild(inp);
  t.appendChild(line);
  inp.focus();
  t.scrollTop = t.scrollHeight;
}

function termSetPrompt(example, check){
  $("terminal").innerHTML = "";
  termState.expectedTry = example || "";
  termState.check = check || null;
  termPrint("Welcome to AlexsTerm. اكتب: help");
  termPrompt();
}

function handleCmd(cmd){
  if(!cmd){ termPrint(""); return; }

  if(cmd === "help"){
    termPrint("Commands:");
    termPrint(" - show : يعرض مثال الدرس");
    termPrint(" - run  : يتحقق من محاولتك (مبسّط)");
    termPrint(" - clear: مسح الشاشة");
    termPrint(" - hint : تلميح سريع");
    return;
  }

  if(cmd === "clear"){
    $("terminal").innerHTML = "";
    return;
  }

  if(cmd === "show"){
    termPrint("Example:");
    termPrint(termState.expectedTry.replaceAll("\n","\\n"));
    return;
  }

  if(cmd === "hint"){
    termPrint("اكتب الكود كما في المثال، ثم استعمل run.");
    return;
  }

  if(cmd.startsWith("code ")){
    const userCode = cmd.slice(5);
    localStorage.setItem("alexs_last_code", userCode);
    termPrint("Saved. now type: run");
    return;
  }

  if(cmd === "run"){
    const userCode = localStorage.getItem("alexs_last_code") || "";
    if(!userCode){
      termPrint("اكتب كودك هكذا: code print('مرحبا')");
      return;
    }
    // تحقق مبسط (بدون تشغيل بايثون الحقيقي)
    const c = termState.check;
    if(c && c.type === "contains"){
      if(userCode.includes(c.value)){
        termPrint("✅ ممتاز! (تحقق مبسّط)");
      } else {
        termPrint("❌ مش مطابق للشرط المطلوب. جرّب show ثم code ...");
      }
    } else {
      termPrint("✅ تم.");
    }
    return;
  }

  termPrint("Unknown command. type: help");
}

function escapeHtml(s){
  return s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}
