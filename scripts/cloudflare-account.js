// Descubre la cuenta que aloja el Worker existente. Nunca imprime ni guarda el token.
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) throw new Error('Falta el secreto de despliegue de Cloudflare.');
async function api(path) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, { headers: { Authorization: `Bearer ${token}` } });
  const body = await res.json();
  if (!res.ok || !body.success) throw new Error(`Cloudflare no permite consultar ${path.replace(/[a-f0-9]{32}/gi,'<cuenta>')} (${res.status}).`);
  return body;
}
const matches=[];
for(let page=1; page<=10; page++) {
  const result=await api(`/accounts?per_page=50&page=${page}`);
  for(const a of result.result ?? []) {
    // En cuentas ajenas al token específico se puede rechazar la consulta: no son candidatas.
    let subdomain;
    try { subdomain=await api(`/accounts/${a.id}/workers/subdomain`); } catch { continue; }
    if(subdomain.result?.subdomain!=='mivotunning') continue;
    const scripts=await api(`/accounts/${a.id}/workers/scripts`);
    if(scripts.result?.some(s=>s.id==='tienda')) matches.push(a.id);
  }
  if(page >= (result.result_info?.total_pages ?? 1)) break;
}
if(matches.length!==1) throw new Error('No se pudo identificar una única cuenta con el Worker tienda.mivotunning.workers.dev. No se realizará el despliegue.');
process.stdout.write(matches[0]);
