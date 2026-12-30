// Home doesn't join the multiplayer session. It can see the size of each
// place without receiving names, positions or account details.
export function sendPlayerCounts(request, response, players) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const counts = { neighborhood: 0, city: 0, yoyle: 0 };
  for (const { state, socket } of players.values()) {
    if (socket.readyState === 1 && Object.hasOwn(counts, state.placeId)) counts[state.placeId]++;
  }
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(request.method === 'HEAD' ? undefined : JSON.stringify(counts));
}
