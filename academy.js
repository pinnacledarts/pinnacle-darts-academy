// Pinnacle Darts Academy: shared sign-in, access check and helpers. Every page loads this.
(function () {
  var cfg = window.PD_CONFIG || {};
  var client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  window.sbClient = client;
  [['icon', 'favicon.ico', ''], ['icon', 'favicon-32.png', 'image/png'], ['apple-touch-icon', 'apple-touch-icon.png', '']].forEach(function (i) { var l = document.createElement('link'); l.rel = i[0]; l.href = i[1]; if (i[2]) { l.type = i[2]; } document.head.appendChild(l); });

  // First name + initial of surname, e.g. "John Smith" -> "John S."
  function displayName(fullName, username) {
    if (!fullName) { return username || 'Player'; }
    var parts = fullName.trim().split(/\s+/);
    if (parts.length < 2) { return parts[0]; }
    return parts[0] + ' ' + parts[parts.length - 1].charAt(0).toUpperCase() + '.';
  }

  // Works out whether the visitor may use the Academy.
  // state: 'signed_out' | 'ok' | 'pending' | 'denied' | 'no_access'
  async function getAccessState() {
    var sessionResult = await client.auth.getSession();
    var session = sessionResult.data ? sessionResult.data.session : null;
if (!session) { return { state: 'signed_out' }; }
    if (session.user.user_metadata && session.user.user_metadata.must_change_password) { window.location.href = 'change-password.html'; return { state: 'must_change', session: session }; }    var profileResult = await client.from('profiles').select('full_name, username, access, access_status, is_admin').eq('id', session.user.id).single();
    var profile = profileResult.data;
    if (!profile) { return { state: 'no_access', session: session }; }
    var result = { session: session, profile: profile, isAdmin: !!profile.is_admin };
    if (profile.is_admin) { result.state = 'ok'; return result; }
    if (profile.access_status === 'pending') { result.state = 'pending'; return result; }
    if (profile.access_status === 'denied') { result.state = 'denied'; return result; }
    if (profile.access !== 'academy' && profile.access !== 'both') { result.state = 'no_access'; return result; }
    result.state = 'ok';
    return result;
  }

  async function signOut() {
    await client.auth.signOut();
    window.location.href = 'index.html';
  }

  // Call at the top of every page except index.html. Sends signed-out or blocked visitors to the sign-in page.
  async function requireAccess(options) {
    var access = await getAccessState();
    if (access.state !== 'ok' || (options && options.admin && !access.isAdmin)) {
      window.location.href = 'index.html';
      return null;
    }
    return access;
  }

  window.PDA = { client: client, displayName: displayName, getAccessState: getAccessState, signOut: signOut, requireAccess: requireAccess };
})();
