import {firebaseConfig} from './firebase-config.js';

const sdkBase = 'https://www.gstatic.com/firebasejs/12.6.0/';
const configured = ['apiKey', 'authDomain', 'projectId', 'appId'].every(key => Boolean(firebaseConfig?.[key]));
const errors = {
  'auth/email-already-in-use':'That email already has an account. Try signing in.',
  'auth/invalid-credential':'Check your email and password, or use Forgot password.',
  'auth/weak-password':'Use a longer, stronger password.',
  'auth/password-does-not-meet-requirements':'Your password does not meet the account password requirements.',
  'auth/invalid-email':'Enter a valid email address.',
  'auth/popup-blocked':'Allow pop-ups for Platepace and try Google sign-in again.',
  'auth/popup-closed-by-user':'Google sign-in was closed. Try again when you’re ready.',
  'auth/cancelled-popup-request':'A Google sign-in window is already open.',
  'auth/account-exists-with-different-credential':'Use the original method you used to sign up for this email.',
  'auth/configuration-not-found':'Account sign-in is temporarily unavailable.',
  'auth/operation-not-allowed':'This sign-in method is temporarily unavailable.',
  'auth/unauthorized-domain':'This website has not been authorized for account sign-in.',
  'auth/too-many-requests':'Too many attempts. Please try again later.',
  'auth/network-request-failed':'Check your internet connection and try again.'
};

export function mountAccounts({switchJournal, canCopyGuest, copyGuest}) {
  const button = document.querySelector('#account-button');
  const dialog = document.querySelector('#account-dialog');
  if (!configured || window.PlatepaceAndroid) return;
  let backend;
  let user;
  let mode = 'login';
  let email = '';
  let busy = false;
  let status = '';

  async function load() {
    if (!backend) {
      backend = Promise.all([import(sdkBase + 'firebase-app.js'), import(sdkBase + 'firebase-auth.js')]).then(([app, sdk]) => {
        const auth = sdk.initializeAuth(app.initializeApp(firebaseConfig), {
          persistence:sdk.browserSessionPersistence,
          popupRedirectResolver:sdk.browserPopupRedirectResolver
        });
        sdk.onIdTokenChanged(auth, setUser);
        return {auth,sdk};
      }).catch(error => {
        backend = undefined;
        throw error;
      });
    }
    return backend;
  }

  function setUser(current) {
    user = current;
    switchJournal(current?.emailVerified ? current.uid : null);
    button.textContent = current?.emailVerified ? 'Account' : current ? 'Verify email' : 'Sign in';
    if (dialog.open && !busy) draw();
  }

  function draw() {
    const title = user?.emailVerified ? 'Your account' : user ? 'Verify your email' :
      mode === 'signup' ? 'Create an account' : mode === 'reset' ? 'Reset your password' : 'Sign in';
    dialog.innerHTML = '<div class="dialog-head"><h2 id="account-title">' + title +
      '</h2><button class="icon-button" type="button" aria-label="Close account dialog" id="account-close">×</button></div>' +
      '<p id="account-detail" class="helper"></p><p id="account-status" class="helper" role="status"></p><div id="account-actions"></div>';
    dialog.querySelector('#account-close').onclick = () => dialog.close();
    dialog.querySelector('#account-status').textContent = status;
    const actions = dialog.querySelector('#account-actions');
    const detail = dialog.querySelector('#account-detail');

    function action(id, label, run, style = 'secondary') {
      const control = document.createElement('button');
      control.type = 'button';
      control.id = id;
      control.className = 'button ' + style;
      control.textContent = label;
      control.disabled = busy;
      control.onclick = run;
      actions.append(control);
    }
    if (user) {
      detail.textContent = user.emailVerified
        ? 'Signed in as ' + user.email + '. Your journal stays in this browser.'
        : 'Follow the verification link sent to ' + user.email + ', then return here.';
      if (user.emailVerified && canCopyGuest()) {
        action('copy-guest-journal','Copy guest journal', () => {
          status = copyGuest() ? 'Guest journal copied to this account on this device.' : 'Could not copy the guest journal.';
          draw();
        });
      }
      if (!user.emailVerified) {
        action('verified-email','I verified my email', () => act(async ({auth,sdk}) => {
          await sdk.reload(auth.currentUser);
          setUser(auth.currentUser);
          return auth.currentUser?.emailVerified ? 'Email verified.' : 'Verification is still pending. Open the link from your inbox and try again.';
        }), 'primary');
        action('resend-verification','Resend verification email', () => act(async ({auth,sdk}) => {
          await sdk.sendEmailVerification(auth.currentUser, verificationSettings());
          return 'Verification email sent. Check your inbox and spam folder.';
        }));
      }
      action('sign-out','Sign out', () => act(async ({auth,sdk}) => {
        await sdk.signOut(auth);
        mode = 'login';
        email = '';
        return 'Signed out.';
      }));
      return;
    }

    detail.textContent = mode === 'signup' ? 'Set up an account and verify your email to open your account journal.' :
      mode === 'reset' ? 'Enter the email address you use for Platepace.' :
      'Access your account journal on this browser. You can also continue as a guest.';
    actions.innerHTML = '<form id="account-form"><label>Email<input name="email" type="email" autocomplete="email" required maxlength="254"></label>' +
      (mode === 'reset' ? '' : '<label>Password<input name="password" type="password" required maxlength="4096" ' +
        (mode === 'signup' ? 'autocomplete="new-password" minlength="8"' : 'autocomplete="current-password"') + '></label>') +
      '<button type="submit" class="button primary">' + (mode === 'reset' ? 'Send reset link' : title) + '</button></form>';
    const form = actions.querySelector('form');
    form.elements.email.value = email;
    for (const field of form.elements) field.disabled = busy;
    form.onsubmit = event => {
      event.preventDefault();
      const data = new FormData(form);
      email = data.get('email').trim();
      const password = data.get('password');
      void act(async ({auth,sdk}) => {
        if (mode === 'reset') {
          try { await sdk.sendPasswordResetEmail(auth,email); }
          catch (error) { if (error.code !== 'auth/user-not-found') throw error; }
          return 'If an account exists for this address, a password reset link will arrive by email.';
        }
        if (mode === 'signup') {
          const result = await sdk.createUserWithEmailAndPassword(auth,email,password);
          setUser(result.user);
          try {
            await sdk.sendEmailVerification(result.user,verificationSettings());
            return 'Verification email sent. Check your inbox and spam folder.';
          } catch {
            return 'Account created. Use Resend verification email to try again.';
          }
        }
        const result = await sdk.signInWithEmailAndPassword(auth,email,password);
        setUser(result.user);
        return result.user.emailVerified ? 'Signed in.' : 'Verify your email to finish signing in.';
      });
    };

    function changeMode(next) {
      email = form.elements.email.value.trim();
      mode = next;
      status = '';
      draw();
      dialog.querySelector('[name=email]').focus();
    }
    if (mode !== 'reset') {
      action('google-sign-in','Continue with Google', () => act(({auth,sdk}) =>
        sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider()).then(result => {
          setUser(result.user);
          return result.user.emailVerified ? 'Signed in with Google.' : 'Verify your email to finish signing in.';
        })));
    }
    if (mode === 'login') {
      action('create-account','Create an account', () => changeMode('signup'));
      action('forgot-password','Forgot password', () => changeMode('reset'));
    } else {
      action('back-to-login','Back to sign in', () => changeMode('login'));
    }
  }

  async function act(run) {
    if (busy) return;
    busy = true;
    status = 'Working…';
    draw();
    try { status = await run(await load()); }
    catch (error) { status = errors[error.code] || 'Could not complete that request. Please try again.'; }
    finally { busy = false; if (dialog.open) draw(); }
  }

  function verificationSettings() {
    return {url:new URL('./',location.href).href};
  }

  button.hidden = false;
  button.onclick = () => {
    status = '';
    mode = 'login';
    draw();
    dialog.showModal();
    // Warm the provider on open so the Google popup can start directly from a click.
    load().catch(() => {});
  };
  load().then(({auth,sdk}) => {
    const refresh = () => {
      if (!auth.currentUser || auth.currentUser.emailVerified || busy) return;
      sdk.reload(auth.currentUser).then(() => setUser(auth.currentUser)).catch(() => {});
    };
    window.addEventListener('focus',refresh);
    refresh();
  }).catch(() => {});
}
