// A rota /api/party: todas as ações das salas passam por aqui, uma por vez, com as mesmas
// proteções das outras rotas (origem, limites, trava da internet) e mais uma chave por pessoa.
import { errorResponse } from './errors.js';
import {
  HttpError, LIMITS, json, checkSameOrigin, clientIp, enforceRateLimit, enforceAccessCode,
  enforceProductionSafety, readLimitedText, joinMissLocked, noteJoinMiss,
} from './security.js';
import {
  createParty, joinParty, getState, myFeedback, startParty, submitTurn, skipTurn,
  setPaused, removeStudent, endParty, wipeParty, normalizeCode, expireTurn, updateSettings,
} from './party.js';

const bad = () => new HttpError(400, 'bad_request', 'Pedido inválido.');
const isKey = (v) => typeof v === 'string' && /^[a-f0-9]{32}$/.test(v);
const isId = (v) => typeof v === 'string' && /^[a-f0-9]{8}$/.test(v);

// qual limite cada ação consome
const BUCKET = {
  state: 'party-poll', feedback: 'party-poll',
  create: 'party-create',
  start: 'party-ai', submit: 'party-ai', skip: 'party-ai', expire: 'party-ai',
};

// cada ação confere os campos que recebe e chama a regra correspondente
const ACTIONS = {
  create: (d) => createParty({ topic: d.topic, level: d.level, mode: d.mode, turnSeconds: d.turnSeconds, shuffle: d.shuffle, shareTranscript: d.shareTranscript, onTimeout: d.onTimeout, studentVoice: d.studentVoice, skipAbsent: d.skipAbsent, scene: d.scene, sceneView: d.sceneView }),
  join: (d, code) => joinParty({ code, name: d.name }),
  state: (d, code) => {
    if (d.role === 'teacher' ? !isKey(d.key) : !(d.role === 'student' && isId(d.id) && isKey(d.key))) throw bad();
    return getState({ code, role: d.role, id: d.id, key: d.key, rev: d.rev, beat: d.beat === true });
  },
  feedback: (d, code) => {
    if (!isId(d.id) || !isKey(d.key)) throw bad();
    return myFeedback({ code, studentId: d.id, key: d.key });
  },
  start: (d, code) => { if (!isKey(d.key)) throw bad(); return startParty({ code, key: d.key }); },
  submit: (d, code) => {
    if (!isId(d.id) || !isKey(d.key) || typeof d.text !== 'string') throw bad();
    return submitTurn({ code, studentId: d.id, key: d.key, text: d.text, voice: d.voice === true, unsure: d.unsure === true });
  },
  skip: (d, code) => { if (!isKey(d.key)) throw bad(); return skipTurn({ code, key: d.key }); },
  // fim do tempo da vez: o aluno da vez chama com a chave dele; a tela do professor chama com a chave dela
  expire: (d, code) => {
    if (!Number.isInteger(d.n) || d.n < 0) throw bad();
    if (d.id !== undefined) {
      if (!isId(d.id) || !isKey(d.key)) throw bad();
      return expireTurn({ code, studentId: d.id, key: d.key, n: d.n });
    }
    if (!isKey(d.key)) throw bad();
    return expireTurn({ code, key: d.key, n: d.n });
  },
  settings: (d, code) => { if (!isKey(d.key)) throw bad(); return updateSettings({ code, key: d.key, settings: d.settings }); },
  pause: (d, code) => { if (!isKey(d.key)) throw bad(); return setPaused({ code, key: d.key, paused: true }); },
  resume: (d, code) => { if (!isKey(d.key)) throw bad(); return setPaused({ code, key: d.key, paused: false }); },
  remove: (d, code) => {
    if (!isKey(d.key) || !isId(d.studentId)) throw bad();
    return removeStudent({ code, key: d.key, studentId: d.studentId });
  },
  end: (d, code) => { if (!isKey(d.key)) throw bad(); return endParty({ code, key: d.key }); },
  wipe: (d, code) => { if (!isKey(d.key)) throw bad(); return wipeParty({ code, key: d.key }); },
};

export async function handleParty(request) {
  try {
    if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Método não permitido.');
    enforceProductionSafety();
    checkSameOrigin(request);

    const type = (request.headers.get('content-type') ?? '').toLowerCase();
    if (!type.startsWith('application/json')) throw new HttpError(415, 'unsupported_media_type', 'Formato não aceito.');
    const raw = await readLimitedText(request, LIMITS.maxPartyBodyBytes);
    let data;
    try { data = JSON.parse(raw); } catch { throw bad(); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw bad();

    const run = Object.hasOwn(ACTIONS, data.action) ? ACTIONS[data.action] : null;
    if (!run) throw bad();

    const ip = clientIp(request);
    enforceRateLimit(ip, BUCKET[data.action] ?? 'party-action');

    let code = null;
    if (data.action === 'create') {
      enforceAccessCode(request, ip); // só quem tem o código de acesso cria salas (isso é o que limita o uso da IA)
    } else {
      code = normalizeCode(data.code);
      if (code.length !== 5) throw bad();
    }

    if (data.action === 'join') {
      if (joinMissLocked(ip)) throw new HttpError(429, 'rate_limited', 'Muitos códigos errados. Espere alguns minutos.');
      try {
        return json(200, await run(data, code));
      } catch (err) {
        if (err instanceof HttpError && err.code === 'party_not_found') noteJoinMiss(ip);
        throw err;
      }
    }
    return json(200, await run(data, code));
  } catch (err) {
    return errorResponse(err, 'party');
  }
}
