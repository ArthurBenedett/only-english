// Conversa com a IA (Groq ou Claude). A chave só existe aqui, no servidor: nunca vai para o navegador.

export class ProviderError extends Error {
  // kind: 'misconfigured' | 'auth' | 'rate_limit' | 'timeout' | 'upstream'
  constructor(kind, detail) {
    super(detail);
    this.name = 'ProviderError';
    this.kind = kind;
    this.detail = detail;
  }
}

const TIMEOUT_MS = 25_000;
const MAX_OUTPUT_TOKENS = 500;

const PROVIDERS = {
  groq: { keyVar: 'GROQ_API_KEY', modelVar: 'GROQ_MODEL', defaultModel: 'openai/gpt-oss-120b', keysUrl: 'https://console.groq.com/keys' },
  anthropic: { keyVar: 'ANTHROPIC_API_KEY', modelVar: 'CLAUDE_MODEL', defaultModel: 'claude-haiku-5-5', keysUrl: 'https://console.anthropic.com/settings/keys' },
};

export function providerConfig(env = process.env) {
  const name = (env.PROVIDER || 'groq').toLowerCase();
  const spec = PROVIDERS[name];
  if (!spec) throw new ProviderError('misconfigured', `PROVIDER "${name}" não existe. Use "groq" ou "anthropic".`);

  const key = env[spec.keyVar];
  if (!key || key === 'cole_sua_chave_aqui') {
    throw new ProviderError('misconfigured', `Falta a chave da API. Defina ${spec.keyVar} (para criar: ${spec.keysUrl}).`);
  }
  return { name, key, model: env[spec.modelVar] || spec.defaultModel };
}

async function post(url, headers, payload) {
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError') throw new ProviderError('timeout', 'A IA demorou demais para responder.');
    throw new ProviderError('upstream', 'Não consegui falar com a IA.');
  }

  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;

  const detail = data?.error?.message ?? `A IA respondeu com erro ${res.status}.`;
  if (res.status === 401 || res.status === 403) throw new ProviderError('auth', detail);
  if (res.status === 429) throw new ProviderError('rate_limit', detail);
  throw new ProviderError('upstream', detail);
}

async function askGroq({ key, model }, system, messages, maxTokens, temperature) {
  const data = await post(
    'https://api.groq.com/openai/v1/chat/completions',
    { authorization: `Bearer ${key}` },
    {
      model,
      max_completion_tokens: maxTokens,
      temperature,
      response_format: { type: 'json_object' },
      // modelos gpt-oss "pensam" antes de responder; esforço baixo deixa a conversa por voz mais ágil
      ...(model.includes('gpt-oss') && { reasoning_effort: 'low' }),
      messages: [{ role: 'system', content: system }, ...messages],
    },
  );
  return data.choices?.[0]?.message?.content ?? '';
}

async function askAnthropic({ key, model }, system, messages, maxTokens, temperature) {
  const data = await post(
    'https://api.anthropic.com/v1/messages',
    { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    { model, max_tokens: maxTokens, temperature: Math.min(temperature, 1), system, messages },
  );
  return (data.content ?? []).filter((b) => b.type === 'text').map((b) => b.text).join('');
}

// Só para o agente (lib/agent.js): devolve a mensagem INTEIRA, que pode ser um texto ou um pedido de tool.
// Fica separada da conversa porque a Groq não aceita modo JSON junto com tools. Temperatura 0: respostas mais estáveis.
export async function askWithTools({ system, messages, tools, maxTokens = MAX_OUTPUT_TOKENS, temperature = 0 }) {
  const { name, key, model } = providerConfig();
  if (name !== 'groq') throw new ProviderError('misconfigured', 'O agente só funciona com PROVIDER=groq.');
  const data = await post(
    'https://api.groq.com/openai/v1/chat/completions',
    { authorization: `Bearer ${key}` },
    {
      model,
      max_completion_tokens: maxTokens,
      temperature,
      tools,
      ...(model.includes('gpt-oss') && { reasoning_effort: 'low' }),
      messages: [{ role: 'system', content: system }, ...messages],
    },
  );
  return data.choices?.[0]?.message ?? {};
}

// temperature: quanto mais alta, mais variadas as respostas (a roda usa mais alta para não repetir perguntas)
export function ask({ system, messages, maxTokens = MAX_OUTPUT_TOKENS, temperature = 0.7 }) {
  const config = providerConfig();
  return config.name === 'anthropic'
    ? askAnthropic(config, system, messages, maxTokens, temperature)
    : askGroq(config, system, messages, maxTokens, temperature);
}
