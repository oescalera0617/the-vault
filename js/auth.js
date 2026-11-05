// The connection from the browser to Supabase.
// "supabase" is the global object the CDN script provides.
const vaultDb = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY);

// Shortcut: find an element by its id
const $ = (id) => document.getElementById(id);

// ---------- Messages ----------
// textContent keeps text as plain text, never as HTML.
function showMessage(text, type) {
  const box = $("auth-message");
  box.textContent = text;
  box.className = `notification ${type}`;
}

function clearMessage() {
  $("auth-message").className = "notification is-hidden";
}

// Updates the big greeting at the top of the page
function setHero(title, sub) {
  $("auth-hero-title").textContent = title;
  $("auth-hero-sub").textContent = sub;
}

// ---------- Log in / sign up toggle ----------
let mode = "login";

function setMode(newMode) {
  mode = newMode;
  const isLogin = mode === "login";
  $("login-form").classList.toggle("is-hidden", !isLogin);
  $("signup-form").classList.toggle("is-hidden", isLogin);
  $("auth-heading").textContent = isLogin ? "Log in" : "Create account";
  if (isLogin) setHero("Hello", "Welcome back!");
  else setHero("Join us", "Create a free account");
  $("auth-toggle").textContent = isLogin
    ? "New here? Create an account"
    : "Already have an account? Log in";
  clearMessage();
}

$("auth-toggle").addEventListener("click", () => {
  setMode(mode === "login" ? "signup" : "login");
});

// ---------- Sign up ----------
$("signup-form").addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the page from reloading
  clearMessage();

  const { data, error } = await vaultDb.auth.signUp({
    email: $("signup-email").value.trim(),
    password: $("signup-password").value,
  });

  if (error) {
    return showMessage(error.message, "is-danger");
  }
  if (!data.session) {
    // Happens when "Confirm email" is turned on in Supabase
    return showMessage("Check your email to confirm your account.", "is-info");
  }
  $("signup-form").reset();
});

// ---------- Log in ----------
$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  clearMessage();

  const { error } = await vaultDb.auth.signInWithPassword({
    email: $("login-email").value.trim(),
    password: $("login-password").value,
  });

  if (error) {
    // Deliberately vague: don't reveal whether the email exists
    return showMessage(
      "Couldn't log in. Check your email and password.",
      "is-danger",
    );
  }
  $("login-form").reset();
});

// ---------- Log out ----------
$("logout-button").addEventListener("click", async () => {
  await vaultDb.auth.signOut();
});

// ---------- Show the right view ----------
async function render(session) {
  const loggedIn = Boolean(session);
  $("logged-out").classList.toggle("is-hidden", loggedIn);
  $("logged-in").classList.toggle("is-hidden", !loggedIn);
  if (!loggedIn) return setMode(mode); // also resets the greeting
  setHero("Hello", "Good to see you again!");

  $("account-email").textContent = session.user.email;

  // Row-level security means this can only ever return YOUR row.
  // .eq("id", ...) matters because employees are allowed to see every row.
  const { data, error } = await vaultDb
    .from("profiles")
    .select("display_name, store_credit")
    .eq("id", session.user.id)
    .maybeSingle();

  if (error || !data) {
    console.error(error);
    $("account-name").textContent = "friend";
    return showMessage("Couldn't load your profile.", "is-danger");
  }
  $("account-name").textContent = data.display_name;
  $("account-initial").textContent =
    data.display_name.charAt(0).toUpperCase() || "?";
  $("account-credit").textContent = `$${Number(data.store_credit).toFixed(2)}`;
}

// Runs once when the page loads, then again on every login or logout.
// setTimeout avoids a known Supabase quirk with database calls inside this callback.
vaultDb.auth.onAuthStateChange((event, session) => {
  setTimeout(() => render(session), 0);
});
