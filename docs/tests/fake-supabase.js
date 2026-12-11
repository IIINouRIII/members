// A test double for the Supabase client. It is used only by tests.html: it
// keeps accounts and notes in memory, so the page logic can be checked without
// a network. It is not the real service and it proves nothing about Supabase.
(function () {
  'use strict';

  var state = { session: null, notes: [], nextId: 1 };
  var listener = null;

  function emit(event, session) {
    if (listener) listener(event, session);
  }

  window.supabase = {
    createClient: function (url, key) {
      var record = window.__calls = window.__calls || [];
      record.push(['createClient', url, key]);

      function from(table) {
        record.push(['from', table]);
        var op = 'select';
        var filter = null;
        var row = null;

        function result() {
          if (op === 'insert') {
            var note = {
              id: state.nextId++,
              body: row.body,
              created_at: new Date().toISOString()
            };
            state.notes.push(note);
            return { data: [{ id: note.id }], error: null };
          }
          if (op === 'delete') {
            state.notes = state.notes.filter(function (n) { return String(n.id) !== String(filter); });
            return { data: null, error: null };
          }
          return { data: state.notes.slice(), error: null };
        }

        var api = {
          select: function () { record.push(['select']); return api; },
          order: function () { record.push(['order']); return api; },
          insert: function (value) { op = 'insert'; row = value; record.push(['insert', value.body]); return api; },
          delete: function () { op = 'delete'; record.push(['delete']); return api; },
          eq: function (column, value) { filter = value; record.push(['eq', column, value]); return api; },
          then: function (resolve) {
            resolve(result());
          }
        };
        return api;
      }

      return {
        from: from,
        auth: {
          getSession: function () {
            record.push(['getSession']);
            return Promise.resolve({ data: { session: state.session }, error: null });
          },
          onAuthStateChange: function (callback) {
            listener = callback;
            record.push(['onAuthStateChange']);
            return { data: { subscription: { unsubscribe: function () {} } } };
          },
          signInWithPassword: function (creds) {
            record.push(['signInWithPassword', creds.email]);
            if (creds.password !== 'right password') {
              return Promise.resolve({
                data: { user: null, session: null },
                error: { message: 'Invalid login credentials' }
              });
            }
            state.session = { user: { id: 'u1', email: creds.email } };
            emit('SIGNED_IN', state.session);
            return Promise.resolve({ data: { user: state.session.user, session: state.session }, error: null });
          },
          signUp: function (creds) {
            record.push(['signUp', creds.email]);
            return Promise.resolve({
              data: { user: { id: 'u2', email: creds.email }, session: null },
              error: null
            });
          },
          signOut: function () {
            record.push(['signOut']);
            state.session = null;
            emit('SIGNED_OUT', null);
            return Promise.resolve({ error: null });
          }
        }
      };
    }
  };
})();
