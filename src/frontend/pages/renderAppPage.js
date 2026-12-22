const { getDesignTokensCss } = require('../styles/designSystem');
const {
  renderAppShellMarkup,
  SUN_ICON_SVG,
  MOON_ICON_SVG
} = require('../components/AppShell');
const { renderDashboardViewMarkup } = require('../components/DashboardView');
const { renderCashflowViewMarkup } = require('../components/CashflowView');
const { renderPortfolioViewMarkup } = require('../components/PortfolioView');
const { renderSettingsViewMarkup } = require('../components/SettingsView');
const { renderInboxViewMarkup } = require('../components/InboxView');
const { createDemoDataset } = require('../services/authApi');

/**
 * Gera o documento HTML5 completo da Single-Page Application (SPA) Mobile-First,
 * com suporte completo a abas dinâmicas, header, sidebar e interatividade (E06.T02 & E05.T06).
 */
function renderAppPage(options = {}) {
  const {
    activeTab = 'overview',
    theme = 'dark'
  } = options;
  const normalizedTheme = theme === 'light' ? 'light' : 'dark';
  const themeColor = normalizedTheme === 'light' ? '#F8FAFC' : '#0F172A';

  const demoData = createDemoDataset();
  const tokensCss = getDesignTokensCss(); // allowlist-secret

  const dashboardContentHtml = renderDashboardViewMarkup({
    transactions: demoData.transactions,
    portfolio: demoData.portfolio,
    categories: demoData.categories,
    monthlyBudget: 5000,
    upcomingExpenses15d: 0,
    isFormOpen: false
  });

  const cashflowContentHtml = renderCashflowViewMarkup({
    transactions: demoData.transactions,
    categories: demoData.categories
  });

  const portfolioContentHtml = renderPortfolioViewMarkup({
    portfolio: demoData.portfolio
  });

  const settingsContentHtml = renderSettingsViewMarkup({
    user: demoData.user,
    theme: normalizedTheme,
    categories: demoData.categories
  });

  const inboxContentHtml = renderInboxViewMarkup({
    categories: demoData.categories
  });

  // Envelopamento em containers de abas (tab panes) dinâmicos
  const tabsContentHtml = [
    '<div id="tab-pane-overview" data-testid="tab-pane-overview" class="tab-pane ' + (activeTab === 'overview' ? 'block' : 'hidden') + '">',
    dashboardContentHtml,
    '</div>',
    '<div id="tab-pane-cashflow" data-testid="tab-pane-cashflow" class="tab-pane ' + (activeTab === 'cashflow' ? 'block' : 'hidden') + '">',
    cashflowContentHtml,
    '</div>',
    '<div id="tab-pane-portfolio" data-testid="tab-pane-portfolio" class="tab-pane ' + (activeTab === 'portfolio' ? 'block' : 'hidden') + '">',
    portfolioContentHtml,
    '</div>',
    '<div id="tab-pane-settings" data-testid="tab-pane-settings" class="tab-pane ' + (activeTab === 'settings' ? 'block' : 'hidden') + '">',
    settingsContentHtml,
    '</div>',
    '<div id="tab-pane-inbox" data-testid="tab-pane-inbox" class="tab-pane ' + (activeTab === 'inbox' ? 'block' : 'hidden') + '">',
    inboxContentHtml,
    '</div>'
  ].join('\n');

  const appShellHtml = renderAppShellMarkup({
    activeTab,
    theme: normalizedTheme,
    user: demoData.user,
    isRefreshing: false,
    contentHtml: tabsContentHtml
  });

  return `<!DOCTYPE html>
<html lang="pt-BR" data-theme="${normalizedTheme}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="${themeColor}" />
  <meta name="description" content="PersonalController — Gestão Financeira Inteligente Mobile-First e Carteira Consolidada" />
  <title>PersonalController — Dashboard Financeiro</title>

  <!-- Google Fonts: Inter & JetBrains Mono -->
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />

  <!-- Tailwind CSS CDN para renderização imediata sem build step -->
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

  <!-- Design Tokens Oficiais (E05.T01) -->
  <style id="pc-design-tokens">
${tokensCss}
  </style>

  <style>
    /* Estilos complementares de acessibilidade e transições suaves */
    body {
      margin: 0;
      padding: 0;
      background-color: var(--bg-canvas, #020617);
      color: var(--text-primary, #F8FAFC);
      font-family: var(--font-sans, 'Inter', sans-serif);
      -webkit-font-smoothing: antialiased;
      -webkit-tap-highlight-color: transparent;
    }

    [data-theme="light"] body {
      background-color: var(--bg-canvas, #F8FAFC);
      color: var(--text-primary, #020617);
    }

    /* Paridade global de tema (light) para utilitários Tailwind usados nos componentes SSR */
    [data-theme="light"] .bg-slate-950,
    [data-theme="light"] .bg-slate-950\\/95,
    [data-theme="light"] .bg-slate-950\\/90,
    [data-theme="light"] .bg-slate-950\\/60,
    [data-theme="light"] .bg-slate-950\\/50,
    [data-theme="light"] .bg-slate-950\\/40,
    [data-theme="light"] .bg-slate-900,
    [data-theme="light"] .bg-slate-900\\/95,
    [data-theme="light"] .bg-slate-900\\/90,
    [data-theme="light"] .bg-slate-900\\/50,
    [data-theme="light"] .bg-slate-900\\/40,
    [data-theme="light"] .bg-slate-800,
    [data-theme="light"] .bg-slate-800\\/80,
    [data-theme="light"] .bg-slate-800\\/60,
    [data-theme="light"] .bg-slate-800\\/40,
    [data-theme="light"] .bg-slate-800\\/30 {
      background-color: var(--bg-surface) !important;
    }

    [data-theme="light"] .border-slate-900,
    [data-theme="light"] .border-slate-800,
    [data-theme="light"] .border-slate-800\\/80,
    [data-theme="light"] .border-slate-800\\/70,
    [data-theme="light"] .border-slate-800\\/60,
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

    [data-theme="light"] .hover\\:bg-slate-900\\/60:hover,
    [data-theme="light"] .hover\\:bg-slate-900\\/50:hover,
    [data-theme="light"] .hover\\:bg-slate-800:hover,
    [data-theme="light"] .hover\\:bg-slate-700:hover {
      background-color: var(--bg-elevated) !important;
    }

    [data-theme="light"] .hover\\:text-white:hover,
    [data-theme="light"] .hover\\:text-slate-100:hover {
      color: var(--text-primary) !important;
    }

    .tabular-nums {
      font-variant-numeric: tabular-nums;
    }

    /* Container de Toasts de Notificação */
    #pc-toast-container {
      position: fixed;
      top: 1rem;
      right: 1rem;
      z-index: 60;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      pointer-events: none;
    }

    .pc-toast {
      pointer-events: auto;
      animation: toastFadeIn 0.25s ease-out;
    }

    @keyframes toastFadeIn {
      from { opacity: 0; transform: translateY(-10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  </style>
</head>
<body>
  <div id="app-root">
    ${appShellHtml}
  </div>

  <div id="pc-toast-container" aria-live="polite" aria-atomic="true"></div>

  <!-- Runtime Interativo SPA do Cliente (E06.T02, E06.T03, E05.T06 & UI-02) -->
  <script>
    (function () {
      // Estado reativo em memória (E06.T02, E06.T03 & E05.T06)
      var state = {
        theme: '${normalizedTheme}',
        activeTab: '${activeTab}',
        isDemo: true,
        token: null,
        user: ${JSON.stringify(demoData.user)},
        isFormOpen: false,
        isRefreshing: false,
        cashflowFilter: 'ALL',
        cashflowSearch: '',
        portfolioFilter: 'ALL',
        transactions: ${JSON.stringify(demoData.transactions)},
        categories: ${JSON.stringify(demoData.categories)},
        portfolio: ${JSON.stringify(demoData.portfolio)},
        pdfImport: {
          fileName: 'fatura_exemplo_demo.pdf',
          documentType: 'AUTO',
          isParsing: false,
          isSubmitting: false,
          transactions: [
            {
              fingerprint: 'tx-preview-1',
              date: '2026-11-07',
              description: 'SUPERMERCADO CENTRAL',
              amount: 248.90,
              type: 'EXPENSE',
              category_id: '11111111-1111-4111-8111-111111111103',
              suggested_category_name: 'Alimentação',
              confidence_score: 0.92,
              needs_review: false,
              selected: true
            },
            {
              fingerprint: 'tx-preview-2',
              date: '2026-11-08',
              description: 'UBER *TRIP 3321',
              amount: 32.50,
              type: 'EXPENSE',
              category_id: '11111111-1111-4111-8111-111111111104',
              suggested_category_name: 'Transporte',
              confidence_score: 0.78,
              needs_review: true,
              selected: true
            },
            {
              fingerprint: 'tx-preview-3',
              date: '2026-11-10',
              description: 'CREDITO SALARIO EMPRESA',
              amount: 8500.00,
              type: 'INCOME',
              category_id: '11111111-1111-4111-8111-111111111101',
              suggested_category_name: 'Salário',
              confidence_score: 0.94,
              needs_review: false,
              selected: true
            }
          ]
        },
        monthlyBudget: 5000,
        upcomingExpenses15d: 0
      };

      var ASSET_TYPE_LABELS = {
        STOCK: 'Ações B3',
        CRYPTO: 'Criptoativos',
        FIXED_INCOME: 'Renda Fixa',
        FII: 'FIIs',
        CURRENCY: 'Câmbio',
        ETF: 'ETFs',
        OTHER: 'Outros'
      };

      var THEME_SUN_SVG = ${JSON.stringify(SUN_ICON_SVG)};
      var THEME_MOON_SVG = ${JSON.stringify(MOON_ICON_SVG)};
      var GLOBAL_THEME_TOGGLE_SELECTOR = '[data-theme-toggle="global"], [data-testid="theme-toggle-btn"], [data-testid="sidebar-theme-toggle-btn"], [data-testid="desktop-header-theme-toggle-btn"]';

      // Exibição de Toasts Flutuantes Acessíveis
      function showToast(message, type) {
        var container = document.getElementById('pc-toast-container');
        if (!container) return;

        var toast = document.createElement('div');
        toast.setAttribute('role', 'status');
        toast.className = 'pc-toast flex items-center gap-2 px-4 py-3 rounded-xl border shadow-lg text-xs font-medium ' +
          (type === 'error'
            ? 'bg-rose-950 text-rose-200 border-rose-800'
            : 'bg-slate-900 text-slate-100 border-slate-700');

        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(function () {
          toast.style.transition = 'opacity 0.3s ease-out, transform 0.3s ease-out';
          toast.style.opacity = '0';
          toast.style.transform = 'translateY(-10px)';
          setTimeout(function () { toast.remove(); }, 300);
        }, 2500);
      }

      // Alternância Global de Tema (Dark / Light) com Persistência e Sincronização de Ícones (UI-02)
      function applyTheme(nextTheme) {
        state.theme = nextTheme === 'light' ? 'light' : 'dark';
        var isLight = state.theme === 'light';
        document.documentElement.setAttribute('data-theme', state.theme);
        if (document.documentElement.classList) {
          document.documentElement.classList.toggle('dark', !isLight);
        }
        var appShell = document.querySelector('[data-testid="app-shell"]');
        if (appShell) appShell.setAttribute('data-theme', state.theme);
        var themeMeta = document.querySelector('meta[name="theme-color"]');
        if (themeMeta) {
          themeMeta.setAttribute('content', state.theme === 'light' ? '#F8FAFC' : '#0F172A');
        }

        try {
          localStorage.setItem('pc_theme', state.theme);
        } catch (e) {}

        document.querySelectorAll(GLOBAL_THEME_TOGGLE_SELECTOR)
          .forEach(function (btn) {
            btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
            btn.setAttribute('title', isLight ? 'Ativar modo escuro' : 'Ativar modo claro');
            var iconHolder = btn.querySelector('[data-theme-icon]');
            if (iconHolder) {
              iconHolder.innerHTML = isLight ? THEME_MOON_SVG : THEME_SUN_SVG;
            }
            var labelHolder = btn.querySelector('[data-theme-label]');
            if (labelHolder) {
              labelHolder.textContent = isLight ? 'Escuro' : 'Claro';
            }
          });

        document.querySelectorAll('[data-theme-select]').forEach(function (btn) {
          var isSelected = btn.getAttribute('data-theme-select') === state.theme;
          btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
          if (isSelected) {
            btn.classList.add('border-indigo-500', 'bg-slate-800/80');
            btn.classList.remove('border-slate-800', 'bg-slate-950/50');
          } else {
            btn.classList.remove('border-indigo-500', 'bg-slate-800/80');
            btn.classList.add('border-slate-800', 'bg-slate-950/50');
          }
        });
      }

      function toggleTheme() {
        applyTheme(state.theme === 'dark' ? 'light' : 'dark');
        showToast('Tema alterado para modo ' + (state.theme === 'light' ? 'Claro' : 'Escuro'));
      }

      try {
        var savedTheme = localStorage.getItem('pc_theme');
        if (savedTheme === 'light' || savedTheme === 'dark') {
          state.theme = savedTheme;
        }
      } catch (e) {}
      applyTheme(state.theme);

      document.querySelectorAll(GLOBAL_THEME_TOGGLE_SELECTOR)
        .forEach(function (btn) { btn.addEventListener('click', toggleTheme); });

      document.querySelectorAll('[data-theme-select]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var selected = btn.getAttribute('data-theme-select');
          if (selected) {
            applyTheme(selected);
            showToast('Tema alterado para modo ' + (selected === 'light' ? 'Claro' : 'Escuro'));
          }
        });
      });

      // Sincronização da Sessão Autenticada ou Modo Demonstração no Header, Sidebar e Configurações (E06.T03 & AUTH-02)
      try {
        var rawSession = localStorage.getItem('pc_auth_session') || sessionStorage.getItem('pc_auth_session');
        if (rawSession) {
          var parsedSession = JSON.parse(rawSession);
          var sessionUser = parsedSession && parsedSession.user;
          var candidateToken = parsedSession && typeof parsedSession.token === 'string'
            ? parsedSession.token
            : (parsedSession && parsedSession.session && typeof parsedSession.session.access_token === 'string'
              ? parsedSession.session.access_token
              : '');
          var rawToken = candidateToken.trim();
          var isExplicitDemo = Boolean(
            !parsedSession ||
            parsedSession.isDemo === true ||
            parsedSession.isDemoMode === true ||
            (sessionUser && sessionUser.isDemo === true)
          );
          var isRealAuthSession = Boolean(
            !isExplicitDemo &&
            rawToken &&
            !rawToken.startsWith('demo-token-') &&
            !rawToken.startsWith('session-')
          );

          state.isDemo = !isRealAuthSession;
          state.token = isRealAuthSession ? rawToken : null; // allowlist-secret
          if (sessionUser) {
            state.user = Object.assign({}, sessionUser, { isDemo: state.isDemo });
          }

          if (isRealAuthSession) {
            state.transactions = [];
            state.categories = [];
            state.pdfImport = {
              fileName: '',
              documentType: 'AUTO',
              isParsing: false,
              isSubmitting: false,
              transactions: []
            };
            state.portfolio = {
              total_portfolio_value: 0,
              total_invested_value: 0,
              total_profit_loss: 0,
              total_profit_loss_percentage: 0,
              positions_count: 0,
              allocation_by_type: {},
              positions: []
            };
          }

          if (sessionUser && sessionUser.email) {
            var indicatorLabel = state.isDemo ? 'Modo Demonstração' : sessionUser.email;
            document.querySelectorAll('[data-testid="account-indicator"], [data-testid="sidebar-account-indicator"]')
              .forEach(function (el) { el.textContent = indicatorLabel; });
            var settingsEmailEl = document.querySelector('[data-testid="settings-user-email"]');
            if (settingsEmailEl) {
              settingsEmailEl.textContent = state.isDemo
                ? sessionUser.email + ' (Modo Demonstração)'
                : sessionUser.email;
            }
          }
        }
      } catch (e) {}

      // Ação Unificada de Logout / Retorno para Login
      function handleLogout(reason) {
        var activeToken = state.token; // allowlist-secret
        try {
          localStorage.removeItem('pc_auth_session');
          sessionStorage.removeItem('pc_auth_session');
        } catch (err) {}
        if (!state.isDemo && activeToken && typeof fetch === 'function') {
          try {
            fetch('/api/auth/logout', {
              method: 'POST',
              headers: {
                'Accept': 'application/json',
                'Authorization': 'Bearer ' + activeToken
              }
            }).catch(function () {});
          } catch (e) {}
        }
        window.location.href = reason === 'expired' ? '/login?session_expired=true' : '/login?logout=true';
      }

      document.querySelectorAll('[data-testid="logout-btn"], [data-testid="account-indicator"], [data-testid="sidebar-account-indicator"], [data-testid="settings-logout-btn"]')
        .forEach(function (el) {
          el.style.cursor = 'pointer';
          el.title = 'Clique para sair da conta ou trocar de usuário';
          el.addEventListener('click', function () { handleLogout('manual'); });
        });

      var TAB_META = {
        overview: {
          title: 'Visão Geral',
          description: 'Dashboard principal de liquidez, burn rate e alocação'
        },
        cashflow: {
          title: 'Fluxo de Caixa',
          description: 'Lançamentos, orçamentos e despesas recorrentes'
        },
        portfolio: {
          title: 'Carteira',
          description: 'Posição consolidada, rentabilidade e distribuição de ativos'
        },
        settings: {
          title: 'Configurações',
          description: 'Categorias, preferências de conta e aparência'
        },
        inbox: {
          title: 'Inbox / Produtividade',
          description: 'E-mails lidos, alertas gerados por IA e triagem pendente'
        }
      };

      // Alternância de Abas com Mudança Dinâmica de Conteúdo
      function switchTab(tabId) {
        if (!TAB_META[tabId]) tabId = 'overview';
        state.activeTab = tabId;

        document.querySelectorAll('[data-nav-tab]').forEach(function (btn) {
          var isCurrent = btn.getAttribute('data-nav-tab') === tabId;
          btn.setAttribute('aria-current', isCurrent ? 'page' : 'false');
          if (btn.hasAttribute('data-testid') && btn.getAttribute('data-testid').startsWith('sidebar-tab-')) {
            btn.className = isCurrent
              ? 'touch-target w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors bg-indigo-600 text-white shadow-sm'
              : 'touch-target w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-slate-300 hover:bg-slate-800 hover:text-white';
          } else if (btn.hasAttribute('data-testid') && btn.getAttribute('data-testid').startsWith('bottom-nav-tab-')) {
            btn.className = isCurrent
              ? 'touch-target flex-1 flex flex-col items-center justify-center gap-1 py-1.5 text-xs font-medium transition-colors text-indigo-400'
              : 'touch-target flex-1 flex flex-col items-center justify-center gap-1 py-1.5 text-xs font-medium transition-colors text-slate-400 hover:text-slate-100';
          }
        });

        var viewTitle = document.querySelector('[data-testid="active-view-title"]');
        if (viewTitle) viewTitle.textContent = TAB_META[tabId].title;
        var viewDesc = document.querySelector('[data-testid="active-view-description"]');
        if (viewDesc) viewDesc.textContent = TAB_META[tabId].description;

        document.querySelectorAll('.tab-pane').forEach(function (pane) {
          pane.classList.remove('block');
          pane.classList.add('hidden');
        });
        var activePane = document.getElementById('tab-pane-' + tabId);
        if (activePane) {
          activePane.classList.remove('hidden');
          activePane.classList.add('block');
        }

        try {
          var url = new URL(window.location.href);
          url.searchParams.set('tab', tabId);
          window.history.replaceState(null, '', url.toString());
        } catch (e) {}
      }

      document.querySelectorAll('[data-nav-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          switchTab(btn.getAttribute('data-nav-tab'));
        });
      });

      try {
        var urlParams = new URLSearchParams(window.location.search);
        var tabFromUrl = urlParams.get('tab') || window.location.hash.replace('#', '');
        if (tabFromUrl && TAB_META[tabFromUrl]) {
          switchTab(tabFromUrl);
        }
      } catch (e) {}

      // Ação de Atualização Funcional (Header, Sidebar e Portfolio Sync ?refresh=true) — Suporte Demo & API Real (E06.T03 & E05.T06)
      function triggerRefreshAction() {
        if (state.isRefreshing) return;
        state.isRefreshing = true;

        var refreshBtns = document.querySelectorAll(
          '[data-testid="quick-refresh-btn"], [data-testid="sidebar-refresh-btn"], [data-testid="portfolio-sync-quotes-btn"]'
        );
        var quotesBadge = document.querySelector('[data-testid="portfolio-quotes-badge"]');
        var syncBtnLabel = document.querySelector('[data-testid="portfolio-sync-btn-label"]');
        var lastSyncEl = document.querySelector('[data-testid="portfolio-last-sync"]');

        if (quotesBadge) quotesBadge.textContent = 'Sincronizando';
        if (syncBtnLabel) syncBtnLabel.textContent = 'Sincronizando...';

        refreshBtns.forEach(function (btn) {
          btn.setAttribute('aria-busy', 'true');
          var svg = btn.querySelector('svg');
          if (svg) svg.classList.add('animate-spin');
        });

        function finishSpin() {
          refreshBtns.forEach(function (btn) {
            btn.setAttribute('aria-busy', 'false');
            var svg = btn.querySelector('svg');
            if (svg) svg.classList.remove('animate-spin');
          });
          if (quotesBadge) quotesBadge.textContent = 'Online';
          if (syncBtnLabel) syncBtnLabel.textContent = 'Sincronizar Cotações';
          if (lastSyncEl) {
            var nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            lastSyncEl.textContent = 'Atualizado às ' + nowStr + ' (?refresh=true)';
          }
          state.isRefreshing = false;
        }

        if (!state.isDemo && state.token) {
          syncFromSupabaseApi({ refreshPortfolio: true, silent: false }).finally(finishSpin);
          return;
        }

        setTimeout(function () {
          recalculateAndRender({ rebuildLists: true });
          finishSpin();
          showToast('Dados e cotações sincronizados com sucesso!');
        }, 500);
      }

      document.querySelectorAll('[data-testid="quick-refresh-btn"], [data-testid="sidebar-refresh-btn"], [data-testid="portfolio-sync-quotes-btn"]')
        .forEach(function (btn) { btn.addEventListener('click', triggerRefreshAction); });

      // Filtro Mobile-First por Classe de Ativo na Aba Carteira (E05.T06)
      function applyPortfolioFilters() {
        var filterType = state.portfolioFilter || 'ALL';
        var visibleDesktop = 0;
        var visibleMobile = 0;

        document.querySelectorAll('[data-testid="portfolio-positions-table"] tbody tr[data-asset-type]').forEach(function (tr) {
          var rowType = tr.getAttribute('data-asset-type');
          if (filterType === 'ALL' || rowType === filterType) {
            tr.style.display = '';
            visibleDesktop++;
          } else {
            tr.style.display = 'none';
          }
        });

        document.querySelectorAll('[data-testid="portfolio-positions-mobile-list"] li[data-asset-type]').forEach(function (li) {
          var cardType = li.getAttribute('data-asset-type');
          if (filterType === 'ALL' || cardType === filterType) {
            li.style.display = '';
            visibleMobile++;
          } else {
            li.style.display = 'none';
          }
        });

        var countEl = document.querySelector('[data-testid="portfolio-positions-count"]');
        if (countEl) {
          var count = visibleDesktop || visibleMobile || 0;
          countEl.textContent = count + ' ativos em carteira';
        }
      }

      document.querySelectorAll('.portfolio-filter-pill').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.portfolioFilter = btn.getAttribute('data-portfolio-filter') || 'ALL';
          document.querySelectorAll('.portfolio-filter-pill').forEach(function (pill) {
            var isCurrent = pill.getAttribute('data-portfolio-filter') === state.portfolioFilter;
            pill.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
            if (isCurrent) {
              pill.classList.add('bg-indigo-600', 'text-white', 'shadow-sm');
              pill.classList.remove('bg-slate-800', 'text-slate-300');
            } else {
              pill.classList.remove('bg-indigo-600', 'text-white', 'shadow-sm');
              pill.classList.add('bg-slate-800', 'text-slate-300');
            }
          });
          applyPortfolioFilters();
        });
      });

      function setQuickActionExpanded(isExpanded) {
        document.querySelectorAll('[data-testid="quick-new-transaction-btn"], [data-testid="sidebar-new-transaction-btn"], [data-testid="cashflow-add-btn"]')
          .forEach(function (btn) { btn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false'); });
      }

      function formatCurrencyBRL(value) {
        var amount = Number(value) || 0;
        return amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      }

      function escapeHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function createTableRowElement(transaction) {
        var tx = transaction || {};
        var type = tx.categories?.type || tx.category?.type || 'EXPENSE';
        var isIncome = type === 'INCOME';
        var txId = escapeHtml(tx.id);
        var description = escapeHtml(tx.description || 'Sem descrição');
        var categoryName = escapeHtml(tx.categories?.name || tx.category?.name || 'Sem categoria');
        var tr = document.createElement('tr');
        tr.setAttribute('data-testid', 'transaction-row-' + txId);
        tr.setAttribute('data-transaction-id', txId);
        tr.className = 'border-b border-slate-800/80 hover:bg-slate-800/40 transition-colors';
        tr.innerHTML = [
          '<td class="py-3.5 px-4 text-sm text-slate-300 whitespace-nowrap">' + String(tx.date || '').split('-').reverse().join('/') + '</td>',
          '<td class="py-3.5 px-4 text-sm font-medium text-slate-100">' + description + '</td>',
          '<td class="py-3.5 px-4 text-sm text-slate-300"><span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700">' + categoryName + '</span></td>',
          '<td class="py-3.5 px-4 text-sm whitespace-nowrap"><span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ' + (isIncome ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60' : 'bg-rose-950/70 text-rose-300 border-rose-800/60') + '">' + (isIncome ? 'Receita' : 'Despesa') + '</span></td>',
          '<td class="py-3.5 px-4 text-sm font-semibold text-right whitespace-nowrap ' + (isIncome ? 'text-emerald-400' : 'text-rose-400') + '">' + (isIncome ? '+' : '-') + ' R$ ' + formatCurrencyBRL(tx.amount) + '</td>',
          '<td class="py-3.5 px-4 text-sm text-right whitespace-nowrap">',
          '  <button type="button" data-action="delete" data-tx-id="' + txId + '" data-transaction-id="' + txId + '" aria-label="Excluir transação ' + description + '" class="delete-btn touch-target inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs font-medium text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 disabled:opacity-50 transition-colors" style="min-height: 44px; min-width: 44px;">Excluir</button>',
          '</td>'
        ].join('');
        return tr;
      }

      function createMobileCardElement(transaction) {
        var tx = transaction || {};
        var type = tx.categories?.type || tx.category?.type || 'EXPENSE';
        var isIncome = type === 'INCOME';
        var txId = escapeHtml(tx.id);
        var description = escapeHtml(tx.description || 'Sem descrição');
        var categoryName = escapeHtml(tx.categories?.name || tx.category?.name || 'Sem categoria');
        var li = document.createElement('li');
        li.setAttribute('data-testid', 'transaction-card-' + txId);
        li.className = 'rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-3';
        li.innerHTML = [
          '<div class="flex items-start justify-between gap-2">',
          '  <div>',
          '    <p class="text-sm font-semibold text-slate-100">' + description + '</p>',
          '    <p class="text-xs text-slate-400 mt-1">' + String(tx.date || '').split('-').reverse().join('/') + '</p>',
          '  </div>',
          '  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ' + (isIncome ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60' : 'bg-rose-950/70 text-rose-300 border-rose-800/60') + '">' + (isIncome ? 'Receita' : 'Despesa') + '</span>',
          '</div>',
          '<div class="flex items-center justify-between gap-2">',
          '  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700">' + categoryName + '</span>',
          '  <span class="text-sm font-semibold ' + (isIncome ? 'text-emerald-400' : 'text-rose-400') + '">' + (isIncome ? '+' : '-') + ' R$ ' + formatCurrencyBRL(tx.amount) + '</span>',
          '</div>',
          '<button type="button" data-action="delete" data-tx-id="' + txId + '" data-transaction-id="' + txId + '" aria-label="Excluir transação ' + description + '" class="delete-btn touch-target w-full inline-flex items-center justify-center rounded-lg px-3 py-2.5 text-xs font-medium text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 disabled:opacity-50 transition-colors" style="min-height: 44px; min-width: 44px;">Excluir</button>'
        ].join('');
        return li;
      }

      function createCashflowRowElement(transaction) {
        var tx = transaction || {};
        var type = tx.category?.type || tx.categories?.type || 'EXPENSE';
        var isIncome = type === 'INCOME';
        var txId = escapeHtml(tx.id);
        var description = escapeHtml(tx.description || 'Sem descrição');
        var categoryName = escapeHtml(tx.category?.name || tx.categories?.name || 'Sem categoria');
        var tr = document.createElement('tr');
        tr.setAttribute('data-testid', 'cashflow-row-' + txId);
        tr.setAttribute('data-cashflow-tx-id', txId);
        tr.setAttribute('data-tx-type', type);
        tr.className = 'border-b border-slate-800/80 hover:bg-slate-800/40 transition-colors';
        tr.innerHTML = [
          '<td class="py-3.5 px-4 text-sm text-slate-300 whitespace-nowrap">' + String(tx.date || '').split('-').reverse().join('/') + '</td>',
          '<td class="py-3.5 px-4 text-sm font-medium text-slate-100">' + description + '</td>',
          '<td class="py-3.5 px-4 text-sm text-slate-300"><span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700">' + categoryName + '</span></td>',
          '<td class="py-3.5 px-4 text-sm whitespace-nowrap"><span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ' + (isIncome ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60' : 'bg-rose-950/70 text-rose-300 border-rose-800/60') + '">' + (isIncome ? 'Receita' : 'Despesa') + '</span></td>',
          '<td class="py-3.5 px-4 text-sm font-semibold text-right whitespace-nowrap ' + (isIncome ? 'text-emerald-400' : 'text-rose-400') + '">' + (isIncome ? '+' : '-') + ' R$ ' + formatCurrencyBRL(tx.amount) + '</td>',
          '<td class="py-3.5 px-4 text-sm text-right whitespace-nowrap">',
          '  <button type="button" data-action="delete" data-tx-id="' + txId + '" aria-label="Excluir transação ' + description + '" class="delete-btn touch-target inline-flex items-center justify-center rounded-lg px-3 py-1.5 text-xs font-medium text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 transition-colors" style="min-height: 44px; min-width: 44px;">Excluir</button>',
          '</td>'
        ].join('');
        return tr;
      }

      function createCashflowMobileCardElement(transaction) {
        var tx = transaction || {};
        var type = tx.category?.type || tx.categories?.type || 'EXPENSE';
        var isIncome = type === 'INCOME';
        var txId = escapeHtml(tx.id);
        var description = escapeHtml(tx.description || 'Sem descrição');
        var categoryName = escapeHtml(tx.category?.name || tx.categories?.name || 'Sem categoria');
        var li = document.createElement('li');
        li.setAttribute('data-testid', 'cashflow-mobile-card-' + txId);
        li.setAttribute('data-cashflow-tx-id', txId);
        li.setAttribute('data-tx-type', type);
        li.className = 'rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-3';
        li.innerHTML = [
          '<div class="flex items-start justify-between gap-2">',
          '  <div>',
          '    <p class="text-sm font-semibold text-slate-100">' + description + '</p>',
          '    <p class="text-xs text-slate-400 mt-1">' + String(tx.date || '').split('-').reverse().join('/') + '</p>',
          '  </div>',
          '  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ' + (isIncome ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60' : 'bg-rose-950/70 text-rose-300 border-rose-800/60') + '">' + (isIncome ? 'Receita' : 'Despesa') + '</span>',
          '</div>',
          '<div class="flex items-center justify-between gap-2">',
          '  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700">' + categoryName + '</span>',
          '  <span class="text-sm font-semibold ' + (isIncome ? 'text-emerald-400' : 'text-rose-400') + '">' + (isIncome ? '+' : '-') + ' R$ ' + formatCurrencyBRL(tx.amount) + '</span>',
          '</div>',
          '<button type="button" data-action="delete" data-tx-id="' + txId + '" aria-label="Excluir transação ' + description + '" class="delete-btn touch-target w-full inline-flex items-center justify-center rounded-lg px-3 py-2.5 text-xs font-medium text-rose-300 bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 transition-colors" style="min-height: 44px; min-width: 44px;">Excluir</button>'
        ].join('');
        return li;
      }

      function prependTransactionViews(transaction) {
        var tbody = document.querySelector('[data-testid="transactions-table-body"]');
        if (tbody) tbody.prepend(createTableRowElement(transaction));
        var mobileList = document.querySelector('[data-testid="transactions-mobile-list"]');
        if (mobileList) mobileList.prepend(createMobileCardElement(transaction));

        var cashflowBody = document.getElementById('cashflow-table-body');
        if (cashflowBody) cashflowBody.prepend(createCashflowRowElement(transaction));
        var cashflowMobileList = document.getElementById('cashflow-mobile-list');
        if (cashflowMobileList) cashflowMobileList.prepend(createCashflowMobileCardElement(transaction));
      }

      function removeTransactionViews(transactionId) {
        var row = document.querySelector('[data-testid="transaction-row-' + transactionId + '"]');
        if (row) row.remove();
        var card = document.querySelector('[data-testid="transaction-card-' + transactionId + '"]');
        if (card) card.remove();

        var cfRow = document.querySelector('[data-testid="cashflow-row-' + transactionId + '"]');
        if (cfRow) cfRow.remove();
        var cfCard = document.querySelector('[data-testid="cashflow-mobile-card-' + transactionId + '"]');
        if (cfCard) cfCard.remove();
      }

      function applyCashflowFilters() {
        var searchTerm = (state.cashflowSearch || '').toLowerCase().trim();
        var filterType = state.cashflowFilter;

        var visibleCount = 0;

        var updateItem = function (el) {
          var txType = el.getAttribute('data-tx-type');
          var text = (el.textContent || '').toLowerCase();
          var matchesType = filterType === 'ALL' || txType === filterType;
          var matchesSearch = !searchTerm || text.includes(searchTerm);

          if (matchesType && matchesSearch) {
            el.style.display = '';
            visibleCount++;
          } else {
            el.style.display = 'none';
          }
        };

        document.querySelectorAll('#cashflow-table-body tr[data-cashflow-tx-id]').forEach(updateItem);
        document.querySelectorAll('#cashflow-mobile-list li[data-cashflow-tx-id]').forEach(updateItem);

        var countElem = document.getElementById('cashflow-visible-count');
        if (countElem) {
          countElem.textContent = String(Math.floor(visibleCount / 2) || visibleCount);
        }
      }

      document.querySelectorAll('.filter-pill').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.cashflowFilter = btn.getAttribute('data-filter-type') || 'ALL';
          document.querySelectorAll('.filter-pill').forEach(function (p) {
            p.classList.remove('bg-indigo-600', 'text-white');
            p.classList.add('bg-slate-800', 'text-slate-300');
          });
          btn.classList.add('bg-indigo-600', 'text-white');
          btn.classList.remove('bg-slate-800', 'text-slate-300');
          applyCashflowFilters();
        });
      });

      var searchInput = document.getElementById('cashflow-search');
      if (searchInput) {
        searchInput.addEventListener('input', function (e) {
          state.cashflowSearch = e.target.value;
          applyCashflowFilters();
        });
      }

      // Modal / Bottom Sheet de Nova Transação
      function toggleNewTransactionForm() {
        var existingModal = document.getElementById('quick-transaction-modal');
        if (existingModal) {
          existingModal.remove();
          state.isFormOpen = false;
          setQuickActionExpanded(false);
          return;
        }

        var modal = document.createElement('div');
        modal.id = 'quick-transaction-modal';
        modal.className = 'fixed inset-0 z-50 flex items-end md:items-center justify-center';

        var categoryOptions = state.categories.map(function (c) {
          return '<option value="' + escapeHtml(c.id) + '">' + escapeHtml(c.name) + ' (' + escapeHtml(c.type) + ')</option>';
        }).join('');

        modal.innerHTML = [
          '<button type="button" data-testid="quick-transaction-backdrop" aria-label="Fechar formulário de nova transação" class="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"></button>',
          '<div role="dialog" aria-modal="true" aria-label="Nova Transação" class="relative w-full md:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-2xl md:rounded-2xl border border-slate-800 bg-slate-900 p-4 md:p-6 shadow-2xl" style="padding-bottom: calc(1rem + env(safe-area-inset-bottom, 0px));">',
          '  <div class="flex items-center justify-between mb-4">',
          '    <h3 class="text-base font-bold text-slate-100">+ Nova Transação Manual</h3>',
          '    <button type="button" id="close-modal-btn" class="touch-target inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700" style="min-height: 44px; min-width: 44px;">Fechar</button>',
          '  </div>',
          '  <form id="inline-tx-form" class="space-y-4">',
          '    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">',
          '      <div>',
          '        <label class="block text-xs font-medium text-slate-300 mb-1">Valor (R$)</label>',
          '        <input type="number" step="0.01" min="0.01" id="tx-amount" required placeholder="0,00" inputmode="decimal" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50" style="min-height: 44px;" />',
          '      </div>',
          '      <div>',
          '        <label class="block text-xs font-medium text-slate-300 mb-1">Data</label>',
          '        <input type="date" id="tx-date" required value="' + new Date().toISOString().slice(0, 10) + '" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50" style="min-height: 44px;" />',
          '      </div>',
          '    </div>',
          '    <div>',
          '      <label class="block text-xs font-medium text-slate-300 mb-1">Descrição</label>',
          '      <input type="text" id="tx-description" placeholder="Ex: Supermercado, Aluguel, Pro-labore" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50" style="min-height: 44px;" />',
          '    </div>',
          '    <div>',
          '      <label class="block text-xs font-medium text-slate-300 mb-1">Categoria</label>',
          '      <select id="tx-category" class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50" style="min-height: 44px;">',
          categoryOptions,
          '      </select>',
          '    </div>',
          '    <button type="submit" class="w-full rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm py-2.5 transition-colors" style="min-height: 48px;">Salvar Transação</button>',
          '  </form>',
          '</div>'
        ].join('');

        var closeModal = function () {
          modal.remove();
          document.removeEventListener('keydown', handleEscKey);
          state.isFormOpen = false;
          setQuickActionExpanded(false);
        };

        function handleEscKey(event) {
          if (event.key === 'Escape') closeModal();
        }

        document.body.appendChild(modal);
        document.addEventListener('keydown', handleEscKey);
        state.isFormOpen = true;
        setQuickActionExpanded(true);

        var closeButton = modal.querySelector('#close-modal-btn');
        var backdropButton = modal.querySelector('[data-testid="quick-transaction-backdrop"]');
        if (closeButton) closeButton.addEventListener('click', closeModal);
        if (backdropButton) backdropButton.addEventListener('click', closeModal);

        var form = modal.querySelector('#inline-tx-form');
        if (form) {
          form.addEventListener('submit', async function (e) {
            e.preventDefault();
            var amount = parseFloat(document.getElementById('tx-amount').value);
            var date = document.getElementById('tx-date').value;
            var description = document.getElementById('tx-description').value;
            var categoryId = document.getElementById('tx-category').value;
            var cat = state.categories.find(function (c) { return c.id === categoryId; }) || { name: 'Geral', type: 'EXPENSE' };

            if (!state.isDemo && state.token) {
              var submitBtn = form.querySelector('button[type="submit"]');
              if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Salvando...';
              }
              try {
                var isUuid = categoryId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryId);
                var payload = {
                  amount: Number(amount.toFixed(2)),
                  date: date,
                  category_id: isUuid ? categoryId : null,
                  description: description ? description.trim() : null,
                  is_automated: false
                };
                var res = await fetch('/api/transactions', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': 'Bearer ' + state.token
                  },
                  body: JSON.stringify(payload)
                });
                var body = await res.json();
                if (!res.ok || body.status === 'error') {
                  showToast(body.message || 'Erro ao salvar transação na API.', 'error');
                  if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Salvar Transação';
                  }
                  return;
                }
                var createdTx = body.data || {};
                var resolvedCat = createdTx.category || cat;
                var normalizedCreatedTx = Object.assign({}, createdTx, {
                  category: resolvedCat,
                  categories: resolvedCat
                });
                state.transactions.unshift(normalizedCreatedTx);
                closeModal();
                recalculateAndRender({ rebuildLists: true });
                showToast('Transação adicionada com sucesso!');
              } catch (err) {
                showToast('Falha de conexão ao salvar transação.', 'error');
                if (submitBtn) {
                  submitBtn.disabled = false;
                  submitBtn.textContent = 'Salvar Transação';
                }
              }
              return;
            }

            var newTx = {
              id: 'tx-' + Date.now(),
              amount: amount,
              date: date,
              description: description || 'Lançamento manual',
              category_id: categoryId,
              category: cat,
              categories: cat,
              is_automated: false
            };

            state.transactions.unshift(newTx);
            closeModal();
            recalculateAndRender({ prependTransaction: newTx });
            showToast('Transação adicionada com sucesso!');
          });
        }
      }

      document.querySelectorAll('[data-testid="quick-new-transaction-btn"], [data-testid="sidebar-new-transaction-btn"], [data-testid="cashflow-add-btn"]')
        .forEach(function (btn) { btn.addEventListener('click', toggleNewTransactionForm); });
      setQuickActionExpanded(false);

      // Renderização completa de Tabelas, Portfólio e Categorias a partir de state (E06.T03 & E05.T06)
      function rebuildAllListsInDom() {
        var overviewTbody = document.querySelector('[data-testid="transactions-table-body"]');
        var overviewMobileList = document.querySelector('[data-testid="transactions-mobile-list"]');
        var cashflowTbody = document.getElementById('cashflow-table-body');
        var cashflowMobileList = document.getElementById('cashflow-mobile-list');

        if (overviewTbody) {
          overviewTbody.innerHTML = '';
          var recentTx = state.transactions.slice(0, 8);
          if (recentTx.length === 0) {
            overviewTbody.innerHTML = '<tr><td colspan="6" class="py-8 text-center text-sm text-slate-400">Nenhuma transação encontrada neste período.</td></tr>';
          } else {
            recentTx.forEach(function (tx) { overviewTbody.appendChild(createTableRowElement(tx)); });
          }
        }

        if (overviewMobileList) {
          overviewMobileList.innerHTML = '';
          var recentMobileTx = state.transactions.slice(0, 8);
          if (recentMobileTx.length === 0) {
            overviewMobileList.innerHTML = '<li class="py-8 text-center text-sm text-slate-400">Nenhuma transação encontrada neste período.</li>';
          } else {
            recentMobileTx.forEach(function (tx) { overviewMobileList.appendChild(createMobileCardElement(tx)); });
          }
        }

        if (cashflowTbody) {
          cashflowTbody.innerHTML = '';
          if (state.transactions.length === 0) {
            cashflowTbody.innerHTML = '<tr><td colspan="6" class="py-8 text-center text-sm text-slate-400">Nenhum lançamento encontrado.</td></tr>';
          } else {
            state.transactions.forEach(function (tx) { cashflowTbody.appendChild(createCashflowRowElement(tx)); });
          }
        }

        if (cashflowMobileList) {
          cashflowMobileList.innerHTML = '';
          if (state.transactions.length === 0) {
            cashflowMobileList.innerHTML = '<li class="py-8 text-center text-sm text-slate-400">Nenhum lançamento encontrado.</li>';
          } else {
            state.transactions.forEach(function (tx) { cashflowMobileList.appendChild(createCashflowMobileCardElement(tx)); });
          }
        }

        var filterAllBtn = document.querySelector('[data-testid="filter-all-btn"]');
        if (filterAllBtn) {
          filterAllBtn.textContent = 'Todas (' + state.transactions.length + ')';
        }
        applyCashflowFilters();

        // Atualiza Portfólio Consolidado (E05.T06)
        var rawPort = state.portfolio || {};
        var positions = Array.isArray(rawPort.positions) ? rawPort.positions : [];
        var portfolioTotal = Number(rawPort.total_portfolio_value) || 0;
        var portfolioInvested = Number(rawPort.total_invested_value !== undefined ? rawPort.total_invested_value : rawPort.total_invested) || 0;
        if (portfolioInvested === 0 && positions.length > 0) {
          portfolioInvested = positions.reduce(function (acc, p) {
            var q = Number(p.quantity) || 1;
            var avg = Number(p.average_price) || Number(p.current_price) || 0;
            return acc + (Number(p.invested_value) || (q * avg));
          }, 0);
        }
        var totalProfitLoss = rawPort.total_profit_loss !== undefined
          ? Number(rawPort.total_profit_loss)
          : (portfolioTotal - portfolioInvested);
        var totalReturnPct = rawPort.total_profit_loss_percentage !== undefined
          ? Number(rawPort.total_profit_loss_percentage)
          : (rawPort.total_profit_loss_pct !== undefined
            ? Number(rawPort.total_profit_loss_pct)
            : (portfolioInvested > 0 ? ((portfolioTotal - portfolioInvested) / portfolioInvested) * 100 : 0));

        var portfolioTotalFmt = 'R$ ' + formatCurrencyBRL(portfolioTotal);
        document.querySelectorAll('[data-testid="portfolio-total-value"], [data-portfolio-total="true"]')
          .forEach(function (el) { el.textContent = portfolioTotalFmt; });

        var investedEl = document.querySelector('[data-testid="portfolio-invested-value"]');
        if (investedEl) investedEl.textContent = 'R$ ' + formatCurrencyBRL(portfolioInvested);

        var isPositiveTotal = totalProfitLoss >= 0 && totalReturnPct >= 0;
        var sign = isPositiveTotal ? '+' : '-';
        var returnPctEl = document.querySelector('[data-testid="portfolio-return-percentage"]');
        if (returnPctEl) {
          returnPctEl.textContent = sign + ' ' + Math.abs(totalReturnPct).toFixed(2) + '%';
          returnPctEl.className = 'text-xl md:text-2xl font-bold block mt-1 tabular-nums ' + (isPositiveTotal ? 'text-emerald-400' : 'text-rose-400');
        }
        var profitLossEl = document.querySelector('[data-testid="portfolio-profit-loss-value"]');
        if (profitLossEl) {
          profitLossEl.textContent = sign + ' R$ ' + formatCurrencyBRL(Math.abs(totalProfitLoss)) + ' acumulado';
          profitLossEl.className = 'text-xs mt-1 block tabular-nums ' + (isPositiveTotal ? 'text-emerald-400' : 'text-rose-400');
        }

        var portfolioTableBody = document.querySelector('[data-testid="portfolio-positions-table"] tbody');
        if (portfolioTableBody) {
          if (positions.length === 0) {
            portfolioTableBody.innerHTML = '<tr><td colspan="7" class="py-8 text-center text-sm text-slate-400">Nenhum ativo cadastrado.</td></tr>';
          } else {
            portfolioTableBody.innerHTML = positions.map(function (pos) {
              var ticker = escapeHtml(pos.ticker);
              var assetType = pos.asset_type || 'OTHER';
              var typeLabel = ASSET_TYPE_LABELS[assetType] || assetType || 'Outros';
              var qty = Number(pos.quantity) || 1;
              var curPrice = Number(pos.current_price) || 0;
              var avgPrice = Number(pos.average_price) || curPrice;
              var posTotal = Number(pos.current_value) || (qty * curPrice);
              var posInvested = Number(pos.invested_value) || (qty * avgPrice);
              var posProfit = pos.profit_loss !== undefined ? Number(pos.profit_loss) : (posTotal - posInvested);
              var posPct = pos.profit_loss_percentage !== undefined
                ? Number(pos.profit_loss_percentage)
                : (pos.profit_loss_pct !== undefined
                  ? Number(pos.profit_loss_pct)
                  : (posInvested > 0 ? ((posTotal - posInvested) / posInvested) * 100 : 0));
              var isPosUp = posProfit >= 0 && posPct >= 0;
              var posSign = isPosUp ? '+' : '-';
              var posBadgeClass = isPosUp
                ? 'text-emerald-400 bg-emerald-950/60 border-emerald-800/60'
                : 'text-rose-400 bg-rose-950/60 border-rose-800/60';
              var weightPct = portfolioTotal > 0 ? ((posTotal / portfolioTotal) * 100).toFixed(1) : '0.0';

              return '<tr data-testid="portfolio-pos-row-' + ticker + '" data-asset-type="' + escapeHtml(assetType) + '" class="border-b border-slate-800/80 hover:bg-slate-800/40 transition-colors">' +
                '<td class="py-3.5 px-4 text-sm font-semibold text-slate-100">' + ticker + '</td>' +
                '<td class="py-3.5 px-4 text-sm text-slate-300"><span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700">' + escapeHtml(typeLabel) + '</span></td>' +
                '<td class="py-3.5 px-4 text-sm text-slate-300 tabular-nums">' + qty + '</td>' +
                '<td class="py-3.5 px-4 text-sm text-slate-300 tabular-nums"><span class="block text-slate-100">R$ ' + formatCurrencyBRL(curPrice) + '</span><span class="block text-[11px] text-slate-400">PM: R$ ' + formatCurrencyBRL(avgPrice) + '</span></td>' +
                '<td class="py-3.5 px-4 text-sm text-right tabular-nums" data-testid="portfolio-pos-return-' + ticker + '"><span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ' + posBadgeClass + '">' + posSign + ' ' + Math.abs(posPct).toFixed(2) + '%</span></td>' +
                '<td class="py-3.5 px-4 text-sm font-semibold text-right text-slate-100 tabular-nums">R$ ' + formatCurrencyBRL(posTotal) + '</td>' +
                '<td class="py-3.5 px-4 text-sm text-right text-indigo-400 font-semibold tabular-nums">' + weightPct + '%</td>' +
                '</tr>';
            }).join('');
          }
        }

        var portfolioMobileList = document.querySelector('[data-testid="portfolio-positions-mobile-list"]');
        if (portfolioMobileList) {
          if (positions.length === 0) {
            portfolioMobileList.innerHTML = '<li class="py-8 text-center text-sm text-slate-400">Nenhum ativo cadastrado.</li>';
          } else {
            portfolioMobileList.innerHTML = positions.map(function (pos) {
              var ticker = escapeHtml(pos.ticker);
              var assetType = pos.asset_type || 'OTHER';
              var typeLabel = ASSET_TYPE_LABELS[assetType] || assetType || 'Outros';
              var qty = Number(pos.quantity) || 1;
              var curPrice = Number(pos.current_price) || 0;
              var avgPrice = Number(pos.average_price) || curPrice;
              var posTotal = Number(pos.current_value) || (qty * curPrice);
              var posInvested = Number(pos.invested_value) || (qty * avgPrice);
              var posProfit = pos.profit_loss !== undefined ? Number(pos.profit_loss) : (posTotal - posInvested);
              var posPct = pos.profit_loss_percentage !== undefined
                ? Number(pos.profit_loss_percentage)
                : (pos.profit_loss_pct !== undefined
                  ? Number(pos.profit_loss_pct)
                  : (posInvested > 0 ? ((posTotal - posInvested) / posInvested) * 100 : 0));
              var isPosUp = posProfit >= 0 && posPct >= 0;
              var posSign = isPosUp ? '+' : '-';
              var posColor = isPosUp ? 'text-emerald-400' : 'text-rose-400';
              var weightPct = portfolioTotal > 0 ? ((posTotal / portfolioTotal) * 100).toFixed(1) : '0.0';

              return '<li data-testid="portfolio-pos-card-' + ticker + '" data-asset-type="' + escapeHtml(assetType) + '" class="rounded-xl border border-slate-800 bg-slate-950/50 p-4 space-y-2.5">' +
                '<div class="flex items-center justify-between">' +
                  '<span class="text-sm font-bold text-slate-100">' + ticker + '</span>' +
                  '<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">' + escapeHtml(typeLabel) + '</span>' +
                '</div>' +
                '<div class="flex items-center justify-between text-xs text-slate-400">' +
                  '<span>Qtd: ' + qty + ' &times; R$ ' + formatCurrencyBRL(curPrice) + '</span>' +
                  '<span class="text-indigo-400 font-semibold">' + weightPct + '% da carteira</span>' +
                '</div>' +
                '<div class="flex items-center justify-between text-xs text-slate-400">' +
                  '<span>Preço Médio: R$ ' + formatCurrencyBRL(avgPrice) + '</span>' +
                  '<span class="font-semibold tabular-nums ' + posColor + '">' + posSign + ' R$ ' + formatCurrencyBRL(Math.abs(posProfit)) + ' (' + posSign + Math.abs(posPct).toFixed(2) + '%)</span>' +
                '</div>' +
                '<div class="pt-1.5 flex items-center justify-between border-t border-slate-800/80">' +
                  '<span class="text-xs text-slate-400">Total em Posição:</span>' +
                  '<span class="text-sm font-semibold text-slate-100 tabular-nums">R$ ' + formatCurrencyBRL(posTotal) + '</span>' +
                '</div>' +
              '</li>';
            }).join('');
          }
        }

        // Atualiza Gráfico Donut de Distribuição de Ativos nas abas Visão Geral e Carteira
        var chartCols = document.querySelectorAll('[data-testid="dashboard-chart-col"], [data-testid="portfolio-chart-col"]');
        if (chartCols.length > 0 && positions.length === 0) {
          var emptyChartHtml =
            '<section id="asset-allocation-chart-section" aria-label="Gráfico de distribuição de ativos" class="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-lg text-slate-100">' +
            '<h2 class="text-lg font-semibold text-white tracking-tight">Distribuição de Ativos</h2>' +
            '<p class="text-sm text-slate-400 mt-4 text-center py-6">Nenhum ativo em custódia para exibir no gráfico.</p>' +
            '</section>';
          chartCols.forEach(function (col) { col.innerHTML = emptyChartHtml; });
        }

        // Atualiza contadores das pílulas de filtro da carteira
        document.querySelectorAll('.portfolio-filter-pill').forEach(function (pill) {
          var fType = pill.getAttribute('data-portfolio-filter') || 'ALL';
          var badgeSpan = pill.querySelectorAll('span')[1];
          if (badgeSpan) {
            var typeCount = fType === 'ALL'
              ? positions.length
              : positions.filter(function (p) { return (p.asset_type || 'OTHER') === fType; }).length;
            badgeSpan.textContent = String(typeCount);
          }
        });

        applyPortfolioFilters();

        // Atualiza Categorias na aba Configurações
        var settingsCatList = document.querySelector('[data-testid="settings-categories-card"] ul');
        if (settingsCatList && Array.isArray(state.categories)) {
          if (state.categories.length === 0) {
            settingsCatList.innerHTML = '<li class="text-xs text-slate-400">Nenhuma categoria encontrada.</li>';
          } else {
            settingsCatList.innerHTML = state.categories.map(function (cat) {
              var isInc = cat.type === 'INCOME';
              return '<li data-testid="settings-category-' + escapeHtml(cat.id) + '" class="flex items-center justify-between py-2.5 px-3 rounded-lg bg-slate-950/40 border border-slate-800/80">' +
                '<span class="text-sm font-medium text-slate-200">' + escapeHtml(cat.name) + '</span>' +
                '<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold border ' + (isInc ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800/60' : 'bg-rose-950/70 text-rose-300 border-rose-800/60') + '">' + (isInc ? 'Receita' : 'Despesa') + '</span>' +
                '</li>';
            }).join('');
          }
        }

        if (typeof renderPdfReconcileSection === 'function') {
          renderPdfReconcileSection();
        }
      }

      // Sincronização reativa de KPIs, Tabela e Fluxo de Caixa
      function recalculateAndRender(opts) {
        var prependTx = (opts && opts.prependTransaction) || null;
        var rebuildLists = Boolean(opts && opts.rebuildLists);
        var totalIncome = 0;
        var totalExpenses = 0;

        for (var i = 0; i < state.transactions.length; i++) {
          var t = state.transactions[i];
          var type = t.categories?.type || t.category?.type;
          var val = Number(t.amount) || 0;
          if (type === 'INCOME') totalIncome += val;
          else if (type === 'EXPENSE') totalExpenses += val;
        }

        var netBalance = totalIncome - totalExpenses;
        var burnRatePct = state.monthlyBudget > 0 ? (totalExpenses / state.monthlyBudget) * 100 : 0;
        var formattedBalance = (netBalance < 0 ? '-R$ ' : 'R$ ') + formatCurrencyBRL(Math.abs(netBalance));

        document.querySelectorAll('[data-kpi-value="net_balance"], [data-testid="kpi-card-liquidity"] [data-testid="kpi-value"]')
          .forEach(function (el) { el.textContent = formattedBalance; });

        document.querySelectorAll('[data-kpi-value="total_income"]')
          .forEach(function (el) { el.textContent = 'R$ ' + formatCurrencyBRL(totalIncome); });

        document.querySelectorAll('[data-kpi-value="total_expense"]')
          .forEach(function (el) { el.textContent = 'R$ ' + formatCurrencyBRL(totalExpenses); });

        document.querySelectorAll('[data-kpi-value="burn_rate_percentage"], [data-testid="kpi-card-burn-rate"] [data-testid="kpi-value"]')
          .forEach(function (el) { el.textContent = burnRatePct.toFixed(1) + '%'; });

        var cfIncome = document.querySelector('[data-testid="cashflow-income-total"]');
        if (cfIncome) cfIncome.textContent = '+ R$ ' + formatCurrencyBRL(totalIncome);
        var cfExpense = document.querySelector('[data-testid="cashflow-expense-total"]');
        if (cfExpense) cfExpense.textContent = '- R$ ' + formatCurrencyBRL(totalExpenses);
        var cfNet = document.querySelector('[data-testid="cashflow-net-total"]');
        if (cfNet) cfNet.textContent = 'R$ ' + formatCurrencyBRL(netBalance);

        if (prependTx) {
          prependTransactionViews(prependTx);
        }
        if (rebuildLists) {
          rebuildAllListsInDom();
        }
      }

      // Sincronização de Dados Reais da API Supabase quando autenticado (E06.T03 & E05.T06)
      async function syncFromSupabaseApi(options) {
        var opts = options || {};
        if (state.isDemo || !state.token) return;

        var authHeaders = {
          'Accept': 'application/json',
          'Authorization': 'Bearer ' + state.token
        };

        try {
          var portfolioUrl = '/api/portfolio/consolidated' + (opts.refreshPortfolio ? '?refresh=true' : '');
          var responses = await Promise.all([
            fetch('/api/categories', { method: 'GET', headers: authHeaders }),
            fetch('/api/transactions?limit=50&offset=0', { method: 'GET', headers: authHeaders }),
            fetch(portfolioUrl, { method: 'GET', headers: authHeaders })
          ]);

          var catRes = responses[0];
          var txRes = responses[1];
          var portRes = responses[2];

          if (catRes.status === 401 || txRes.status === 401) {
            handleLogout('expired');
            return;
          }

          var catBody = await catRes.json().catch(function () { return {}; });
          var txBody = await txRes.json().catch(function () { return {}; });
          var portBody = await portRes.json().catch(function () { return {}; });

          var loadedCategories = Array.isArray(catBody.data) ? catBody.data : [];

          // Semeadura automática de categorias iniciais caso o usuário recém-cadastrado não tenha nenhuma
          if (loadedCategories.length === 0) {
            var starterCategories = [
              { name: 'Salário / Pró-Labore', type: 'INCOME' },
              { name: 'Moradia & Condomínio', type: 'EXPENSE' },
              { name: 'Alimentação & Mercado', type: 'EXPENSE' },
              { name: 'Transporte & Mobilidade', type: 'EXPENSE' },
              { name: 'Lazer & Assinaturas', type: 'EXPENSE' }
            ];
            for (var s = 0; s < starterCategories.length; s++) {
              try {
                var seedRes = await fetch('/api/categories', {
                  method: 'POST',
                  headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders),
                  body: JSON.stringify(starterCategories[s])
                });
                var seedBody = await seedRes.json();
                if (seedRes.ok && seedBody.data) {
                  loadedCategories.push(seedBody.data);
                }
              } catch (seedErr) {}
            }
          }

          state.categories = loadedCategories;

          var rawTransactions = Array.isArray(txBody.data) ? txBody.data : [];
          state.transactions = rawTransactions.map(function (tx) {
            var matchedCat = tx.category || tx.categories || state.categories.find(function (c) { return c.id === tx.category_id; }) || { name: 'Geral', type: 'EXPENSE' };
            return Object.assign({}, tx, {
              amount: Number(tx.amount) || 0,
              category: matchedCat,
              categories: matchedCat
            });
          });

          if (portRes.ok && portBody.data) {
            state.portfolio = portBody.data;
          } else {
            state.portfolio = { total_portfolio_value: 0, positions: [], allocation_by_type: {} };
          }

          recalculateAndRender({ rebuildLists: true });
          if (!opts.silent) {
            showToast('Dados e cotações sincronizados com sucesso!');
          }
        } catch (err) {
          if (!opts.silent) {
            showToast('Falha ao sincronizar com a API Supabase.', 'error');
          }
        }
      }

      // Handler Unificado para exclusão de transações (Suporte Demo & API Real E06.T03)
      document.addEventListener('click', async function (e) {
        if (e.target && e.target.classList.contains('delete-btn')) {
          var txId = e.target.getAttribute('data-tx-id') || e.target.getAttribute('data-transaction-id');
          if (txId) {
            if (!state.isDemo && state.token) {
              e.target.disabled = true;
              try {
                var delRes = await fetch('/api/transactions/' + encodeURIComponent(txId), {
                  method: 'DELETE',
                  headers: {
                    'Accept': 'application/json',
                    'Authorization': 'Bearer ' + state.token
                  }
                });
                if (!delRes.ok) {
                  e.target.disabled = false;
                  showToast('Não foi possível excluir a transação na API.', 'error');
                  return;
                }
              } catch (err) {
                e.target.disabled = false;
                showToast('Erro de conexão ao excluir transação.', 'error');
                return;
              }
            }

            state.transactions = state.transactions.filter(function (t) { return t.id !== txId; });
            removeTransactionViews(txId);
            recalculateAndRender();
            showToast('Transação excluída com sucesso!');
          }
        }
      });

      // Upload, Conciliação e Confirmação em Lote de PDF (E07.T02)
      var PDF_UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      var MAX_PDF_UPLOAD_BYTES = 5 * 1024 * 1024;
      var SAMPLE_EXTRACTED_RAW_TEXT = [
        '07/11/2026 SUPERMERCADO CENTRAL -248,90',
        '08/11/2026 UBER *TRIP 3321 -32,50',
        '09/11/2026 IFOOD *RESTAURANTE -64,90',
        '10/11/2026 CREDITO SALARIO EMPRESA +8.500,00'
      ].join('\\n');

      function normalizePdfTextForMatch(str) {
        return String(str || '')
          .normalize('NFD')
          .replace(/[\\u0300-\\u036f]/g, '')
          .toLowerCase()
          .trim();
      }

      function resolvePdfRowCategoryId(tx) {
        var cats = Array.isArray(state.categories) ? state.categories : [];
        if (cats.length === 0) return '';

        var directId = tx.category_id || tx.suggested_category_id || '';
        if (directId && cats.some(function (c) { return c.id === directId; })) {
          return directId;
        }

        var targetName = normalizePdfTextForMatch(tx.suggested_category_name || tx.categoryName || '');
        if (targetName) {
          var exact = cats.find(function (c) { return normalizePdfTextForMatch(c.name) === targetName; });
          if (exact) return exact.id;
          var partial = cats.find(function (c) {
            var cname = normalizePdfTextForMatch(c.name);
            return cname.indexOf(targetName) !== -1 || targetName.indexOf(cname) !== -1;
          });
          if (partial) return partial.id;
        }

        var txType = tx.type === 'INCOME' ? 'INCOME' : 'EXPENSE';
        var byType = cats.find(function (c) { return c.type === txType; });
        return byType ? byType.id : cats[0].id;
      }

      function formatPdfDateBR(dateStr) {
        var parts = String(dateStr || '').split('-');
        return parts.length === 3 ? parts[2] + '/' + parts[1] + '/' + parts[0] : String(dateStr || '');
      }

      function updatePdfSelectionCounter() {
        var items = (state.pdfImport && Array.isArray(state.pdfImport.transactions))
          ? state.pdfImport.transactions
          : [];
        var selectedCount = items.filter(function (t) { return t.selected !== false; }).length;
        var selectedEl = document.querySelector('[data-testid="pdf-selected-count"]');
        var confirmBtn = document.querySelector('[data-testid="pdf-batch-confirm-btn"]');
        if (selectedEl) {
          selectedEl.textContent = selectedCount + ' selecionada(s) para importação';
        }
        if (confirmBtn) {
          confirmBtn.disabled = selectedCount === 0 || Boolean(state.pdfImport && state.pdfImport.isSubmitting);
        }
      }

      function renderPdfReconcileSection() {
        var listEl = document.querySelector('[data-testid="pdf-reconcile-list"]');
        var totalEl = document.querySelector('[data-testid="pdf-summary-total"]');
        var reviewEl = document.querySelector('[data-testid="pdf-summary-review"]');
        var highEl = document.querySelector('[data-testid="pdf-summary-high"]');

        var items = (state.pdfImport && Array.isArray(state.pdfImport.transactions))
          ? state.pdfImport.transactions
          : [];

        var totalCount = items.length;
        var reviewCount = items.filter(function (t) { return Boolean(t.needs_review); }).length;
        var highCount = Math.max(0, totalCount - reviewCount);

        if (totalEl) totalEl.textContent = totalCount + (totalCount === 1 ? ' transação' : ' transações');
        if (reviewEl) reviewEl.textContent = reviewCount + (reviewCount === 1 ? ' transação' : ' transações');
        if (highEl) highEl.textContent = highCount + (highCount === 1 ? ' transação' : ' transações');

        updatePdfSelectionCounter();
        if (!listEl) return;

        if (items.length === 0) {
          listEl.innerHTML = '<li data-testid="pdf-reconcile-empty" class="rounded-xl border border-slate-800 bg-slate-950/40 p-6 text-center text-xs text-slate-400">Nenhuma transação aguardando conciliação. Selecione um arquivo PDF ou carregue um extrato de exemplo acima.</li>';
          return;
        }

        var cats = Array.isArray(state.categories) ? state.categories : [];

        listEl.innerHTML = items.map(function (tx, idx) {
          var resolvedCatId = tx._categoryExplicit ? (tx.category_id || '') : resolvePdfRowCategoryId(tx);
          tx.category_id = resolvedCatId || null;
          var rowId = escapeHtml(tx.fingerprint || tx.id || ('row-' + idx));
          var isIncome = tx.type === 'INCOME';
          var amountLabel = (isIncome ? '+ R$ ' : '- R$ ') + formatCurrencyBRL(tx.amount);
          var needsReview = Boolean(tx.needs_review);
          var statusLabel = needsReview ? 'Revisar' : 'Alta confiança';
          var statusClass = needsReview
            ? 'text-amber-300 border-amber-800 bg-amber-950'
            : 'text-emerald-300 border-emerald-800 bg-emerald-950';
          var amountBadgeClass = isIncome
            ? 'text-emerald-300 bg-emerald-950 border-emerald-800'
            : 'text-rose-300 bg-rose-950 border-rose-800';
          var isChecked = tx.selected !== false;

          var catOptionsHtml = '<option value="">Sem categoria</option>' + cats.map(function (c) {
            var typeLabel = c.type === 'INCOME' ? 'Receita' : 'Despesa';
            var sel = c.id === resolvedCatId ? ' selected' : '';
            return '<option value="' + escapeHtml(c.id) + '"' + sel + '>' + escapeHtml(c.name) + ' (' + typeLabel + ')</option>';
          }).join('');

          return '<li data-testid="pdf-reconcile-row-' + rowId + '" data-row-index="' + idx + '" class="rounded-xl border border-slate-800 bg-slate-950/40 p-3.5 space-y-3">' +
            '<div class="flex items-start justify-between gap-3">' +
              '<div class="flex items-start gap-3 min-w-0 flex-1">' +
                '<label for="pdf-select-' + rowId + '" class="touch-target inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 shrink-0 cursor-pointer" style="min-height: 44px; min-width: 44px;">' +
                  '<input id="pdf-select-' + rowId + '" type="checkbox" data-testid="pdf-select-tx-' + rowId + '" data-row-index="' + idx + '" class="pdf-row-checkbox h-4 w-4 rounded border-slate-600 text-indigo-500"' + (isChecked ? ' checked' : '') + ' />' +
                '</label>' +
                '<div class="min-w-0 flex-1 space-y-1">' +
                  '<div class="flex flex-wrap items-center gap-2">' +
                    '<span class="text-xs text-slate-400 tabular-nums">' + escapeHtml(formatPdfDateBR(tx.date)) + '</span>' +
                    '<span class="inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold tabular-nums ' + amountBadgeClass + '">' + escapeHtml(amountLabel) + '</span>' +
                  '</div>' +
                  '<p class="text-sm font-semibold text-slate-100 truncate">' + escapeHtml(tx.description) + '</p>' +
                '</div>' +
              '</div>' +
              '<span class="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold shrink-0 ' + statusClass + '">' + escapeHtml(statusLabel) + '</span>' +
            '</div>' +
            '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
              '<div class="space-y-1">' +
                '<label class="text-xs text-slate-400 block" for="pdf-desc-' + rowId + '">Descrição ajustável</label>' +
                '<input id="pdf-desc-' + rowId + '" type="text" maxlength="255" data-row-index="' + idx + '" data-testid="pdf-desc-input-' + rowId + '" value="' + escapeHtml(tx.description) + '" class="pdf-desc-input touch-target w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100" style="min-height: 44px; min-width: 44px;" />' +
              '</div>' +
              '<div class="space-y-1">' +
                '<label class="text-xs text-slate-400 block" for="pdf-category-' + rowId + '">Categoria sugerida</label>' +
                '<select id="pdf-category-' + rowId + '" data-row-index="' + idx + '" data-testid="pdf-category-select-' + rowId + '" class="pdf-category-select touch-target w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100" style="min-height: 44px; min-width: 44px;">' +
                  catOptionsHtml +
                '</select>' +
              '</div>' +
            '</div>' +
          '</li>';
        }).join('');
      }

      function readPdfFileAsBase64(file) {
        return new Promise(function (resolve, reject) {
          if (!file) {
            resolve('');
            return;
          }
          if (file.size > MAX_PDF_UPLOAD_BYTES) {
            reject(new Error('O arquivo PDF excede o limite máximo permitido de 5 MB.'));
            return;
          }
          var reader = new FileReader();
          reader.onload = function () {
            var result = typeof reader.result === 'string' ? reader.result : '';
            var cleaned = result.replace(/^data:[^;]+;base64,/i, '').trim();
            resolve(cleaned);
          };
          reader.onerror = function () {
            reject(new Error('Não foi possível ler o arquivo PDF selecionado.'));
          };
          reader.readAsDataURL(file);
        });
      }

      function parseDemoStatementLines(rawText, referenceYear) {
        var year = Number(referenceYear) || new Date().getFullYear();
        var lines = String(rawText || '').split(/\\r?\\n/).map(function (l) { return l.trim(); }).filter(Boolean);
        var parsed = [];
        var lineRx = /^(\\d{4}-\\d{2}-\\d{2}|\\d{2}\\/\\d{2}(?:\\/\\d{2,4})?)\\s+(.+?)\\s+([+-]?\\s*(?:R\\$\\s*)?[+-]?\\s*[\\d.,]+)$/;

        lines.forEach(function (line, idx) {
          var m = line.match(lineRx);
          if (!m) return;
          var rawDate = m[1];
          var desc = m[2].trim().slice(0, 255);
          var rawVal = m[3];
          var isIncome = /\\+/.test(rawVal) || /SALARIO|DIVIDENDOS|PIX RECEBIDO|RENDIMENTO/i.test(desc);
          var numericStr = rawVal.replace(/[^0-9.,]/g, '');
          if (numericStr.indexOf(',') !== -1) {
            numericStr = numericStr.replace(/\\./g, '').replace(',', '.');
          }
          var amount = Number(parseFloat(numericStr).toFixed(2));
          if (!Number.isFinite(amount) || amount <= 0) return;

          var isoDate = String(year) + '-11-01';
          if (/^\\d{4}-\\d{2}-\\d{2}$/.test(rawDate)) {
            isoDate = rawDate;
          } else {
            var dParts = rawDate.split('/');
            if (dParts.length === 3) {
              var fullY = dParts[2].length === 2 ? ('20' + dParts[2]) : dParts[2];
              isoDate = fullY + '-' + dParts[1] + '-' + dParts[0];
            } else if (dParts.length === 2) {
              isoDate = String(year) + '-' + dParts[1] + '-' + dParts[0];
            }
          }

          var suggestedName = isIncome
            ? 'Salário'
            : (/UBER|POSTO|99POP/i.test(desc) ? 'Transporte' : (/IFOOD|SUPERMERCADO|MERCADO|PADARIA/i.test(desc) ? 'Alimentação' : 'Geral'));
          var highConf = /SALARIO|SUPERMERCADO|IFOOD|UBER/i.test(desc);
          parsed.push({
            fingerprint: 'demo-pdf-' + Date.now() + '-' + idx,
            date: isoDate,
            description: desc,
            amount: amount,
            type: isIncome ? 'INCOME' : 'EXPENSE',
            suggested_category_name: suggestedName,
            confidence_score: highConf ? 0.91 : 0.72,
            needs_review: !highConf,
            selected: true
          });
        });

        return parsed;
      }

      var pdfFileInputEl = document.getElementById('pdf-file-input');
      var pdfFileStatusEl = document.getElementById('pdf-file-status');
      if (pdfFileInputEl && pdfFileStatusEl) {
        pdfFileInputEl.addEventListener('change', function () {
          var file = pdfFileInputEl.files && pdfFileInputEl.files[0];
          if (!file) {
            pdfFileStatusEl.textContent = 'Nenhum arquivo selecionado (máximo 5 MB).';
            return;
          }
          var sizeKb = Math.max(1, Math.round(file.size / 1024));
          if (file.size > MAX_PDF_UPLOAD_BYTES) {
            pdfFileStatusEl.textContent = 'Arquivo "' + file.name + '" excede 5 MB (' + sizeKb + ' KB). Selecione um arquivo menor.';
            showToast('O arquivo PDF excede o limite de 5 MB.', 'error');
            return;
          }
          pdfFileStatusEl.textContent = 'Arquivo selecionado: ' + file.name + ' (' + sizeKb + ' KB)';
        });
      }

      var pdfDemoSampleBtn = document.getElementById('pdf-demo-sample-btn');
      if (pdfDemoSampleBtn) {
        pdfDemoSampleBtn.addEventListener('click', function () {
          var rawTextArea = document.getElementById('pdf-raw-text-input');
          var rawTextToggle = document.querySelector('[data-testid="pdf-manual-text-toggle"]');
          var yearInput = document.getElementById('pdf-reference-year');
          var refYear = yearInput ? Number(yearInput.value) || 2026 : 2026;

          if (rawTextArea) {
            rawTextArea.value = SAMPLE_EXTRACTED_RAW_TEXT;
          }
          if (rawTextToggle) {
            rawTextToggle.open = true;
          }

          if (state.isDemo || !state.token) {
            state.pdfImport.transactions = parseDemoStatementLines(SAMPLE_EXTRACTED_RAW_TEXT, refYear);
            renderPdfReconcileSection();
            showToast('Extrato de exemplo carregado para conciliação!');
          } else {
            showToast('Texto de exemplo preenchido! Clique em "Extrair transações do PDF" para processar via API.');
          }
        });
      }

      var pdfReconcileListEl = document.querySelector('[data-testid="pdf-reconcile-list"]');
      if (pdfReconcileListEl) {
        pdfReconcileListEl.addEventListener('change', function (e) {
          var idxAttr = e.target && e.target.getAttribute('data-row-index');
          if (idxAttr === null) return;
          var idx = Number(idxAttr);
          var rows = state.pdfImport && state.pdfImport.transactions;
          if (!Array.isArray(rows) || !rows[idx]) return;

          if (e.target.classList.contains('pdf-row-checkbox')) {
            rows[idx].selected = Boolean(e.target.checked);
            updatePdfSelectionCounter();
          } else if (e.target.classList.contains('pdf-category-select')) {
            rows[idx].category_id = e.target.value || null;
            rows[idx]._categoryExplicit = true;
          }
        });

        pdfReconcileListEl.addEventListener('input', function (e) {
          if (!e.target || !e.target.classList.contains('pdf-desc-input')) return;
          var idx = Number(e.target.getAttribute('data-row-index'));
          var rows = state.pdfImport && state.pdfImport.transactions;
          if (Array.isArray(rows) && rows[idx]) {
            rows[idx].description = e.target.value;
          }
        });
      }

      var pdfUploadForm = document.getElementById('pdf-upload-form');
      if (pdfUploadForm) {
        pdfUploadForm.addEventListener('submit', async function (e) {
          e.preventDefault();
          if (state.pdfImport.isParsing) return;

          var file = pdfFileInputEl && pdfFileInputEl.files && pdfFileInputEl.files[0];
          var docTypeEl = document.getElementById('pdf-document-type');
          var yearEl = document.getElementById('pdf-reference-year');
          var rawTextEl = document.getElementById('pdf-raw-text-input');
          var parseBtn = document.getElementById('pdf-parse-btn');

          var docType = docTypeEl ? docTypeEl.value : 'AUTO';
          var refYear = yearEl && yearEl.value ? Number(yearEl.value) : new Date().getFullYear();
          var rawText = rawTextEl && rawTextEl.value ? rawTextEl.value.trim() : '';

          if (!file && !rawText) {
            showToast('Selecione um arquivo PDF ou cole as linhas do extrato.', 'error');
            return;
          }

          state.pdfImport.isParsing = true;
          if (parseBtn) {
            parseBtn.disabled = true;
            parseBtn.textContent = 'Extraindo transações...';
          }

          try {
            if (!state.isDemo && state.token) {
              var pdfBase64 = file ? await readPdfFileAsBase64(file) : '';
              var parsePayload = {
                document_type: docType,
                reference_year: refYear
              };
              if (pdfBase64) parsePayload.pdf_base64 = pdfBase64;
              if (rawText) parsePayload.raw_text = rawText;
              if (file && file.name) parsePayload.file_name = file.name.slice(0, 120);

              var parseRes = await fetch('/api/transactions/parse-pdf', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                  'Authorization': 'Bearer ' + state.token
                },
                body: JSON.stringify(parsePayload)
              });

              if (parseRes.status === 401) {
                handleLogout('expired');
                return;
              }

              var parseBody = await parseRes.json().catch(function () { return {}; });
              if (!parseRes.ok || parseBody.status === 'error') {
                showToast(parseBody.message || 'Falha ao processar o PDF enviado.', 'error');
                return;
              }

              var extractedData = parseBody.data || {};
              var apiRows = Array.isArray(extractedData.transactions) ? extractedData.transactions : [];
              state.pdfImport.fileName = extractedData.file_name || (file && file.name) || 'extrato.pdf';
              state.pdfImport.documentType = extractedData.document_type || docType;
              state.pdfImport.transactions = apiRows.map(function (tx, i) {
                return Object.assign({}, tx, {
                  fingerprint: tx.fingerprint || ('api-pdf-' + Date.now() + '-' + i),
                  category_id: resolvePdfRowCategoryId(tx) || null,
                  selected: true
                });
              });

              renderPdfReconcileSection();
              if (state.pdfImport.transactions.length === 0) {
                showToast('Nenhuma linha transacional encontrada no PDF. Tente colar o texto manualmente.', 'error');
              } else {
                showToast(state.pdfImport.transactions.length + ' transações extraídas para conciliação!');
              }
            } else {
              var demoRows = rawText ? parseDemoStatementLines(rawText, refYear) : parseDemoStatementLines(SAMPLE_EXTRACTED_RAW_TEXT, refYear);
              state.pdfImport.fileName = (file && file.name) || 'demo-extrato.pdf';
              state.pdfImport.documentType = docType;
              state.pdfImport.transactions = demoRows;
              renderPdfReconcileSection();
              showToast('Modo Demo: ' + demoRows.length + ' transações prontas para conciliação!');
            }
          } catch (err) {
            showToast((err && err.message) || 'Erro ao ler ou processar o arquivo PDF.', 'error');
          } finally {
            state.pdfImport.isParsing = false;
            if (parseBtn) {
              parseBtn.disabled = false;
              parseBtn.textContent = 'Extrair transações do PDF';
            }
          }
        });
      }

      var pdfBatchConfirmBtn = document.querySelector('[data-testid="pdf-batch-confirm-btn"]');
      if (pdfBatchConfirmBtn) {
        pdfBatchConfirmBtn.addEventListener('click', async function () {
          if (state.pdfImport.isSubmitting) return;
          var rows = (state.pdfImport && Array.isArray(state.pdfImport.transactions))
            ? state.pdfImport.transactions
            : [];
          var selectedRows = rows.filter(function (tx) { return tx.selected !== false; });

          if (selectedRows.length === 0) {
            showToast('Selecione ao menos uma transação para importação em lote.', 'error');
            return;
          }

          var batchItems = selectedRows.map(function (tx) {
            var rawCatId = tx.category_id ? String(tx.category_id).trim() : '';
            var validCategoryId = rawCatId && PDF_UUID_REGEX.test(rawCatId) ? rawCatId : null;
            return {
              amount: Number((Number(tx.amount) || 0).toFixed(2)),
              date: String(tx.date || '').trim(),
              category_id: validCategoryId,
              description: tx.description ? String(tx.description).trim().slice(0, 255) : null,
              is_automated: true
            };
          });

          state.pdfImport.isSubmitting = true;
          pdfBatchConfirmBtn.disabled = true;
          pdfBatchConfirmBtn.textContent = 'Importando lote...';

          try {
            if (!state.isDemo && state.token) {
              var batchRes = await fetch('/api/transactions/batch', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                  'Authorization': 'Bearer ' + state.token
                },
                body: JSON.stringify({ transactions: batchItems })
              });

              if (batchRes.status === 401) {
                handleLogout('expired');
                return;
              }

              var batchBody = await batchRes.json().catch(function () { return {}; });
              if (!batchRes.ok || batchBody.status === 'error') {
                showToast(batchBody.message || 'Erro ao confirmar importação em lote na API.', 'error');
                return;
              }

              var createdList = Array.isArray(batchBody.data) ? batchBody.data : [];
              var normalizedCreated = createdList.map(function (created, idx) {
                var originTx = selectedRows[idx] || {};
                var matchedCat = created.category || created.categories ||
                  state.categories.find(function (c) { return c.id === created.category_id; }) ||
                  { name: originTx.suggested_category_name || 'Geral', type: originTx.type || 'EXPENSE' };
                return Object.assign({}, created, {
                  amount: Number(created.amount) || 0,
                  category: matchedCat,
                  categories: matchedCat
                });
              });

              state.transactions = normalizedCreated.concat(state.transactions);
              state.pdfImport.transactions = [];
              recalculateAndRender({ rebuildLists: true });
              showToast(normalizedCreated.length + ' transações importadas com sucesso!');
            } else {
              var demoCreated = selectedRows.map(function (tx, idx) {
                var matchedCat = state.categories.find(function (c) { return c.id === tx.category_id; }) ||
                  { name: tx.suggested_category_name || 'Geral', type: tx.type || 'EXPENSE' };
                return {
                  id: 'tx-pdf-' + Date.now() + '-' + idx,
                  amount: Number((Number(tx.amount) || 0).toFixed(2)),
                  date: tx.date,
                  description: tx.description || 'Importado via PDF',
                  category_id: matchedCat.id || null,
                  category: matchedCat,
                  categories: matchedCat,
                  is_automated: true
                };
              });

              state.transactions = demoCreated.concat(state.transactions);
              state.pdfImport.transactions = [];
              recalculateAndRender({ rebuildLists: true });
              showToast(demoCreated.length + ' transações importadas no Modo Demo!');
            }
          } catch (err) {
            showToast('Falha de conexão ao importar lote de transações.', 'error');
          } finally {
            state.pdfImport.isSubmitting = false;
            pdfBatchConfirmBtn.textContent = 'Confirmar importação em lote';
            updatePdfSelectionCounter();
          }
        });
      }

      // Carrega automaticamente os dados reais do Supabase se a sessão for autenticada
      if (!state.isDemo && state.token) {
        recalculateAndRender({ rebuildLists: true });
        syncFromSupabaseApi({ refreshPortfolio: false, silent: true });
      }
    })();
  </script>
</body>
</html>`;
}

module.exports = {
  renderAppPage
};
