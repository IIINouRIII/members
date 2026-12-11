// Members: email and password login, a session, and private notes.
//
// The page is static. Supabase Auth keeps the accounts and the session.
// The notes table has row-level rules, so the database, not this script,
// decides what each user may read.

(function () {
  'use strict';

  var cfg = window.MEMBERS_CONFIG || {};
  var byId = function (id) { return document.getElementById(id); };
  var client = null;
  var user = null;
  var mode = 'in';

  function toggle(id, on) {
    byId(id).hidden = !on;
  }

  if (!cfg.url || !cfg.key || !window.supabase || !window.supabase.createClient) {
    toggle('setup', true);
    return;
  }

  client = window.supabase.createClient(cfg.url, cfg.key);

  function messageFor(error) {
    var text = (error && error.message) || 'Something went wrong.';
    if (/invalid login credentials/i.test(text)) return 'Wrong email or password.';
    if (/email not confirmed/i.test(text)) return 'Confirm your email first. Check your inbox.';
    if (/user already registered/i.test(text)) return 'That email already has an account. Sign in instead.';
    if (/password should be at least/i.test(text)) return 'The password needs 8 characters or more.';
    if (/after \d+ seconds/i.test(text)) return 'Too many tries. Wait a minute, then try again.';
    if (/relation "public.notes" does not exist/i.test(text)) return 'The notes table is missing. Run supabase.sql in the SQL Editor.';
    if (/row-level security/i.test(text)) return 'The database rules refused this. Run supabase.sql again.';
    if (/email address .* is invalid/i.test(text)) return 'That email address does not look right.';
    return text;
  }

  function renderAccount() {
    var box = byId('account');
    box.textContent = '';
    if (!user) {
      var open = document.createElement('button');
      open.type = 'button';
      open.textContent = 'Sign in';
      open.addEventListener('click', function () {
        toggle('authCard', true);
        byId('email').focus();
      });
      box.appendChild(open);
      return;
    }
    var mail = document.createElement('span');
    mail.className = 'mail';
    mail.textContent = user.email || '';
    var out = document.createElement('button');
    out.type = 'button';
    out.textContent = 'Sign out';
    out.addEventListener('click', signOut);
    box.appendChild(mail);
    box.appendChild(out);
  }

  function apply(session) {
    user = session && session.user ? session.user : null;
    renderAccount();
    if (user) {
      toggle('authCard', false);
      toggle('members', true);
      loadNotes();
    } else {
      toggle('members', false);
      toggle('authCard', true);
    }
  }

  // Auth ---------------------------------------------------------------

  function setMode(next) {
    mode = next;
    var isIn = mode === 'in';
    byId('tabIn').classList.toggle('on', isIn);
    byId('tabUp').classList.toggle('on', !isIn);
    byId('tabIn').setAttribute('aria-selected', String(isIn));
    byId('tabUp').setAttribute('aria-selected', String(!isIn));
    byId('authButton').textContent = isIn ? 'Sign in' : 'Create account';
    byId('password').autocomplete = isIn ? 'current-password' : 'new-password';
    byId('authHint').textContent = isIn
      ? 'New here? Use “Create account” above.'
      : 'The password needs 8 characters or more.';
    byId('authError').textContent = '';
    byId('authInfo').textContent = '';
  }

  byId('tabIn').addEventListener('click', function () { setMode('in'); });
  byId('tabUp').addEventListener('click', function () { setMode('up'); });

  byId('authForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    var email = byId('email').value.trim();
    var password = byId('password').value;
    var error = byId('authError');
    var info = byId('authInfo');
    var button = byId('authButton');

    error.textContent = '';
    info.textContent = '';

    if (email.indexOf('@') < 1) {
      error.textContent = 'Type your email address.';
      return;
    }
    if (password.length < 8) {
      error.textContent = 'The password needs 8 characters or more.';
      return;
    }

    button.disabled = true;
    button.textContent = mode === 'in' ? 'Signing in…' : 'Creating…';

    try {
      if (mode === 'in') {
        var result = await client.auth.signInWithPassword({ email: email, password: password });
        if (result.error) {
          error.textContent = messageFor(result.error);
          return;
        }
        byId('password').value = '';
      } else {
        var created = await client.auth.signUp({ email: email, password: password });
        if (created.error) {
          error.textContent = messageFor(created.error);
          return;
        }
        byId('password').value = '';
        if (!created.data.session) {
          setMode('in');
          info.textContent = 'Account created. Open the link in the email, then sign in.';
        }
      }
    } catch (err) {
      error.textContent = 'The network did not answer. Try again.';
    } finally {
      button.disabled = false;
      button.textContent = mode === 'in' ? 'Sign in' : 'Create account';
    }
  });

  async function signOut() {
    await client.auth.signOut();
    apply(null);
  }

  // Notes --------------------------------------------------------------

  function noteItem(note) {
    var item = document.createElement('li');

    var text = document.createElement('div');
    var body = document.createElement('p');
    body.textContent = note.body;
    var when = document.createElement('time');
    when.dateTime = note.created_at;
    when.textContent = new Date(note.created_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
    text.appendChild(body);
    text.appendChild(when);

    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'small ghost';
    remove.textContent = 'Delete';
    remove.addEventListener('click', function () {
      removeNote(note.id, remove);
    });

    item.appendChild(text);
    item.appendChild(remove);
    return item;
  }

  async function loadNotes() {
    var list = byId('noteList');
    var empty = byId('noteEmpty');
    list.textContent = '';
    empty.hidden = false;
    empty.textContent = 'Loading…';

    var result = await client.from('notes').select('id, body, created_at')
      .order('created_at', { ascending: false });

    if (result.error) {
      empty.textContent = 'Could not load the notes. ' + messageFor(result.error);
      return;
    }

    list.textContent = '';
    if (!result.data.length) {
      empty.textContent = 'No notes yet.';
      return;
    }
    empty.hidden = true;
    result.data.forEach(function (note) {
      list.appendChild(noteItem(note));
    });
  }

  async function removeNote(id, button) {
    button.disabled = true;
    var result = await client.from('notes').delete().eq('id', id);
    if (result.error) {
      button.disabled = false;
      var empty = byId('noteEmpty');
      empty.hidden = false;
      empty.textContent = 'Could not delete the note. ' + messageFor(result.error);
      return;
    }
    loadNotes();
  }

  byId('noteForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    var body = byId('noteBody').value.trim();
    var error = byId('noteError');
    var button = byId('noteButton');
    error.textContent = '';

    if (!body) {
      error.textContent = 'Write something first.';
      return;
    }

    button.disabled = true;
    var result = await client.from('notes').insert({ body: body }).select('id');
    button.disabled = false;

    if (result.error) {
      error.textContent = 'Could not save the note. ' + messageFor(result.error);
      return;
    }
    byId('noteBody').value = '';
    loadNotes();
  });

  // Start --------------------------------------------------------------

  client.auth.getSession().then(function (result) {
    apply(result.data.session);
  }).catch(function () {
    apply(null);
  });

  client.auth.onAuthStateChange(function (event, session) {
    // Do not call the Supabase client inside this callback: schedule the work.
    setTimeout(function () { apply(session); }, 0);
  });
})();
