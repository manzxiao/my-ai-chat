const CONFIG_URL = 'https://cookbook.foodtruck-qa.com/ajax/agent/config/list';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get('sessionId');

  const response = await fetch(CONFIG_URL, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...(sessionId ? { Cookie: `SessionId=${sessionId}` } : {}),
    },
  });

  const data = await response.json();
  return Response.json(data);
}
