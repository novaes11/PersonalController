const { getDesignTokensCss } = require('../styles/designSystem');
const { renderAuthViewMarkup } = require('../components/AuthView');
const {
  SUN_ICON_SVG,
  MOON_ICON_SVG,
  getThemeToggleMeta
} = require('../components/AppShell');

/**
 * Gera o documento HTML5 completo da Tela de Autenticação (/login, /signup)
 * Mobile-First com suporte a 1 Clique para Modo Demo (E05.T03) e alternância de tema (UI-02).
 *
 * @param {object} options
 * @param {'login'|'signup'} [options.mode='login']
 * @param {string} [options.email='']
 * @param {string|null} [options.errorMessage=null]
 * @param {string|null} [options.successMessage=null]
 * @param {'dark'|'light'} [options.theme='dark']
 * @returns {string} Documento HTML5 renderizado
 */
function renderLandingPage(options = {}) {
  const {
    mode = 'login',
    email = '',
    errorMessage = null,
    successMessage = null,
    theme = 'dark'
  } = options;

  const themeMeta = getThemeToggleMeta(theme);
  const normalizedTheme = themeMeta.normalizedTheme;
  const themeColor = normalizedTheme === 'light' ? '#F8FAFC' : '#0F172A';
  const tokensCss = getDesignTokensCss(); // allowlist-secret

  const authContentHtml = renderAuthViewMarkup({
    mode,
    email,
    errorMessage,
    successMessage
  });

  const pageTitle = mode === 'signup'
    ? 'PersonalController — Criar Conta'
    : 'PersonalController — Entrar na Conta';

  return `<!DOCTYPE html>
<html lang="pt-BR" data-theme="${normalizedTheme}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="${themeColor}" />
  <meta name="description" content="PersonalController — Autenticação Segura e Acesso ao Dashboard Financeiro" />
  <title>${pageTitle}</title>

  <!-- Google Fonts: Inter & JetBrains Mono -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />

  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: ['class', '[data-theme="dark"]'],
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace']
          }
        }
      }
    };
  </script>
  <script>
    (function () {
      try {
        var saved = localStorage.getItem('pc_theme');
        if (saved === 'light' || saved === 'dark') {
          document.documentElement.setAttribute('data-theme', saved);
          if (document.documentElement.classList) {
            document.documentElement.classList.toggle('dark', saved === 'dark');
          }
        }
      } catch (e) {}
    })();
  </script>

  <!-- Design Tokens Oficiais -->
  <style id="pc-design-tokens">
${tokensCss}
  </style>

  <style>
    body {
      margin: 0;
      padding: 0;
      min-height: 100vh;
      background-color: var(--bg-canvas, #020617);
      color: var(--text-primary, #F8FAFC);
      font-family: var(--font-sans, 'Inter', sans-serif);
      -webkit-font-smoothing: antialiased;
      -webkit-tap-highlight-color: transparent;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
    }

    [data-theme="light"] body {
      background-color: var(--bg-canvas, #F8FAFC);
      color: var(--text-primary, #020617);
    }

    [data-theme="light"] .bg-slate-950,
    [data-theme="light"] .bg-slate-950\\/60,
    [data-theme="light"] .bg-slate-900,
    [data-theme="light"] .bg-slate-900\\/95,
    [data-theme="light"] .bg-slate-900\\/90,
    [data-theme="light"] .bg-slate-800,
    [data-theme="light"] .bg-slate-800\\/80 {
      background-color: var(--bg-surface) !important;
    }

    [data-theme="light"] .border-slate-800,
    [data-theme="light"] .border-slate-700 {
      border-color: var(--border-subtle) !important;
    }

    [data-theme="light"] .text-white,
    [data-theme="light"] .text-slate-100,
    [data-theme="light"] .text-slate-50 {
      color: var(--text-primary) !important;
    }

    [data-theme="light"] .text-slate-400,
    [data-theme="light"] .text-slate-300,
    [data-theme="light"] .text-slate-200 {
      color: var(--text-secondary) !important;
    }
  </style>
</head>
<body class="min-h-screen flex items-center justify-center p-4 relative">
  <div class="fixed top-4 right-4 z-30">
    <button
      type="button"
      data-testid="landing-theme-toggle-btn"
      data-theme-toggle="global"
      aria-label="Alternar tema"
      aria-pressed="${themeMeta.ariaPressed}"
      title="${themeMeta.actionTitle}"
      class="touch-target inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors shadow-sm"
      style="min-height: 44px; min-width: 44px;"
    >
      <span data-theme-icon="true" class="inline-flex items-center justify-center">${themeMeta.iconSvg}</span>
      <span data-theme-label="true" class="hidden sm:inline">${themeMeta.shortLabel}</span>
    </button>
  </div>
  <main class="w-full max-w-md mx-auto">
    ${authContentHtml}
  </main>

  <script>
    (function () {
      const STORAGE_KEY = 'pc_auth_session';
      const THEME_STORAGE_KEY = 'pc_theme';
      const THEME_SUN_SVG = ${JSON.stringify(SUN_ICON_SVG)};
      const THEME_MOON_SVG = ${JSON.stringify(MOON_ICON_SVG)};

      let activeTheme = '${normalizedTheme}';
      function applyLandingTheme(nextTheme) {
        activeTheme = nextTheme === 'light' ? 'light' : 'dark';
        const isLight = activeTheme === 'light';
        document.documentElement.setAttribute('data-theme', activeTheme);
        if (document.documentElement.classList) {
          document.documentElement.classList.toggle('dark', !isLight);
        }
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) {
          meta.setAttribute('content', isLight ? '#F8FAFC' : '#0F172A');
        }
        try {
          localStorage.setItem(THEME_STORAGE_KEY, activeTheme);
        } catch (err) {}
        document.querySelectorAll('[data-theme-toggle="global"]').forEach(function (btn) {
          btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
          btn.setAttribute('title', isLight ? 'Ativar modo escuro' : 'Ativar modo claro');
          const iconEl = btn.querySelector('[data-theme-icon]');
          if (iconEl) iconEl.innerHTML = isLight ? THEME_MOON_SVG : THEME_SUN_SVG;
          const labelEl = btn.querySelector('[data-theme-label]');
          if (labelEl) labelEl.textContent = isLight ? 'Escuro' : 'Claro';
        });
      }

      try {
        const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme === 'light' || savedTheme === 'dark') {
          activeTheme = savedTheme;
        }
      } catch (err) {}
      applyLandingTheme(activeTheme);

      document.querySelectorAll('[data-theme-toggle="global"]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          applyLandingTheme(activeTheme === 'dark' ? 'light' : 'dark');
        });
      });

      const EYE_ICON_SVG = '<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
      const EYE_OFF_ICON_SVG = '<svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

      function saveSessionStorage(sessionObj) {
        const serialized = JSON.stringify(sessionObj);
        try {
          localStorage.setItem(STORAGE_KEY, serialized);
        } catch (err) {}
        try {
          sessionStorage.setItem(STORAGE_KEY, serialized);
        } catch (err) {}
      }

      function clearSessionStorage() {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch (err) {}
        try {
          sessionStorage.removeItem(STORAGE_KEY);
        } catch (err) {}
      }

      const searchQuery = window.location.search || '';
      const isLogoutRedirect = searchQuery.includes('logout=true');
      const isSessionExpiredRedirect = searchQuery.includes('session_expired=true');

      if (isLogoutRedirect || isSessionExpiredRedirect) {
        clearSessionStorage();
      }

      // Auto-redirecionamento se já houver sessão ativa e não expirada salva
      try {
        const existingSession = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
        if (existingSession && !isLogoutRedirect && !isSessionExpiredRedirect) {
          const parsed = JSON.parse(existingSession);
          const rawToken = parsed && (parsed.token || (parsed.session && parsed.session.access_token));
          const hasValidJwt = typeof rawToken === 'string' && rawToken.trim().length > 0 && !rawToken.startsWith('session-');
          const isDemoSession = Boolean(parsed && (parsed.isDemo === true || parsed.isDemoMode === true));
          const expiresAt = Number((parsed && (parsed.expires_at || (parsed.session && parsed.session.expires_at))) || 0);
          const nowSec = Math.floor(Date.now() / 1000);
          const isExpired = !isDemoSession && expiresAt > 0 && expiresAt <= nowSec;

          if (isExpired) {
            clearSessionStorage();
          } else if (hasValidJwt || isDemoSession) {
            window.location.href = '/dashboard';
            return;
          }
        }
      } catch (err) {
        console.warn('Erro ao verificar sessão local:', err);
      }

      let currentMode = '${mode}';
      const form = document.querySelector('[data-testid="auth-form"]');
      const authView = document.querySelector('[data-testid="auth-view"]');
      const headingTitleEl = document.getElementById('auth-heading-title');
      const headingSubtitleEl = document.getElementById('auth-heading-subtitle');
      const demoCredentialsCard = document.getElementById('demo-credentials-card');
      const fillDemoBtn = document.querySelector('[data-testid="fill-demo-credentials-btn"]');
      const submitBtn = document.querySelector('[data-testid="auth-submit-btn"]');
      const emailInput = document.querySelector('[data-testid="auth-email-input"]');
      const passwordInput = document.querySelector('[data-testid="auth-password-input"]'); // allowlist-secret
      const confirmContainer = document.getElementById('confirm-password-container');
      const confirmPasswordInput = document.querySelector('[data-testid="auth-confirm-password-input"]'); // allowlist-secret
      const passwordRequirements = document.getElementById('password-requirements');
      const passwordReqCounter = document.getElementById('password-req-counter');
      const authFooterToggleBtn = document.getElementById('auth-footer-toggle-btn');
      const authFooterText = document.getElementById('auth-footer-text');

      function showAlert(type, message) {
        clearAlerts();
        const alertDiv = document.createElement('div');
        alertDiv.role = type === 'error' ? 'alert' : 'status';
        alertDiv.dataset.testid = type === 'error' ? 'auth-error-alert' : 'auth-success-alert';
        alertDiv.className = type === 'error'
          ? 'mb-4 p-3 rounded-lg border border-rose-500/40 bg-rose-950/60 text-rose-200 text-xs md:text-sm'
          : 'mb-4 p-3 rounded-lg border border-emerald-500/40 bg-emerald-950/60 text-emerald-200 text-xs md:text-sm';
        alertDiv.textContent = message;
        form.parentNode.insertBefore(alertDiv, form);
      }

      function clearAlerts() {
        document.querySelectorAll('[data-testid="auth-error-alert"], [data-testid="auth-success-alert"]')
          .forEach(el => el.remove());
      }

      if (isSessionExpiredRedirect && form) {
        showAlert('error', 'Sua sessão expirou. Faça login novamente para continuar.');
      }

      function translateErrorMessage(rawMessage, isSignup) {
        if (!rawMessage) {
          return isSignup ? 'Erro ao criar conta.' : 'Credenciais inválidas.';
        }
        const lower = String(rawMessage).toLowerCase();
        if (lower.includes('already registered') || lower.includes('already exists') || lower.includes('já cadastrado')) {
          return 'Este endereço de e-mail já está cadastrado. Tente entrar na conta.';
        }
        if (lower.includes('invalid login credentials') || lower.includes('credenciais inválidas')) {
          return 'Credenciais inválidas: e-mail ou senha incorretos.';
        }
        if (lower.includes('email not confirmed') || lower.includes('não confirmado')) {
          return 'Confirme seu e-mail antes de fazer login (verifique sua caixa de entrada).';
        }
        if (lower.includes('rate limit') || lower.includes('muitas tentativas')) {
          return 'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.';
        }
        if (lower.includes('fetch failed') || lower.includes('failed to fetch')) {
          return 'Falha de comunicação com o servidor de autenticação. Tente novamente em instantes.';
        }
        return rawMessage;
      }

      function checkPassword(pwd, confirm) {
        return {
          length: pwd.length >= 8,
          uppercase: /[A-Z]/.test(pwd),
          lowercase: /[a-z]/.test(pwd),
          number: /[0-9]/.test(pwd),
          special: /[^A-Za-z0-9]/.test(pwd),
          match: Boolean(pwd.length > 0 && confirm.length > 0 && pwd === confirm)
        };
      }

      function updatePasswordRequirements() {
        const pwd = passwordInput ? passwordInput.value : '';
        const confirm = confirmPasswordInput ? confirmPasswordInput.value : '';
        const rules = checkPassword(pwd, confirm);

        let metCount = 0;
        for (const [key, isMet] of Object.entries(rules)) {
          if (isMet) metCount++;
          const itemEl = document.querySelector('[data-requirement="' + key + '"]');
          if (itemEl) {
            if (isMet) {
              itemEl.className = 'flex items-center gap-2 text-emerald-300 font-medium transition-colors';
              const indicator = itemEl.querySelector('.req-indicator');
              if (indicator) {
                indicator.className = 'req-indicator w-3.5 h-3.5 flex items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 text-xs shrink-0 font-bold';
                indicator.textContent = '✓';
              }
            } else {
              itemEl.className = 'flex items-center gap-2 text-slate-400 transition-colors';
              const indicator = itemEl.querySelector('.req-indicator');
              if (indicator) {
                indicator.className = 'req-indicator w-3.5 h-3.5 flex items-center justify-center rounded-full bg-slate-800 text-[10px] text-slate-500 shrink-0';
                indicator.textContent = '•';
              }
            }
          }
        }

        if (passwordReqCounter) {
          passwordReqCounter.textContent = metCount + '/6';
          if (metCount === 6) {
            passwordReqCounter.className = 'text-[10px] text-emerald-400 font-semibold';
          } else {
            passwordReqCounter.className = 'text-[10px] text-slate-400';
          }
        }
      }

      function setMode(newMode) {
        currentMode = newMode;
        if (authView) authView.dataset.authMode = newMode;
        const isSignup = newMode === 'signup';
        clearAlerts();

        if (headingTitleEl) {
          headingTitleEl.textContent = isSignup ? 'Crie sua conta' : 'Acesse sua conta';
        }

        if (headingSubtitleEl) {
          headingSubtitleEl.textContent = isSignup
            ? 'Comece a controlar suas finanças hoje'
            : 'Informe suas credenciais para continuar';
        }

        if (demoCredentialsCard) {
          if (isSignup) {
            demoCredentialsCard.classList.remove('block');
            demoCredentialsCard.classList.add('hidden');
          } else {
            demoCredentialsCard.classList.remove('hidden');
            demoCredentialsCard.classList.add('block');
          }
        }

        if (submitBtn) {
          submitBtn.textContent = isSignup ? 'Criar Conta Segura' : 'Entrar na Conta';
        }

        if (passwordInput) {
          passwordInput.autocomplete = isSignup ? 'new-password' : 'current-password';
        }

        if (confirmContainer) {
          if (isSignup) {
            confirmContainer.classList.remove('hidden');
            confirmContainer.classList.add('block');
          } else {
            confirmContainer.classList.remove('block');
            confirmContainer.classList.add('hidden');
          }
        }

        if (passwordRequirements) {
          if (isSignup) {
            passwordRequirements.classList.remove('hidden');
            passwordRequirements.classList.add('block');
            updatePasswordRequirements();
          } else {
            passwordRequirements.classList.remove('block');
            passwordRequirements.classList.add('hidden');
          }
        }

        if (authFooterText) {
          authFooterText.textContent = isSignup ? 'Já possui uma conta?' : 'Não possui uma conta?';
        }

        if (authFooterToggleBtn) {
          authFooterToggleBtn.textContent = isSignup ? 'Fazer login' : 'Criar conta';
        }

        document.title = isSignup
          ? 'PersonalController — Criar Conta'
          : 'PersonalController — Entrar na Conta';

        const newUrl = isSignup ? '/signup' : '/login';
        if (window.location.pathname !== newUrl && !window.location.pathname.startsWith('/api')) {
          history.pushState(null, '', newUrl);
        }
      }

      if (authFooterToggleBtn) {
        authFooterToggleBtn.addEventListener('click', () => {
          setMode(currentMode === 'signup' ? 'login' : 'signup');
        });
      }

      // Verificação em tempo real por digitação (evento input)
      if (passwordInput) {
        passwordInput.addEventListener('input', updatePasswordRequirements);
        passwordInput.addEventListener('keyup', updatePasswordRequirements);
      }
      if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', updatePasswordRequirements);
        confirmPasswordInput.addEventListener('keyup', updatePasswordRequirements);
      }

      // Alternância de visibilidade de senha (ícone de olho)
      document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const targetId = btn.getAttribute('data-toggle-password');
          const targetInput = document.getElementById(targetId);
          if (!targetInput) return;
          const isPass = targetInput.type === 'password';
          targetInput.type = isPass ? 'text' : 'password';
          btn.innerHTML = isPass ? EYE_OFF_ICON_SVG : EYE_ICON_SVG;
          btn.setAttribute('aria-label', isPass ? 'Ocultar senha' : 'Exibir senha');
        });
      });

      // Preenchimento rápido das credenciais oficiais de demonstração (AUTH-03)
      if (fillDemoBtn) {
        fillDemoBtn.addEventListener('click', () => {
          if (currentMode !== 'login') {
            setMode('login');
          }
          if (emailInput) emailInput.value = 'demo@personalcontroller.app';
          if (passwordInput) {
            passwordInput.value = 'Demo@123456'; // allowlist-secret
            passwordInput.dispatchEvent(new Event('input', { bubbles: true }));
          }
          showAlert('success', 'Credenciais de demonstração preenchidas. Clique em "Entrar na Conta" para acessar.');
          if (submitBtn) submitBtn.focus();
        });
      }

      // Envio do Formulário de Login / Signup
      if (form) {
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          clearAlerts();

          const email = emailInput ? emailInput.value.trim().toLowerCase() : '';
          const password = passwordInput ? passwordInput.value : ''; // allowlist-secret
          const confirmPassword = confirmPasswordInput ? confirmPasswordInput.value : ''; // allowlist-secret

          if (!email || !email.includes('@')) {
            showAlert('error', 'Por favor, informe um endereço de e-mail válido.');
            if (emailInput) emailInput.focus();
            return;
          }

          if (!password || password.length < 8) {
            showAlert('error', 'A senha deve conter no mínimo 8 caracteres.');
            if (passwordInput) passwordInput.focus();
            return;
          }

          if (currentMode === 'signup') {
            if (!confirmPassword) {
              showAlert('error', 'Por favor, confirme sua senha.');
              if (confirmPasswordInput) confirmPasswordInput.focus();
              return;
            }

            if (password !== confirmPassword) {
              showAlert('error', 'As senhas não coincidem.');
              if (confirmPasswordInput) confirmPasswordInput.focus();
              return;
            }

            const reqs = checkPassword(password, confirmPassword);
            if (!reqs.length || !reqs.uppercase || !reqs.lowercase || !reqs.number || !reqs.special) {
              showAlert('error', 'A senha informada não atende a todos os requisitos de segurança.');
              if (passwordInput) passwordInput.focus();
              return;
            }
          }

          if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = currentMode === 'signup' ? 'Criando conta...' : 'Autenticando...';
          }

          try {
            const endpoint = currentMode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
            const fallbackEndpoint = currentMode === 'signup' ? '/auth/signup' : '/auth/login';
            // Nota de Segurança (SEC-04): payload estrito apenas com email e password
            const requestInit = {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email, password })
            };

            let response = await fetch(endpoint, requestInit);
            if (response.status === 404) {
              response = await fetch(fallbackEndpoint, requestInit);
            }

            let data = {};
            try {
              data = await response.json();
            } catch (parseErr) {
              data = { message: 'Resposta inesperada do servidor (HTTP ' + response.status + ').' };
            }

            if (!response.ok) {
              const firstFieldError = Array.isArray(data.errors) && data.errors[0]?.message;
              const rawMsg = firstFieldError || data.message;
              const msg = translateErrorMessage(rawMsg, currentMode === 'signup');
              showAlert('error', msg);
              return;
            }

            // Extração do token JWT real retornado pelo backend / Supabase Auth
            const resolvedToken = data.token || (data.session && data.session.access_token) || null; // allowlist-secret
            if (!resolvedToken || data.requiresEmailConfirmation || data.requires_email_confirmation) {
              clearSessionStorage();
              if (passwordInput) passwordInput.value = '';
              if (confirmPasswordInput) confirmPasswordInput.value = '';
              setMode('login');
              showAlert(
                'success',
                data.message || 'Cadastro realizado! Verifique seu e-mail para confirmar a conta antes de entrar.'
              );
              return;
            }

            const isDemoAccount = Boolean(
              currentMode === 'login' &&
                (data.isDemo === true ||
                  (data.user && data.user.isDemo === true) ||
                  email === 'demo@personalcontroller.app')
            );

            // Sessão autenticada com sucesso (JWT válido; ativa modo demo apenas se autenticado com a conta demo oficial)
            const sessionData = {
              token: resolvedToken, // allowlist-secret
              expires_at: (data.session && data.session.expires_at) || null,
              user: Object.assign({}, data.user || { email }, { isDemo: isDemoAccount }),
              session: data.session || { access_token: resolvedToken, token_type: 'bearer' }, // allowlist-secret
              isDemo: isDemoAccount,
              isDemoMode: isDemoAccount
            };
            saveSessionStorage(sessionData);
            showAlert(
              'success',
              currentMode === 'signup'
                ? 'Conta criada com sucesso! Redirecionando para o painel...'
                : isDemoAccount
                  ? 'Acesso de demonstração autenticado! Redirecionando para o painel...'
                  : 'Autenticação realizada com sucesso! Redirecionando...'
            );
            setTimeout(() => {
              window.location.href = '/dashboard';
            }, 400);
          } catch (err) {
            showAlert('error', 'Falha de conexão com o servidor. Tente novamente.');
          } finally {
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = currentMode === 'signup' ? 'Criar Conta Segura' : 'Entrar na Conta';
            }
          }
        });
      }
    })();
  </script>
</body>
</html>`;
}

module.exports = {
  renderLandingPage,
  renderAuthPage: renderLandingPage
};
