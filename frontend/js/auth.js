// The connection from the browser to Supabase.

// Shortcut: find an element by its id
const $ = (id) => document.getElementById(id);

// ---------- CAPTCHA (Cloudflare Turnstile) ----------
// Each form gets its own widget. A token works only once, so we reset after every attempt.
const captcha = {
  login: { id: null, token: null },
  signup: { id: null, token: null },
};

function renderCaptcha(kind) {
  const slot = captcha[kind];
  if (slot.id !== null) return; // already drawn
  if (!window.turnstile || !CONFIG.TURNSTILE_SITE_KEY) return; // not ready, or not set up

  const dark = document.documentElement.dataset.vaultTheme === "dark";
  slot.id = turnstile.render(`#${kind}-captcha`, {
    sitekey: CONFIG.TURNSTILE_SITE_KEY,
    theme: dark ? "dark" : "light",
    size: window.innerWidth < 400 ? "compact" : "normal", // fits small phones
    callback: (token) => (slot.token = token),
    "expired-callback": () => (slot.token = null),
    "error-callback": () => (slot.token = null),
  });
}

function resetCaptcha(kind) {
  const slot = captcha[kind];
  slot.token = null;
  if (slot.id !== null) turnstile.reset(slot.id);
}

// The token to send. undefined = CAPTCHA isn't set up. null = the check hasn't finished yet.
function captchaToken(kind) {
  if (!CONFIG.TURNSTILE_SITE_KEY) return undefined;
  return captcha[kind].token;
}

function authErrorText(error, fallback) {
  return /captcha/i.test(error.message)
    ? "The security check failed. Please try again."
    : fallback;
}

// Cloudflare's script calls this once it has loaded
window.onTurnstileReady = () => renderCaptcha(mode);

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
  renderCaptcha(isLogin ? "login" : "signup"); // the sign-up widget is drawn the first time that form is shown
}

$("auth-toggle").addEventListener("click", () => {
  setMode(mode === "login" ? "signup" : "login");
});

// ---------- Sign up ----------
$("signup-form").addEventListener("submit", async (event) => {
  event.preventDefault(); // stop the page from reloading
  clearMessage();

  const token = captchaToken("signup");
  if (token === null) {
    return showMessage(
      "Please wait for the security check to finish.",
      "is-danger",
    );
  }

  const { data, error } = await vaultDb.auth.signUp({
    email: $("signup-email").value.trim(),
    password: $("signup-password").value,
    options: { captchaToken: token },
  });
  resetCaptcha("signup"); // each token works only once

  if (error) {
    return showMessage(authErrorText(error, error.message), "is-danger");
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

  const token = captchaToken("login");
  if (token === null) {
    return showMessage(
      "Please wait for the security check to finish.",
      "is-danger",
    );
  }

  const { error } = await vaultDb.auth.signInWithPassword({
    email: $("login-email").value.trim(),
    password: $("login-password").value,
    options: { captchaToken: token },
  });
  resetCaptcha("login");

  if (error) {
    // Deliberately vague: don't reveal whether the email exists
    return showMessage(
      authErrorText(error, "Couldn't log in. Check your email and password."),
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
    .select("display_name, store_credit, role")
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
  $("staff-link").classList.toggle("is-hidden", data.role !== "employee");
}

// Runs once when the page loads, then again on every login or logout.
// setTimeout avoids a known Supabase quirk with database calls inside this callback.
vaultDb.auth.onAuthStateChange((event, session) => {
  setTimeout(() => render(session), 0);
});
