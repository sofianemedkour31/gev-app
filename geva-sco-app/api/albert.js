/*
 * Relais Vercel vers l'API Albert (DINUM).
 * La clé reste côté serveur : le navigateur n'envoie que des textes pseudonymisés.
 *
 * Variables d'environnement (Vercel › Settings › Environment Variables) :
 *   ALBERT_API_KEY   (obligatoire)  clé Albert API
 *   ALBERT_MODEL     (facultatif)   par défaut « gemma-4-31b-it »
 *   ALBERT_BASE_URL  (facultatif)   par défaut https://albert.api.etalab.gouv.fr/v1
 *   APP_TOKEN        (facultatif)   si défini, l'appli doit envoyer ce jeton (Paramètres › jeton d'accès)
 *
 * Contrat : POST { messages:[{role,content}], temperature?, max_tokens?, model?, thinking? } → { text, model }
 */
const BASE = (process.env.ALBERT_BASE_URL || 'https://albert.api.etalab.gouv.fr/v1').replace(/\/$/, '');
let fallbackModel = null;

async function complete(model, body, signal) {
  return fetch(`${BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.ALBERT_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, model, stream: false }),
    signal,
  });
}

// Si le modèle configuré n'existe pas (catalogue Albert mis à jour), on prend le premier modèle de chat disponible.
async function firstChatModel(signal) {
  if (fallbackModel) return fallbackModel;
  const r = await fetch(`${BASE}/models`, { headers: { Authorization: `Bearer ${process.env.ALBERT_API_KEY}` }, signal });
  if (!r.ok) return null;
  const data = await r.json();
  const chat = (data.data || []).filter(x => x.type === 'text-generation');
  const m = chat.find(x => /gemma/i.test(x.id + ' ' + (x.aliases || []).join(' '))) || chat[0];
  return (fallbackModel = m ? m.id : null);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'méthode non autorisée' });
  if (!process.env.ALBERT_API_KEY) return res.status(500).json({ error: 'ALBERT_API_KEY non configurée sur Vercel' });
  if (process.env.APP_TOKEN && req.headers['x-app-token'] !== process.env.APP_TOKEN) {
    return res.status(401).json({ error: 'jeton d’accès au relais incorrect (Paramètres)' });
  }

  const { messages, temperature = 0.2, max_tokens = 1200, model: asked, thinking } = req.body || {};
  const valid = Array.isArray(messages) && messages.length > 0 && messages.length <= 12 &&
    messages.every(m => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string');
  const size = valid ? messages.reduce((n, m) => n + m.content.length, 0) : 0;
  if (!valid || size > 80000) return res.status(400).json({ error: 'requête invalide ou trop longue' });

  // Le budget inclut le raisonnement du modèle, en plus du texte demandé.
  const requestedTokens = Number(max_tokens);
  const outputTokens = Number.isFinite(requestedTokens) ? Math.min(8000, Math.max(10, Math.ceil(requestedTokens))) : 1200;
  const body = {
    messages,
    temperature: Math.min(1, Math.max(0, Number(temperature) || 0.3)),
    max_tokens: outputTokens + 4096,
  };
  if (thinking) body.chat_template_kwargs = { enable_thinking: true };

  try {
    // Une échéance commune couvre le catalogue, la génération et sa relance.
    const signal = AbortSignal.timeout(280000);
    let model = typeof asked === 'string' && /^[\w.\-\/]{2,80}$/.test(asked)
      ? asked : process.env.ALBERT_MODEL || 'gemma-4-31b-it';
    let r = await complete(model, body, signal);
    if (r.status === 404 || r.status === 422) {
      const alt = await firstChatModel(signal);
      if (alt && alt !== model) { model = alt; r = await complete(model, body, signal); }
    }
    let data = await r.json().catch(() => ({}));
    // Recommencer une seule fois, sans renvoyer de texte tronqué ni le raisonnement.
    if (r.ok && data.choices?.[0]?.finish_reason === 'length') {
      r = await complete(model, { ...body, max_tokens: Math.min(16384, body.max_tokens * 2) }, signal);
      data = await r.json().catch(() => ({}));
    }
    if (!r.ok) {
      const detail = data.detail || data.error?.message || data.error || '';
      return res.status(502).json({ error: `Albert a répondu ${r.status}${detail ? ' : ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 200) : ''}` });
    }
    const choice = data.choices?.[0];
    if (choice?.finish_reason === 'length') {
      return res.status(502).json({ error: 'La réponse d’Albert dépasse encore la limite après une seconde tentative. Essayez une rubrique à la fois ou des notes plus courtes.' });
    }
    const text = choice?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(502).json({ error: 'Albert n’a renvoyé aucun texte. Réessayez.' });
    }
    return res.status(200).json({ text, model });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      return res.status(504).json({ error: 'Albert met trop de temps à répondre. Réessayez dans un instant ; vos notes sont conservées.' });
    }
    return res.status(502).json({ error: 'Albert injoignable : ' + err.message });
  }
};
