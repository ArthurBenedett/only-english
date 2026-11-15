// Onde as parties (salas) ficam guardadas.
//  - Na internet: Redis da Upstash, falando por HTTP (sem nenhum pacote).
//  - No seu computador: memória, só para testar (some quando o servidor fecha).
// Tudo é guardado com prazo de validade: as salas se apagam sozinhas.

export class StoreError extends Error {
  constructor(message, code = 'store') {
    super(message);
    this.name = 'StoreError';
    this.code = code;
  }
}

function upstashConfig(env = process.env) {
  // a integração da Vercel usa os nomes KV_*; a Upstash direta usa UPSTASH_*
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

// ---------- Upstash ----------
// CAS = "troque só se ainda for o valor que eu li": evita que dois pedidos simultâneos se atropelem.
const CAS_SCRIPT = "local cur = redis.call('GET', KEYS[1]) if cur == ARGV[1] then redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3]) return 1 end return 0";

function upstashStore({ url, token }) {
  return {
    kind: 'upstash',
    // um pedido HTTP com vários comandos; devolve uma lista de resultados
    async run(commands) {
      const body = commands.map(([name, ...args]) => (name === 'CAS' ? ['EVAL', CAS_SCRIPT, '1', ...args] : [name, ...args]));
      let res;
      try {
        res = await fetch(`${url}/pipeline`, {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(8000),
        });
      } catch {
        throw new StoreError('Não consegui falar com o banco de dados.', 'unreachable');
      }
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data)) throw new StoreError('O banco de dados recusou o pedido.', 'refused');
      return data.map((item) => {
        if (item.error) throw new StoreError('O banco de dados devolveu um erro.', 'command');
        return item.result;
      });
    },
  };
}

// ---------- memória (só no seu computador) ----------
function memoryStore() {
  const data = new Map(); // chave -> { value, expires }
  const live = (key) => {
    const entry = data.get(key);
    if (entry && entry.expires && entry.expires < Date.now()) {
      data.delete(key);
      return null;
    }
    return entry ?? null;
  };
  const touch = (entry, ttl) => { if (ttl) entry.expires = Date.now() + Number(ttl) * 1000; };
  const ensure = (key, make) => {
    let entry = live(key);
    if (!entry) { entry = { value: make(), expires: 0 }; data.set(key, entry); }
    return entry;
  };

  const commands = {
    GET: ([key]) => live(key)?.value ?? null,
    SET: ([key, value, ...opts]) => {
      if (opts.includes('NX') && live(key)) return null;
      const ex = opts.indexOf('EX');
      data.set(key, { value: String(value), expires: ex >= 0 ? Date.now() + Number(opts[ex + 1]) * 1000 : 0 });
      return 'OK';
    },
    CAS: ([key, oldValue, newValue, ttl]) => {
      const entry = live(key);
      if (!entry || entry.value !== oldValue) return 0;
      entry.value = newValue;
      touch(entry, ttl);
      return 1;
    },
    DEL: (keys) => keys.reduce((n, key) => n + (data.delete(key) ? 1 : 0), 0),
    HSET: ([key, field, value]) => { ensure(key, () => new Map()).value.set(field, String(value)); return 1; },
    HGET: ([key, field]) => live(key)?.value.get(field) ?? null,
    HDEL: ([key, ...fields]) => fields.reduce((n, field) => n + (live(key)?.value.delete(field) ? 1 : 0), 0),
    HGETALL: ([key]) => [...(live(key)?.value ?? new Map())].flat(),
    LPUSH: ([key, value]) => ensure(key, () => []).value.unshift(String(value)),
    LTRIM: ([key, start, stop]) => { const e = live(key); if (e) e.value = e.value.slice(Number(start), Number(stop) + 1); return 'OK'; },
    LRANGE: ([key, start, stop]) => (live(key)?.value ?? []).slice(Number(start), Number(stop) + 1),
    EXPIRE: ([key, ttl]) => { const e = live(key); if (!e) return 0; touch(e, ttl); return 1; },
    // contador: soma 1 e devolve o novo valor (usado pelos limites do modo demonstração)
    INCR: ([key]) => { const e = ensure(key, () => 0); e.value = Number(e.value) + 1; return e.value; },
  };

  return {
    kind: 'memory',
    async run(list) {
      return list.map(([name, ...args]) => {
        if (!commands[name]) throw new StoreError(`comando desconhecido: ${name}`);
        return commands[name](args);
      });
    },
  };
}

let instance = null;
export function getStore() {
  if (instance) return instance;
  const config = upstashConfig();
  if (config) instance = upstashStore(config);
  else if (!process.env.VERCEL) instance = memoryStore();
  else throw new StoreError('As parties ainda não foram ligadas a um banco de dados.', 'not_configured');
  return instance;
}

// só para os testes: esquece o banco já escolhido (para testar outra configuração)
export function resetStoreForTests() {
  instance = null;
}

// o Redis devolve listas planas [campo, valor, campo, valor]; aqui viram objeto
export function pairs(flat = []) {
  const out = {};
  for (let i = 0; i + 1 < flat.length; i += 2) out[flat[i]] = flat[i + 1];
  return out;
}
