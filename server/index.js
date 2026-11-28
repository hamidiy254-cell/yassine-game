const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const WORDS = require('./words');

const SCORES_FILE = path.join(__dirname, 'scores.json');
function loadScores(){try{return JSON.parse(fs.readFileSync(SCORES_FILE,'utf8'));}catch{return{};}}
function saveScores(d){try{fs.writeFileSync(SCORES_FILE,JSON.stringify(d,null,2));}catch(e){console.error(e);}}
function recordPlayer(name,score){const all=loadScores();if(!all[name])all[name]={best:0,games:0};all[name].games++;if(score>all[name].best)all[name].best=score;all[name].lastScore=score;all[name].lastPlayed=Date.now();saveScores(all);}
function getTopScores(l=10){const a=loadScores();return Object.entries(a).map(([name,d])=>({name,...d})).sort((x,y)=>y.best-x.best).slice(0,l);}

const app=express();app.use(cors());
const server=http.createServer(app);
const io=new Server(server,{cors:{origin:'*'}});
const rooms={};
const DEFAULT_SETTINGS={turnTime:60,totalRounds:3,hintInterval:15,maxPlayers:8,difficulty:'moyen'};

function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function maskWord(w,idx){return w.split('').map((c,i)=>c===' '?'  ':(idx.includes(i)?c:'_')).join(' ');}

function broadcast(rid){
  const r=rooms[rid];if(!r)return;
  const d=r.players.find(p=>p.id===r.currentDrawer);
  io.to(rid).emit('gameState',{
    gameState:r.gameState,currentRound:r.currentRound,totalRounds:r.settings.totalRounds,
    currentDrawer:r.currentDrawer,currentDrawerName:d?d.name:'',
    timeLeft:r.timeLeft,turnTime:r.settings.turnTime,
    hint:r.gameState==='playing'?maskWord(r.currentWord,r.revealedIndices):null,
    hostId:r.hostId,settings:r.settings
  });
  io.to(rid).emit('playerList',r.players.map(p=>({id:p.id,name:p.name,score:p.score,avatar:p.avatar,isDrawing:p.id===r.currentDrawer})));
}

function cleanupPlayer(s,roomId,playerName){
  if(!roomId||!rooms[roomId])return;
  const r=rooms[roomId];
  const wi=r.turnOrder.indexOf(s.id);
  r.players=r.players.filter(p=>p.id!==s.id);
  r.turnOrder=r.turnOrder.filter(x=>x!==s.id);
  r.guessedIds=r.guessedIds.filter(x=>x!==s.id);
  if(r.players.length===0){
    clearInterval(r.timer);clearTimeout(r.chooseTimeout);clearTimeout(r.endTurnTimeout);
    delete rooms[roomId];return;
  }
  if(r.hostId===s.id)r.hostId=r.players[0].id;
  if(r.players.length<2&&r.gameState!=='lobby'&&r.gameState!=='ended'){
    clearInterval(r.timer);clearTimeout(r.chooseTimeout);clearTimeout(r.endTurnTimeout);
    r.gameState='lobby';r.currentRound=0;r.turnIndex=0;r.currentDrawer=null;
    r.currentWord='';r.revealedIndices=[];r.guessedIds=[];r.timeLeft=0;
    io.to(roomId).emit('playerLeft',{name:playerName});
    io.to(roomId).emit('clearCanvas');
    broadcast(roomId);return;
  }
  if(r.currentDrawer===s.id&&['playing','choosing','roundEnd'].includes(r.gameState)){
    clearInterval(r.timer);clearTimeout(r.chooseTimeout);clearTimeout(r.endTurnTimeout);
    r.gameState='roundEnd';
    io.to(roomId).emit('roundEnd',{
      word:r.currentWord,
      scores:[...r.players].sort((a,b)=>b.score-a.score).map(p=>({name:p.name,score:p.score}))
    });
    io.to(roomId).emit('playerLeft',{name:playerName});
    broadcast(roomId);
    r.endTurnTimeout=setTimeout(()=>{if(rooms[roomId])beginTurn(roomId);},3000);
  }else{
    if(wi!==-1&&wi<r.turnIndex)r.turnIndex--;
    io.to(roomId).emit('playerLeft',{name:playerName});
    broadcast(roomId);
  }
}

function beginTurn(rid){
  const r=rooms[rid];if(!r)return;
  if(r.gameState!=='starting'&&r.gameState!=='roundEnd')return;
  if(r.turnIndex>=r.turnOrder.length){
    r.turnIndex=0;r.currentRound++;
    if(r.currentRound>r.settings.totalRounds){
      r.gameState='ended';r.currentDrawer=null;
      r.players.forEach(p=>recordPlayer(p.name,p.score));
      io.to(rid).emit('gameEnd',{
        scores:[...r.players].sort((a,b)=>b.score-a.score).map(p=>({name:p.name,score:p.score,avatar:p.avatar})),
        leaderboard:getTopScores(10)
      });
      broadcast(rid);return;
    }
  }
  r.currentDrawer=r.turnOrder[r.turnIndex];
  const pool=WORDS[r.settings.difficulty]||WORDS.moyen;
  r.wordChoices=shuffle(pool).slice(0,3);
  r.gameState='choosing';r.currentWord='';r.revealedIndices=[];r.guessedIds=[];
  r.timeLeft=r.settings.turnTime;
  io.to(rid).emit('clearCanvas');
  broadcast(rid);
  const ds=io.sockets.sockets.get(r.currentDrawer);
  if(ds)ds.emit('wordChoices',r.wordChoices);
  r.chooseTimeout=setTimeout(()=>{
    const rr=rooms[rid];
    if(rr&&rr.gameState==='choosing')startTurn(rid,rr.wordChoices[0]);
  },15000);
}

function startTurn(rid,word){
  const r=rooms[rid];if(!r)return;
  clearTimeout(r.chooseTimeout);
  r.currentWord=word;r.gameState='playing';
  r.timeLeft=r.settings.turnTime;
  r.revealedIndices=[];r.guessedIds=[];
  const d=r.players.find(p=>p.id===r.currentDrawer);
  io.to(rid).emit('roundStart',{drawerId:r.currentDrawer,drawerName:d?d.name:'',timeLeft:r.timeLeft});
  const ds=io.sockets.sockets.get(r.currentDrawer);
  if(ds)ds.emit('yourWord',word);
  broadcast(rid);
  io.to(rid).emit('timer',r.timeLeft);
  r.timer=setInterval(()=>{
    const rr=rooms[rid];
    if(!rr||rr.gameState!=='playing'){if(rr)clearInterval(rr.timer);return;}
    rr.timeLeft--;
    const hi=rr.settings.hintInterval;
    if(hi>0&&rr.timeLeft>0&&(rr.settings.turnTime-rr.timeLeft)%hi===0){
      const av=[];
      for(let i=0;i<rr.currentWord.length;i++){
        if(!rr.revealedIndices.includes(i)&&rr.currentWord[i]!==' ')av.push(i);
      }
      if(av.length>1){
        const pk=av[Math.floor(Math.random()*av.length)];
        rr.revealedIndices.push(pk);
        io.to(rid).emit('wordHint',maskWord(rr.currentWord,rr.revealedIndices));
      }
    }
    io.to(rid).emit('timer',rr.timeLeft);
    if(rr.timeLeft<=0)endTurn(rid);
  },1000);
}

function endTurn(rid){
  const r=rooms[rid];if(!r)return;
  clearInterval(r.timer);clearTimeout(r.chooseTimeout);clearTimeout(r.endTurnTimeout);
  const w=r.currentWord;
  r.gameState='roundEnd';
  io.to(rid).emit('roundEnd',{
    word:w,
    scores:[...r.players].sort((a,b)=>b.score-a.score).map(p=>({name:p.name,score:p.score}))
  });
  broadcast(rid);
  r.turnIndex++;
  r.endTurnTimeout=setTimeout(()=>{if(rooms[rid])beginTurn(rid);},4000);
}

io.on('connection',s=>{
  console.log('conn',s.id);
  s.emit('leaderboard',getTopScores(10));
  
  s.on('joinRoom',({roomId,playerName,avatar})=>{
    if(!roomId||!playerName)return;
    const name=playerName.trim().slice(0,20);if(!name)return;
    const av = (avatar && typeof avatar === 'string' && /^av\d+$/.test(avatar)) ? avatar : 'av1';
    s.join(roomId);
    if(!rooms[roomId]){
      rooms[roomId]={players:[],hostId:s.id,gameState:'lobby',currentRound:0,turnIndex:0,turnOrder:[],
        currentDrawer:null,currentWord:'',wordChoices:[],revealedIndices:[],guessedIds:[],
        timeLeft:0,timer:null,chooseTimeout:null,endTurnTimeout:null,settings:{...DEFAULT_SETTINGS}};
    }
    const r=rooms[roomId];
    if(r.players.find(p=>p.name===name)){s.emit('gameError',{message:'Nom deja pris.'});return;}
    if(r.gameState!=='lobby'){s.emit('gameError',{message:'Partie deja commencee.'});return;}
    if(r.players.length>=r.settings.maxPlayers){s.emit('gameError',{message:'Room pleine.'});return;}
    r.players.push({id:s.id,name,score:0,avatar:av});
    s.data.roomId=roomId;s.data.playerName=name;s.data.avatar=av;
    broadcast(roomId);
  });
  
  s.on('leaveRoom',()=>{
    const{roomId,playerName}=s.data;
    if(!roomId)return;
    cleanupPlayer(s,roomId,playerName);
    s.leave(roomId);
    s.data.roomId=null;s.data.playerName=null;s.data.avatar=null;
    s.emit('leftRoom');
  });
  
  s.on('restartGame',({roomId})=>{
    const r=rooms[roomId];
    if(!r||r.hostId!==s.id)return;
    if(r.gameState!=='ended')return;
    clearInterval(r.timer);clearTimeout(r.chooseTimeout);clearTimeout(r.endTurnTimeout);
    r.players.forEach(p=>p.score=0);
    r.gameState='lobby';r.currentRound=0;r.turnIndex=0;r.turnOrder=[];
    r.currentDrawer=null;r.currentWord='';r.wordChoices=[];r.revealedIndices=[];
    r.guessedIds=[];r.timeLeft=0;
    io.to(roomId).emit('clearCanvas');
    broadcast(roomId);
  });
  
  s.on('updateSettings',({roomId,settings})=>{
    const r=rooms[roomId];if(!r||r.hostId!==s.id||r.gameState!=='lobby')return;
    if(settings.turnTime&&[30,45,60,90,120].includes(settings.turnTime))r.settings.turnTime=settings.turnTime;
    if(settings.totalRounds&&[2,3,5,7,10].includes(settings.totalRounds))r.settings.totalRounds=settings.totalRounds;
    if(settings.hintInterval!==undefined&&[0,10,15,20,30].includes(settings.hintInterval))r.settings.hintInterval=settings.hintInterval;
    if(settings.maxPlayers&&[2,4,6,8,12,16].includes(settings.maxPlayers))r.settings.maxPlayers=settings.maxPlayers;
    if(settings.difficulty&&['facile','moyen','difficile'].includes(settings.difficulty))r.settings.difficulty=settings.difficulty;
    broadcast(roomId);
  });
  
  s.on('startGame',({roomId})=>{
    const r=rooms[roomId];
    if(!r||r.hostId!==s.id||r.gameState!=='lobby')return;
    if(r.players.length<2){s.emit('gameError',{message:'Il faut 2 joueurs min.'});return;}
    r.players.forEach(p=>p.score=0);
    r.currentRound=1;r.turnIndex=0;
    r.turnOrder=shuffle(r.players.map(p=>p.id));
    r.gameState='starting';
    beginTurn(roomId);
  });
  
  s.on('chooseWord',({roomId,word})=>{
    const r=rooms[roomId];if(!r||s.id!==r.currentDrawer)return;
    if(r.gameState!=='choosing'||!r.wordChoices.includes(word))return;
    startTurn(roomId,word);
  });
  
  s.on('draw',d=>{
    const r=rooms[d.roomId];
    if(!r||s.id!==r.currentDrawer||r.gameState!=='playing')return;
    s.to(d.roomId).emit('drawData',d);
  });
  
  s.on('clearCanvas',({roomId})=>{
    const r=rooms[roomId];if(!r||s.id!==r.currentDrawer)return;
    s.to(roomId).emit('clearCanvas');
  });
  
  s.on('guess',({roomId,text})=>{
    const r=rooms[roomId];if(!r||!text)return;
    const t=text.trim();if(!t)return;
    const av = s.data.avatar || 'av1';
    if(r.gameState!=='playing'||s.id===r.currentDrawer){
      io.to(roomId).emit('chatMessage',{name:s.data.playerName,avatar:av,text:t});return;
    }
    if(r.guessedIds.includes(s.id)){
      io.to(roomId).emit('chatMessage',{name:s.data.playerName,avatar:av,text:t,muted:true});return;
    }
    if(t.toLowerCase()===r.currentWord.toLowerCase()){
      r.guessedIds.push(s.id);
      const pts=Math.max(10,Math.round(r.timeLeft*10));
      const p=r.players.find(x=>x.id===s.id);
      const d=r.players.find(x=>x.id===r.currentDrawer);
      if(p)p.score+=pts;
      if(d)d.score+=Math.round(pts*0.5);
      io.to(roomId).emit('correctGuess',{playerId:s.id,playerName:s.data.playerName,avatar:av,points:pts});
      broadcast(roomId);
      const nd=r.players.filter(x=>x.id!==r.currentDrawer);
      if(r.guessedIds.length>=nd.length)endTurn(roomId);
    }else{
      io.to(roomId).emit('chatMessage',{name:s.data.playerName,avatar:av,text:t});
    }
  });
  
  s.on('disconnect',()=>{
    const{roomId,playerName}=s.data;
    if(!roomId)return;
    cleanupPlayer(s,roomId,playerName);
  });
});

const PORT=process.env.PORT||3001;
server.listen(PORT,()=>console.log('Serveur sur port '+PORT));