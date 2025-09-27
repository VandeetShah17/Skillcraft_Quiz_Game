(() => {
  const TOTAL_QUESTIONS_PER_QUIZ = 20;
  const TARGET_BANK_SIZE = 200;
  const TIMER_ENABLED = true;
  const TIME_PER_QUESTION = 25;
  const AUTO_ADVANCE_DELAY_MS = 1100;

  const questionEl = document.getElementById('question-title');
  const optionsEl = document.getElementById('options');
  const nextBtn = document.getElementById('next-btn');
  const quitBtn = document.getElementById('quit-btn');
  const timerEl = document.getElementById('timer');
  const progressBar = document.getElementById('progress-bar');
  const hudScore = document.getElementById('hud-score');
  const hudQnum = document.getElementById('hud-qnum');
  const hudTotal = document.getElementById('hud-total');
  const resultSection = document.getElementById('result');
  const finalScoreEl = document.getElementById('final-score');
  const finalTotalEl = document.getElementById('final-total');
  const resultPercent = document.getElementById('result-percent');
  const resultQuote = document.getElementById('result-quote');
  const playAgainBtn = document.getElementById('play-again');
  const shareBtn = document.getElementById('share-btn');
  const bestScoreEl = document.getElementById('best-score');

  const startCard = document.getElementById('start-card');
  const startBtn = document.getElementById('start-btn');

  const seedQuestions = [
    { q: "What is the capital city of France?", options: ["Paris","Berlin","Madrid","Rome"], answer: 0 },
    { q: "Which planet is known as the Red Planet?", options: ["Mercury","Venus","Earth","Mars"], answer: 3 },
    { q: "Who wrote 'Romeo and Juliet'?", options: ["Shakespeare","Hemingway","Tolkien","Austen"], answer: 0 },
    { q: "What is H2O commonly known as?", options: ["Salt","Water","Oxygen","Hydrogen"], answer: 1 },
    { q: "What is 12 × 12?", options: ["144","124","134","154"], answer: 0 },
    { q: "Which language runs in the browser?", options: ["Python","C#","JavaScript","Java"], answer: 2 },
    { q: "Which element has the chemical symbol 'O'?", options: ["Gold","Oxygen","Silver","Iron"], answer: 1 },
    { q: "What is the largest ocean on Earth?", options: ["Atlantic","Indian","Pacific","Arctic"], answer: 2 },
    { q: "Who painted the Mona Lisa?", options: ["Van Gogh","Pablo Picasso","Leonardo da Vinci","Rembrandt"], answer: 2 },
    { q: "Which country hosted the 2016 Summer Olympics?", options: ["China","UK","Brazil","Russia"], answer: 2 },
    { q: "Which gas do plants consume in photosynthesis?", options: ["Nitrogen","Carbon dioxide","Oxygen","Hydrogen"], answer: 1 },
    { q: "How many continents are there?", options: ["5","6","7","8"], answer: 2 },
    { q: "Which instrument has keys, pedals and strings?", options: ["Violin","Guitar","Piano","Drums"], answer: 2 },
    { q: "Who is known for the theory of relativity?", options: ["Aristotle","Newton","Einstein","Edison"], answer: 2 },
    { q: "Which number is a prime?", options: ["15","21","17","27"], answer: 2 },
    { q: "What color do you get when you mix red and blue?", options: ["Green","Purple","Orange","Brown"], answer: 1 },
    { q: "Which year did the first iPhone release?", options: ["2005","2007","2009","2010"], answer: 1 },
    { q: "Which animal is known as the 'King of the Jungle'?", options: ["Tiger","Elephant","Lion","Gorilla"], answer: 2 },
    { q: "What's the boiling point of water at sea level (°C)?", options: ["90","80","100","120"], answer: 2 },
    { q: "Which is the longest river in the world?", options: ["Nile","Amazon","Yangtze","Mississippi"], answer: 0 },
    { q: "Which organ pumps blood through the body?", options: ["Lungs","Brain","Heart","Liver"], answer: 2 },
    { q: "Which device is used to measure temperature?", options: ["Barometer","Thermometer","Hygrometer","Odometer"], answer: 1 },
    { q: "In computing, what does 'CSS' stand for?", options: ["Colorful Style Sheets","Computer Style Syntax","Cascading Style Sheets","Creative Style System"], answer: 2 },
    { q: "Which math shape has three sides?", options: ["Square","Triangle","Rectangle","Circle"], answer: 1 },
    { q: "Which day comes after Friday?", options: ["Thursday","Saturday","Sunday","Monday"], answer: 1 },
  ];

  function shuffle(array){
    for(let i=array.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [array[i],array[j]]=[array[j],array[i]];
    }
    return array;
  }

  function buildQuestionBank(seed,targetCount){
    const bank=seed.map((s,i)=>({...s,id:`s${i}`}));
    let idx=0;
    while(bank.length<targetCount){
      const base=seed[idx%seed.length];
      const variantNum=Math.floor(bank.length/seed.length);
      const qText=`${base.q} (variant ${variantNum+1})`;
      const opts=base.options.slice();
      shuffle(opts);
      const correctText=base.options[base.answer];
      const newAnswer=opts.findIndex(o=>o===correctText);
      bank.push({q:qText,options:opts,answer:newAnswer,id:`v${bank.length}`});
      idx++;
    }
    return bank;
  }

  const questionBank=buildQuestionBank(seedQuestions,TARGET_BANK_SIZE);

  let selectedQuestions=[],currentIndex=0,score=0,timeLeft=TIME_PER_QUESTION;
  let timerInterval=null,answeredThisQuestion=false,autoAdvanceTimeout=null;

  const quotes={
    low:["Every attempt is progress — keep going! 💪","A great learner asks great questions. Try again!","Small steps build big wins — you got this!"],
    mid:["Nice work — you're getting there! 🔥","Solid performance. A little more practice and you’ll ace it!","Good job — keep the momentum going!"],
    high:["Amazing! You're a quiz master! 🏆","Outstanding — you crushed it! 🌟","Phenomenal performance — well done!"]
  };

  function pickRandomQuestions(){return shuffle(questionBank.slice()).slice(0,TOTAL_QUESTIONS_PER_QUIZ);}
  function setHUD(){hudScore.textContent=score;hudQnum.textContent=Math.min(currentIndex+1,TOTAL_QUESTIONS_PER_QUIZ);hudTotal.textContent=TOTAL_QUESTIONS_PER_QUIZ;}
  function updateProgressBar(){progressBar.style.width=`${Math.round(currentIndex/TOTAL_QUESTIONS_PER_QUIZ*100)}%`;}
  function clearAutoAdvance(){if(autoAdvanceTimeout){clearTimeout(autoAdvanceTimeout);autoAdvanceTimeout=null;}}
  function startTimer(){if(!TIMER_ENABLED){timerEl.hidden=true;return;}timerEl.hidden=false;timeLeft=TIME_PER_QUESTION;timerEl.textContent=`⏱ ${timeLeft}`;if(timerInterval)clearInterval(timerInterval);timerInterval=setInterval(()=>{timeLeft--;timerEl.textContent=`⏱ ${timeLeft}`;if(timeLeft<=0){clearInterval(timerInterval);timerInterval=null;handleTimeUp();}},1000);}
  function stopTimer(){if(timerInterval){clearInterval(timerInterval);timerInterval=null;}}
  function handleTimeUp(){if(answeredThisQuestion)return;answeredThisQuestion=true;const cur=selectedQuestions[currentIndex];Array.from(optionsEl.children).forEach(btn=>{btn.disabled=true;const idx=Number(btn.dataset.index);if(idx===cur.answer)btn.classList.add('correct');});clearAutoAdvance();autoAdvanceTimeout=setTimeout(goToNextQuestion,AUTO_ADVANCE_DELAY_MS);}
  
  function showQuestion(){
    clearAutoAdvance();stopTimer();answeredThisQuestion=false;nextBtn.hidden=true;optionsEl.innerHTML='';updateProgressBar();
    const cur=selectedQuestions[currentIndex];questionEl.textContent=cur.q;
    cur.options.forEach((opt,idx)=>{
      const btn=document.createElement('button');btn.className='option-btn';btn.type='button';btn.textContent=opt;btn.dataset.index=idx;btn.addEventListener('click',onOptionClick);optionsEl.appendChild(btn);
    });
    setHUD();startTimer();
  }

  function onOptionClick(e){
    if(answeredThisQuestion)return;answeredThisQuestion=true;stopTimer();
    const btn=e.currentTarget;
    const chosen=Number(btn.dataset.index);
    const cur=selectedQuestions[currentIndex];
    Array.from(optionsEl.children).forEach(b=>b.disabled=true);
    if(chosen===cur.answer){btn.classList.add('correct');score++;}else{btn.classList.add('wrong');const correctBtn=Array.from(optionsEl.children).find(b=>Number(b.dataset.index)===cur.answer);if(correctBtn)correctBtn.classList.add('correct');}
    setHUD();clearAutoAdvance();autoAdvanceTimeout=setTimeout(goToNextQuestion,AUTO_ADVANCE_DELAY_MS);
  }

  function goToNextQuestion(){clearAutoAdvance();stopTimer();currentIndex++;if(currentIndex<TOTAL_QUESTIONS_PER_QUIZ){showQuestion();}else{finishQuiz();}}

  function startQuiz(){
    startCard.hidden=true;document.querySelector('.quiz-card').hidden=false;resultSection.hidden=true;
    score=0;currentIndex=0;selectedQuestions=pickRandomQuestions();setHUD();updateProgressBar();showQuestion();
  }

  function finishQuiz(){
    clearAutoAdvance();stopTimer();document.querySelector('.quiz-card').hidden=true;resultSection.hidden=false;
    finalScoreEl.textContent=score;finalTotalEl.textContent=TOTAL_QUESTIONS_PER_QUIZ;
    const pct=Math.round(score/TOTAL_QUESTIONS_PER_QUIZ*100);resultPercent.textContent=`${pct}%`;
    let tier; if(score<=Math.floor(TOTAL_QUESTIONS_PER_QUIZ*0.35)) tier='low'; else if(score<=Math.floor(TOTAL_QUESTIONS_PER_QUIZ*0.75)) tier='mid'; else tier='high';
    resultQuote.textContent=quotes[tier][Math.floor(Math.random()*quotes[tier].length)];
    const bestKey='quiz_best_'+TOTAL_QUESTIONS_PER_QUIZ;const prev=Number(localStorage.getItem(bestKey)||0);if(score>prev)localStorage.setItem(bestKey,score);
    bestScoreEl.textContent=Math.max(prev,score);
  }

  nextBtn.addEventListener('click',()=>{if(!answeredThisQuestion)return;goToNextQuestion();});
  quitBtn.addEventListener('click',()=>{finishQuiz();});
  playAgainBtn.addEventListener('click',()=>{startCard.hidden=false;resultSection.hidden=true;});
  startBtn.addEventListener('click',()=>{startQuiz();});
})();
