import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import Canvas from './Canvas';
import Avatar, { AVATAR_IDS } from './Avatar';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';
const socket = io(SOCKET_URL);

const T = {
  fr: {
    subtitle: 'Dessine, devine, gagne!',
    chooseAvatar: 'Choisis ton avatar',
    yourName: 'Ton nom',
    roomId: 'Room ID (ex: abc123)',
    join: 'Rejoindre',
    topScores: 'Top Scores',
    pts: 'pts',
    players: 'Joueurs',
    settings: 'Paramètres',
    difficulty: 'Difficulté',
    timePerTurn: 'Temps/tour',
    rounds: 'Rounds',
    hints: 'Indices',
    maxPlayers: 'Max joueurs',
    off: 'Off',
    startGame: 'Démarrer la partie',
    waitingHost: "En attente de l'hôte...",
    chooseWord: 'Choisis un mot:',
    isChoosing: 'choisit un mot...',
    wordWas: 'Le mot était:',
    yourResponse: 'Ta réponse...',
    send: 'Envoyer',
    gameOver: 'Partie terminée!',
    thisGame: 'Cette partie',
    bestScores: 'Meilleurs scores',
    replay: 'Rejouer (retour au lobby)',
    waitingReplay: "En attente de l'hôte pour rejouer...",
    chat: 'Chat',
    found: 'a trouvé!',
    left: 'a quitté.',
    leave: 'Quitter',
    quitConfirm: 'Quitter la partie?',
    restartConfirm: 'Rejouer? Retour au lobby, scores remis à zéro.',
    nameTaken: 'Nom déjà pris.',
    gameStarted: 'Partie déjà commencée.',
    roomFull: 'Room pleine.',
    minPlayers: 'Il faut 2 joueurs min.',
    easy: 'Facile', medium: 'Moyen', hard: 'Difficile',
    clear: 'Effacer',
    language: 'Langue'
  },
  en: {
    subtitle: 'Draw, guess, win!',
    chooseAvatar: 'Choose your avatar',
    yourName: 'Your name',
    roomId: 'Room ID (e.g. abc123)',
    join: 'Join',
    topScores: 'Top Scores',
    pts: 'pts',
    players: 'Players',
    settings: 'Settings',
    difficulty: 'Difficulty',
    timePerTurn: 'Time/turn',
    rounds: 'Rounds',
    hints: 'Hints',
    maxPlayers: 'Max players',
    off: 'Off',
    startGame: 'Start game',
    waitingHost: 'Waiting for host...',
    chooseWord: 'Choose a word:',
    isChoosing: 'is choosing a word...',
    wordWas: 'The word was:',
    yourResponse: 'Your answer...',
    send: 'Send',
    gameOver: 'Game over!',
    thisGame: 'This game',
    bestScores: 'Best scores',
    replay: 'Replay (back to lobby)',
    waitingReplay: 'Waiting for host to replay...',
    chat: 'Chat',
    found: 'found it!',
    left: 'left.',
    leave: 'Leave',
    quitConfirm: 'Leave the game?',
    restartConfirm: 'Replay? Back to lobby, scores reset.',
    nameTaken: 'Name already taken.',
    gameStarted: 'Game already started.',
    roomFull: 'Room is full.',
    minPlayers: 'Need at least 2 players.',
    easy: 'Easy', medium: 'Medium', hard: 'Hard',
    clear: 'Clear',
    language: 'Language'
  }
};

const DIFF_EMOJI = { facile: '🟢', moyen: '🟡', difficile: '🔴' };
const ERROR_MAP = {
  'Nom deja pris.': 'nameTaken',
  'Partie deja commencee.': 'gameStarted',
  'Room pleine.': 'roomFull',
  'Il faut 2 joueurs min.': 'minPlayers'
};

function LangToggle({ lang, setLang, compact }) {
  return (
    <div className={`lang-toggle ${compact ? 'compact' : ''}`}>
      <button className={lang === 'fr' ? 'active' : ''} onClick={() => setLang('fr')} title="Français">🇫🇷 FR</button>
      <button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')} title="English">🇬🇧 EN</button>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('yassine_lang') || 'fr');
  const t = T[lang];
  const DIFF_LABELS = { facile: t.easy, moyen: t.medium, difficile: t.hard };
  useEffect(() => { localStorage.setItem('yassine_lang', lang); }, [lang]);

  const [roomId, setRoomId] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [avatar, setAvatar] = useState(() => AVATAR_IDS[Math.floor(Math.random() * AVATAR_IDS.length)]);
  const [myAvatar, setMyAvatar] = useState('');
  const [joined, setJoined] = useState(false);
  const [players, setPlayers] = useState([]);
  const [gs, setGs] = useState({
    gameState: 'lobby', currentRound: 0, totalRounds: 3,
    currentDrawer: null, currentDrawerName: '', timeLeft: 0, turnTime: 60, hint: null, hostId: null,
    settings: { turnTime: 60, totalRounds: 3, hintInterval: 15, maxPlayers: 8, difficulty: 'moyen' }
  });
  const [wordChoices, setWordChoices] = useState([]);
  const [myWord, setMyWord] = useState('');
  const [roundEndInfo, setRoundEndInfo] = useState(null);
  const [gameEndInfo, setGameEndInfo] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [chat, setChat] = useState([]);
  const [guessText, setGuessText] = useState('');
  const [error, setError] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const chatRef = useRef(null);

  useEffect(() => {
    socket.on('playerList', setPlayers);
    socket.on('gameState', d => {
      setGs(d);
      if (d.gameState === 'lobby') { setGameEndInfo(null); setRoundEndInfo(null); setWordChoices([]); setMyWord(''); }
    });
    socket.on('wordChoices', setWordChoices);
    socket.on('yourWord', setMyWord);
    socket.on('roundStart', () => { setRoundEndInfo(null); setWordChoices([]); });
    socket.on('wordHint', h => setGs(prev => ({ ...prev, hint: h })));
    socket.on('timer', tm => setGs(prev => ({ ...prev, timeLeft: tm })));
    socket.on('roundEnd', info => { setRoundEndInfo(info); setWordChoices([]); setMyWord(''); });
    socket.on('gameEnd', info => { setGameEndInfo(info); if (info.leaderboard) setLeaderboard(info.leaderboard); });
    socket.on('leaderboard', setLeaderboard);
    socket.on('chatMessage', m => setChat(prev => [...prev, { system: false, ...m }]));
    socket.on('correctGuess', info => setChat(prev => [...prev, { system: true, type: 'correct', playerName: info.playerName, points: info.points, avatar: info.avatar }]));
    socket.on('playerLeft', info => setChat(prev => [...prev, { system: true, type: 'left', playerName: info.name }]));
    socket.on('gameError', e => {
      const key = ERROR_MAP[e.message];
      setError(key || e.message);
      setTimeout(() => setError(''), 4000);
    });
    return () => socket.off();
  }, []);

  useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight; }, [chat]);

  const handleJoin = e => {
    e.preventDefault();
    if (roomId && playerName) { setMyAvatar(avatar); socket.emit('joinRoom', { roomId, playerName, avatar }); setJoined(true); }
  };
  const updateSetting = (key, value) => socket.emit('updateSettings', { roomId, settings: { [key]: value } });

  const handleLeave = () => {
    if (!window.confirm(t.quitConfirm)) return;
    socket.emit('leaveRoom');
    setJoined(false); setPlayers([]); setChat([]); setWordChoices([]);
    setMyWord(''); setRoundEndInfo(null); setGameEndInfo(null); setError('');
    setGs(prev => ({ ...prev, gameState: 'lobby', currentDrawer: null, currentDrawerName: '', currentRound: 0, timeLeft: 0, hint: null }));
  };

  const handleRestart = () => {
    if (!window.confirm(t.restartConfirm)) return;
    socket.emit('restartGame', { roomId });
  };

  if (!joined) return (
    <div className="join">
      <div className="join-card">
        <div className="join-lang"><LangToggle lang={lang} setLang={setLang} /></div>
        <div className="logo">🎨</div>
        <h1>yassine</h1>
        <p className="subtitle">{t.subtitle}</p>

        <div className="avatar-picker">
          <label>{t.chooseAvatar}</label>
          <div className="avatar-grid">
            {AVATAR_IDS.map(id => (
              <button key={id} type="button" className={`avatar-opt ${avatar === id ? 'selected' : ''}`} onClick={() => setAvatar(id)}>
                <Avatar id={id} size="100%" />
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleJoin}>
          <input placeholder={t.yourName} value={playerName} onChange={e => setPlayerName(e.target.value)} required maxLength={20} />
          <input placeholder={t.roomId} value={roomId} onChange={e => setRoomId(e.target.value)} required />
          <button type="submit">
            <span className="btn-avatar"><Avatar id={avatar} size={26} /></span>
            {t.join} →
          </button>
        </form>
        {error && <div className="error">{t[error] || error}</div>}
        {leaderboard.length > 0 && (
          <div className="lb">
            <h3>🏆 {t.topScores}</h3>
            <ol>{leaderboard.slice(0, 5).map((s, i) => (
              <li key={i}><span className="rank">#{i + 1}</span><b>{s.name}</b><span className="pts">{s.best} {t.pts}</span></li>
            ))}</ol>
          </div>)}
      </div>
    </div>);

  const isHost = gs.hostId === socket.id;
  const isDrawer = gs.currentDrawer === socket.id;
  const timePercent = gs.turnTime ? (gs.timeLeft / gs.turnTime) * 100 : 0;

  return (
    <div className="app">
      <header>
        <div className="hdr-left"><span className="logo-small">🎨</span><span className="room-tag">Room: <b>{roomId}</b></span></div>
        <div className="hdr-mid">
          {gs.gameState === 'playing' && (<>
            <div className="timer-box" data-low={gs.timeLeft <= 10}>
              <div className="timer-bar" style={{ width: `${timePercent}%` }}></div>
              <span className="timer-text">⏱ {gs.timeLeft}s</span>
            </div>
            <span className="round-badge">R {gs.currentRound}/{gs.totalRounds}</span>
          </>)}
          {gs.gameState === 'lobby' && (
            <span className="diff-badge">{DIFF_EMOJI[gs.settings.difficulty]} {DIFF_LABELS[gs.settings.difficulty]}</span>)}
        </div>
        <div className="hdr-right">
          <LangToggle lang={lang} setLang={setLang} compact />
          <button className="leave-btn" onClick={handleLeave}>🚪 {t.leave}</button>
          <span className="user-tag">
            <span className="header-avatar"><Avatar id={myAvatar || avatar} size={26} /></span>
            {playerName}
          </span>
        </div>
      </header>
      {error && <div className="error">{t[error] || error}</div>}

      {gs.gameState === 'lobby' && (
        <div className="lobby-wrap">
          <div className="lobby">
            <h2>{t.players} <span className="count">{players.length}/{gs.settings.maxPlayers}</span></h2>
            <ul className="players-list">
              {players.map(p => (
                <li key={p.id}>
                  <span className="list-avatar"><Avatar id={p.avatar} size={36} /></span>
                  <span className="pname">{p.name}</span>
                  {p.id === gs.hostId && <span className="crown">👑</span>}
                </li>))}
            </ul>
            {isHost && (<>
              <button className="settings-toggle" onClick={() => setShowSettings(!showSettings)}>
                ⚙️ {t.settings} {showSettings ? '▲' : '▼'}
              </button>
              {showSettings && (
                <div className="settings-panel">
                  <div className="setting-row"><label>{t.difficulty}</label>
                    <div className="btn-group">
                      {['facile', 'moyen', 'difficile'].map(d => (
                        <button key={d} className={gs.settings.difficulty === d ? 'active' : ''} onClick={() => updateSetting('difficulty', d)}>
                          {DIFF_EMOJI[d]} {DIFF_LABELS[d]}
                        </button>))}
                    </div>
                  </div>
                  <div className="setting-row"><label>{t.timePerTurn}</label>
                    <div className="btn-group">
                      {[30, 45, 60, 90, 120].map(tm => (
                        <button key={tm} className={gs.settings.turnTime === tm ? 'active' : ''} onClick={() => updateSetting('turnTime', tm)}>{tm}s</button>))}
                    </div>
                  </div>
                  <div className="setting-row"><label>{t.rounds}</label>
                    <div className="btn-group">
                      {[2, 3, 5, 7, 10].map(n => (
                        <button key={n} className={gs.settings.totalRounds === n ? 'active' : ''} onClick={() => updateSetting('totalRounds', n)}>{n}</button>))}
                    </div>
                  </div>
                  <div className="setting-row"><label>{t.hints}</label>
                    <div className="btn-group">
                      {[0, 10, 15, 20, 30].map(n => (
                        <button key={n} className={gs.settings.hintInterval === n ? 'active' : ''} onClick={() => updateSetting('hintInterval', n)}>
                          {n === 0 ? t.off : `${n}s`}
                        </button>))}
                    </div>
                  </div>
                  <div className="setting-row"><label>{t.maxPlayers}</label>
                    <div className="btn-group">
                      {[2, 4, 6, 8, 12, 16].map(n => (
                        <button key={n} className={gs.settings.maxPlayers === n ? 'active' : ''} onClick={() => updateSetting('maxPlayers', n)}>{n}</button>))}
                    </div>
                  </div>
                </div>)}
              <button className="start-btn" onClick={() => socket.emit('startGame', { roomId })} disabled={players.length < 2}>
                🚀 {t.startGame}
              </button>
            </>)}
            {!isHost && <p className="waiting">⏳ {t.waitingHost}</p>}
          </div>
          {leaderboard.length > 0 && (
            <div className="lb-side"><h3>🏆 {t.topScores}</h3>
              <ol>{leaderboard.map((s, i) => (
                <li key={i}><span className="rank">#{i + 1}</span><b>{s.name}</b><span className="pts">{s.best}</span></li>))}
              </ol>
            </div>)}
        </div>)}

      {gs.gameState !== 'lobby' && (
        <div className="game">
          <div className="left">
            <div className="hint" data-state={gs.gameState}>
              {gs.gameState === 'playing' && (isDrawer
                ? <span className="word-reveal">✏️ {myWord}</span>
                : <span className="word-hint">{gs.hint}</span>)}
              {gs.gameState === 'choosing' && (isDrawer ? (
                <div className="choose-wrap">
                  <span className="choose-label">{t.chooseWord}</span>
                  <div className="word-choices">
                    {wordChoices.map(w => <button key={w} onClick={() => { socket.emit('chooseWord', { roomId, word: w }); setWordChoices([]); }}>{w}</button>)}
                  </div>
                </div>) : <span>💭 {gs.currentDrawerName} {t.isChoosing}</span>)}
              {gs.gameState === 'roundEnd' && roundEndInfo && (
                <span className="round-end">🎯 {t.wordWas} <b>{roundEndInfo.word}</b></span>)}
            </div>
            <Canvas socket={socket} roomId={roomId} canDraw={isDrawer && gs.gameState === 'playing'} clearLabel={t.clear} />
            {gs.gameState === 'playing' && !isDrawer && (
              <form onSubmit={e => { e.preventDefault(); if (guessText.trim()) { socket.emit('guess', { roomId, text: guessText }); setGuessText(''); } }} className="guess-form">
                <input placeholder={t.yourResponse} value={guessText} onChange={e => setGuessText(e.target.value)} autoFocus />
                <button type="submit">{t.send}</button>
              </form>)}
            {gameEndInfo && (
              <div className="end"><h2>🏁 {t.gameOver}</h2>
                <div className="end-scores"><h3>{t.thisGame}</h3>
                  <ol>{gameEndInfo.scores.map((s, i) => (
                    <li key={i} data-pos={i + 1}>
                      <span className="end-avatar"><Avatar id={s.avatar} size={28} /></span>
                      <b>{s.name}</b> — {s.score} {t.pts}
                    </li>))}</ol>
                </div>
                {isHost ? (
                  <button className="end-restart-btn" onClick={handleRestart}>🔄 {t.replay}</button>
                ) : (
                  <p className="waiting">⏳ {t.waitingReplay}</p>
                )}
              </div>)}
          </div>
          <div className="right">
            <h3>{t.players}</h3>
            <ul className="score-list">
              {[...players].sort((a, b) => b.score - a.score).map(p => (
                <li key={p.id} className={p.isDrawing ? 'drawing' : ''}>
                  <span className="list-avatar"><Avatar id={p.avatar} size={32} /></span>
                  <span className="pname">{p.name}</span>
                  <span className="pscore">{p.score}</span>
                  {p.isDrawing && <span className="pencil">✏️</span>}
                </li>))}
            </ul>
            <h3>💬 {t.chat}</h3>
            <div className="chat" ref={chatRef}>
              {chat.map((m, i) => (
                <div key={i} className={m.system ? 'sys' : 'msg'}>
                  {m.system ? (
                    m.type === 'correct' ? `✅ ${m.playerName} ${t.found} +${m.points}`
                    : m.type === 'left' ? `👋 ${m.playerName} ${t.left}`
                    : m.text
                  ) : (
                    <div className="msg-row">
                      <span className="chat-av"><Avatar id={m.avatar || 'av1'} size={22} /></span>
                      <span><b className="msg-name">{m.name}:</b> {m.text}</span>
                    </div>
                  )}
                </div>))}
            </div>
          </div>
        </div>)}
    </div>);
}