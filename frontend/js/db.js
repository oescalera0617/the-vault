const vaultDb = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);

// The current login session, or null if nobody is logged in
async function getSession() {
  const { data } = await vaultDb.auth.getSession();
  return data.session;
}

// Calls our Express server as the logged-in user.
// Returns the JSON answer, or throws an Error with a readable message.
async function authedFetch(path, options = {}) {
  const session = await getSession();
  if (!session) throw new Error("Please log in again.");

  let response;
  try {
    response = await fetch(`${CONFIG.API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
    });
  } catch (networkError) {
    throw new Error("Couldn't reach the server. Is it running?");
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.error || "Something went wrong.");
    error.status = response.status;
    throw error;
  }
  return body;
}
