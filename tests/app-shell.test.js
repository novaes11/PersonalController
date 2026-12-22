const vm = require('vm');
const {
  PRIMARY_NAV_ITEMS,
  EXPERIMENTAL_NAV_ITEMS,
  ALL_NAV_ITEMS,
  THEME_STORAGE_KEY,
  SUN_ICON_SVG,
  MOON_ICON_SVG,
  getThemeToggleMeta,
  renderAppShellMarkup,
  createAppShellElement,
  createAppShellController
} = require('../src/frontend/components/AppShell');
const { renderAppPage } = require('../src/frontend/pages/renderAppPage');
const { renderLandingPage } = require('../src/frontend/pages/renderLandingPage');

function extractLastScript(html) {
  const openMarker = '<script>';
  const closeMarker = '</script>';
  const scriptStart = html.lastIndexOf(openMarker);
  const scriptEnd = html.lastIndexOf(closeMarker);
  if (scriptStart === -1 || scriptEnd <= scriptStart) {
    throw new Error('Bloco <script> não encontrado');
  }
  return html.slice(scriptStart + openMarker.length, scriptEnd);
}

describe('E05.T02 & UI-02 — App Shell Responsivo e Alternador Global Dark/Light Mode', () => {
  test('1. Define as 4 seções principais e a seção experimental com ícones SVG inline acessíveis (aria-hidden="true")', () => {
    expect(PRIMARY_NAV_ITEMS).toHaveLength(4);
    expect(PRIMARY_NAV_ITEMS.map(item => item.id)).toEqual([
      'overview',
      'cashflow',
      'portfolio',
      'settings'
    ]);
    expect(EXPERIMENTAL_NAV_ITEMS).toHaveLength(1);
    expect(EXPERIMENTAL_NAV_ITEMS[0].id).toBe('inbox');

    for (const item of ALL_NAV_ITEMS) {
      expect(item.iconSvg).toContain('<svg');
      expect(item.iconSvg).toContain('aria-hidden="true"');
    }
  });

  test('2. Renderiza estrutura Mobile-First (flex-col -> md:flex-row), Bottom Nav fixa com botão + Nova Transação (>= 48px) e padding inferior seguro (pb-24 pb-safe-bottom)', () => {
    const html = renderAppShellMarkup({
      activeTab: 'overview',
      theme: 'dark',
      user: { email: 'joao@personalcontroller.app' },
      contentHtml: '<section id="dashboard-view">Conteúdo Principal</section>'
    });

    // Estrutura Mobile-First (flex-col no mobile, md:flex-row no desktop)
    expect(html).toContain('data-testid="app-shell"');
    expect(html).toContain('flex flex-col md:flex-row');

    // Top Header enxuto no mobile
    expect(html).toContain('data-testid="mobile-top-header"');
    expect(html).toContain('joao@personalcontroller.app');

    // Bottom Navigation Bar fixa no mobile (h-16 md:hidden)
    expect(html).toContain('data-testid="mobile-bottom-nav"');
    expect(html).toContain('fixed bottom-0 inset-x-0 z-40 h-16 md:hidden');

    // Botão central de ação rápida (+ Nova Transação) com touch target >= 48px
    expect(html).toContain('data-testid="quick-new-transaction-btn"');
    expect(html).toContain('min-height: 48px; min-width: 48px;');

    // Container principal com pb-24 e pb-safe-bottom para não esconder cards atrás da Bottom Bar
    expect(html).toContain('data-testid="app-shell-main"');
    expect(html).toContain('pb-24 pb-safe-bottom md:pb-8');
    expect(html).toContain('<section id="dashboard-view">Conteúdo Principal</section>');
  });

  test('3. Renderiza Sidebar Lateral para Tablet/Desktop (hidden md:flex md:w-64) com divisor visual da Área Experimental', () => {
    const html = renderAppShellMarkup({ activeTab: 'portfolio' });

    expect(html).toContain('data-testid="desktop-sidebar"');
    expect(html).toContain('hidden md:flex md:w-64 md:flex-col');
    expect(html).toContain('data-testid="experimental-divider"');
    expect(html).toContain('Área Experimental');
    expect(html).toContain('Inbox / Produtividade');

    // Verifica aria-current="page" apenas na aba ativa (portfolio)
    expect(html).toMatch(/data-testid="sidebar-tab-portfolio"[\s\S]*?aria-current="page"/);
    expect(html).toMatch(/data-testid="bottom-nav-tab-portfolio"[\s\S]*?aria-current="page"/);
    expect(html).toMatch(/data-testid="sidebar-tab-overview"[\s\S]*?aria-current="false"/);
  });

  test('4. Controlador gerencia troca de abas, navegação por teclado (Enter, Space, Setas), ação rápida e alternância de tema', async () => {
    const onTabChange = jest.fn();
    const onQuickAction = jest.fn();
    const onRefresh = jest.fn().mockResolvedValue(true);
    const onThemeChange = jest.fn();

    const controller = createAppShellController({
      initialTab: 'overview',
      initialTheme: 'dark',
      user: { isDemo: true },
      onTabChange,
      onQuickAction,
      onRefresh,
      onThemeChange
    });

    expect(controller.getState().activeTab).toBe('overview');

    // Troca de aba direta
    controller.selectTab('cashflow');
    expect(controller.getState().activeTab).toBe('cashflow');
    expect(onTabChange).toHaveBeenCalledWith('cashflow', expect.objectContaining({ activeTab: 'cashflow' }));

    // Navegação por teclado com Enter e ArrowRight / ArrowLeft
    const preventDefault = jest.fn();
    controller.handleKeyDown({ key: 'Enter', preventDefault }, 'portfolio');
    expect(preventDefault).toHaveBeenCalled();
    expect(controller.getState().activeTab).toBe('portfolio');

    controller.handleKeyDown({ key: 'ArrowRight', preventDefault });
    expect(controller.getState().activeTab).toBe('settings');

    controller.handleKeyDown({ key: 'ArrowRight', preventDefault });
    expect(controller.getState().activeTab).toBe('inbox');

    controller.handleKeyDown({ key: 'ArrowLeft', preventDefault });
    expect(controller.getState().activeTab).toBe('settings');

    // Ação rápida (+ Nova Transação)
    controller.triggerQuickAction();
    expect(controller.getState().isQuickActionOpen).toBe(true);
    expect(onQuickAction).toHaveBeenCalledTimes(1);
    controller.closeQuickAction();
    expect(controller.getState().isQuickActionOpen).toBe(false);

    // Alternância de tema (dark -> light)
    const nextTheme = controller.toggleTheme();
    expect(nextTheme).toBe('light');
    expect(onThemeChange).toHaveBeenCalledWith('light', expect.objectContaining({ theme: 'light' }));

    // Refresh assíncrono
    await controller.triggerRefresh();
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(controller.getState().isRefreshing).toBe(false);

    const markup = controller.getMarkup('<p>Teste</p>');
    expect(markup).toContain('Modo Demonstração');
    expect(markup).toContain('data-theme="light"');
  });

  test('5. Cria árvore de elementos React isomórfica via createAppShellElement com todos os toggles globais de tema (UI-02)', () => {
    const mockReact = {
      createElement: (type, props, ...children) => ({ type, props, children })
    };
    const onSelectTab = jest.fn();
    const onQuickAction = jest.fn();
    const onToggleTheme = jest.fn();

    const tree = createAppShellElement(mockReact, {
      activeTab: 'cashflow',
      theme: 'dark',
      onSelectTab,
      onQuickAction,
      onToggleTheme
    });

    expect(tree.type).toBe('div');
    expect(tree.props['data-testid']).toBe('app-shell');
    expect(tree.props['data-active-tab']).toBe('cashflow');

    const foundToggles = [];
    function walk(node) {
      if (!node || typeof node !== 'object') return;
      if (node.props && node.props['data-theme-toggle'] === 'global') {
        foundToggles.push(node);
      }
      if (Array.isArray(node.children)) {
        node.children.forEach(walk);
      }
    }
    walk(tree);

    expect(foundToggles.map(n => n.props['data-testid'])).toEqual([
      'theme-toggle-btn',
      'sidebar-theme-toggle-btn',
      'desktop-header-theme-toggle-btn'
    ]);

    for (const toggleBtn of foundToggles) {
      expect(toggleBtn.props['aria-label']).toBe('Alternar tema');
      expect(toggleBtn.props['aria-pressed']).toBe('false');
      expect(toggleBtn.props.style).toEqual({ minHeight: '44px', minWidth: '44px' });
      toggleBtn.props.onClick();
    }
    expect(onToggleTheme).toHaveBeenCalledTimes(3);
  });

  test('6. UI-02: Alternador global Sol/Lua renderiza em todas as barras (Mobile Header, Sidebar Desktop e Header Desktop) com touch targets >= 44px e ARIA', () => {
    const darkHtml = renderAppShellMarkup({ activeTab: 'overview', theme: 'dark' });
    expect(darkHtml).toContain('data-testid="theme-toggle-btn"');
    expect(darkHtml).toContain('data-testid="sidebar-theme-toggle-btn"');
    expect(darkHtml).toContain('data-testid="desktop-header-theme-toggle-btn"');
    expect(darkHtml).toContain('data-theme-toggle="global"');
    expect(darkHtml).toContain('aria-label="Alternar tema"');
    expect(darkHtml).toContain('aria-pressed="false"');
    expect(darkHtml).toContain('data-theme-icon-name="sun"');
    expect(darkHtml).toContain(SUN_ICON_SVG);

    const lightHtml = renderAppShellMarkup({ activeTab: 'portfolio', theme: 'light' });
    expect(lightHtml).toContain('data-theme="light"');
    expect(lightHtml).toContain('aria-pressed="true"');
    expect(lightHtml).toContain('data-theme-icon-name="moon"');
    expect(lightHtml).toContain(MOON_ICON_SVG);
    expect(getThemeToggleMeta('light')).toMatchObject({
      normalizedTheme: 'light',
      ariaPressed: 'true',
      shortLabel: 'Escuro'
    });
    expect(getThemeToggleMeta('dark')).toMatchObject({
      normalizedTheme: 'dark',
      ariaPressed: 'false',
      shortLabel: 'Claro'
    });
  });

  test('7. UI-02: createAppShellController persiste e restaura preferência de tema no localStorage entre sessões', () => {
    const store = new Map();
    const mockStorage = {
      getItem: jest.fn(k => (store.has(k) ? store.get(k) : null)),
      setItem: jest.fn((k, v) => store.set(k, String(v)))
    };

    const controller1 = createAppShellController({ storage: mockStorage });
    expect(controller1.getState().theme).toBe('dark');

    controller1.toggleTheme();
    expect(controller1.getState().theme).toBe('light');
    expect(mockStorage.setItem).toHaveBeenCalledWith(THEME_STORAGE_KEY, 'light');

    // Nova sessão (recarregamento) restaura tema salvo automaticamente
    const controller2 = createAppShellController({ storage: mockStorage });
    expect(controller2.getState().theme).toBe('light');
    expect(controller2.getMarkup()).toContain('data-theme="light"');
    expect(controller2.getMarkup()).toContain('data-theme-icon-name="moon"');

    // Troca explícita volta para escuro e persiste
    controller2.setTheme('dark');
    expect(store.get(THEME_STORAGE_KEY)).toBe('dark');
    expect(controller2.restoreTheme()).toBe('dark');
  });

  test('8. UI-02: Runtime de renderAppPage sincroniza <html data-theme>, localStorage, ícones Sol/Lua globais e cartões de Configurações instantaneamente', () => {
    const html = renderAppPage({ activeTab: 'overview', theme: 'dark' });

    // Script anti-FOUC no <head> + seletores globais presentes
    expect(html).toContain("localStorage.getItem('pc_theme')");
    expect(html).toContain('data-testid="desktop-header-theme-toggle-btn"');
    expect(html).toContain('GLOBAL_THEME_TOGGLE_SELECTOR');

    // Executa o runtime compilado em um DOM/localStorage simulado
    const runtimeScript = extractLastScript(html);
    const storageMap = new Map();

    function makeMockElement(attrs = {}) {
      const listeners = {};
      const attrMap = { ...attrs };
      const classes = new Set();
      return {
        attrs: attrMap,
        listeners,
        innerHTML: '',
        textContent: '',
        value: '',
        style: {},
        classList: {
          add: (...c) => c.forEach(x => classes.add(x)),
          remove: (...c) => c.forEach(x => classes.delete(x)),
          toggle: (c, force) => {
            if (force === undefined) {
              if (classes.has(c)) classes.delete(c);
              else classes.add(c);
            } else if (force) {
              classes.add(c);
            } else {
              classes.delete(c);
            }
          },
          contains: c => classes.has(c)
        },
        setAttribute(k, v) { attrMap[k] = String(v); },
        getAttribute(k) { return attrMap[k] ?? null; },
        addEventListener(ev, fn) {
          listeners[ev] = listeners[ev] || [];
          listeners[ev].push(fn);
        },
        click() {
          (listeners.click || []).forEach(fn => fn({ preventDefault: () => {} }));
        },
        querySelector(sel) {
          if (sel === '[data-theme-icon]') return this._iconChild || null;
          if (sel === '[data-theme-label]') return this._labelChild || null;
          return null;
        },
        appendChild() {},
        remove() {}
      };
    }

    const htmlRoot = makeMockElement({ 'data-theme': 'dark' });
    const appShellEl = makeMockElement({ 'data-testid': 'app-shell', 'data-theme': 'dark' });
    const themeMetaEl = makeMockElement({ name: 'theme-color', content: '#0F172A' });
    const toastContainer = makeMockElement({ id: 'pc-toast-container' });

    function makeToggleBtn(testId, withLabel = false) {
      const btn = makeMockElement({ 'data-testid': testId, 'data-theme-toggle': 'global' });
      btn._iconChild = makeMockElement({ 'data-theme-icon': 'true' });
      if (withLabel) btn._labelChild = makeMockElement({ 'data-theme-label': 'true' });
      return btn;
    }

    const mobileToggle = makeToggleBtn('theme-toggle-btn');
    const sidebarToggle = makeToggleBtn('sidebar-theme-toggle-btn');
    const desktopHeaderToggle = makeToggleBtn('desktop-header-theme-toggle-btn', true);
    const settingsDarkCard = makeMockElement({ 'data-theme-select': 'dark' });
    const settingsLightCard = makeMockElement({ 'data-theme-select': 'light' });

    const sandbox = {
      console,
      setTimeout: () => 0,
      clearTimeout: () => {},
      localStorage: {
        getItem: k => (storageMap.has(k) ? storageMap.get(k) : null),
        setItem: (k, v) => storageMap.set(k, String(v)),
        removeItem: k => storageMap.delete(k)
      },
      sessionStorage: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
      },
      window: {
        location: { pathname: '/dashboard', search: '', href: '/dashboard' },
        history: { replaceState: () => {}, pushState: () => {} }
      },
      history: { replaceState: () => {}, pushState: () => {} },
      document: {
        documentElement: htmlRoot,
        getElementById: id => (id === 'pc-toast-container' ? toastContainer : null),
        createElement: () => makeMockElement(),
        querySelector: sel => {
          if (sel === '[data-testid="app-shell"]') return appShellEl;
          if (sel === 'meta[name="theme-color"]') return themeMetaEl;
          return null;
        },
        querySelectorAll: sel => {
          if (sel.includes('data-theme-toggle="global"')) {
            return [mobileToggle, sidebarToggle, desktopHeaderToggle];
          }
          if (sel === '[data-theme-select]') {
            return [settingsDarkCard, settingsLightCard];
          }
          return [];
        },
        addEventListener: () => {}
      }
    };

    vm.runInNewContext(runtimeScript, sandbox);

    // Estado inicial: dark, Sol exibido nos 3 botões globais
    expect(htmlRoot.getAttribute('data-theme')).toBe('dark');
    expect(htmlRoot.classList.contains('dark')).toBe(true);
    expect(desktopHeaderToggle._iconChild.innerHTML).toContain('data-theme-icon-name="sun"');
    expect(desktopHeaderToggle._labelChild.textContent).toBe('Claro');
    expect(settingsDarkCard.getAttribute('aria-checked')).toBe('true');
    expect(settingsLightCard.getAttribute('aria-checked')).toBe('false');

    // Clique no alternador global do Header Desktop -> muda tudo para Light instantaneamente
    desktopHeaderToggle.click();

    expect(htmlRoot.getAttribute('data-theme')).toBe('light');
    expect(htmlRoot.classList.contains('dark')).toBe(false);
    expect(appShellEl.getAttribute('data-theme')).toBe('light');
    expect(themeMetaEl.getAttribute('content')).toBe('#F8FAFC');
    expect(storageMap.get('pc_theme')).toBe('light');
    expect(mobileToggle.getAttribute('aria-pressed')).toBe('true');
    expect(sidebarToggle.getAttribute('aria-pressed')).toBe('true');
    expect(desktopHeaderToggle.getAttribute('aria-pressed')).toBe('true');
    expect(mobileToggle._iconChild.innerHTML).toContain('data-theme-icon-name="moon"');
    expect(sidebarToggle._iconChild.innerHTML).toContain('data-theme-icon-name="moon"');
    expect(desktopHeaderToggle._labelChild.textContent).toBe('Escuro');
    expect(settingsLightCard.getAttribute('aria-checked')).toBe('true');
    expect(settingsDarkCard.getAttribute('aria-checked')).toBe('false');

    // Clique no cartão de Configurações (Dark) -> sincroniza de volta todos os botões do App Shell
    settingsDarkCard.click();

    expect(htmlRoot.getAttribute('data-theme')).toBe('dark');
    expect(storageMap.get('pc_theme')).toBe('dark');
    expect(mobileToggle.getAttribute('aria-pressed')).toBe('false');
    expect(sidebarToggle._iconChild.innerHTML).toContain('data-theme-icon-name="sun"');
    expect(desktopHeaderToggle._labelChild.textContent).toBe('Claro');
    expect(settingsDarkCard.getAttribute('aria-checked')).toBe('true');
  });

  test('9. UI-02: renderLandingPage expõe alternador global de tema acessível (>= 44px), paridade Light Mode e script compilável', () => {
    const html = renderLandingPage({ mode: 'login', theme: 'dark' });

    expect(html).toContain('data-testid="landing-theme-toggle-btn"');
    expect(html).toContain('data-theme-toggle="global"');
    expect(html).toContain('aria-label="Alternar tema"');
    expect(html).toContain('min-height: 44px; min-width: 44px;');
    expect(html).toContain('[data-theme="light"] .bg-slate-900');

    const landingScript = extractLastScript(html);
    expect(() => new vm.Script(landingScript)).not.toThrow();
    expect(landingScript).toContain("localStorage.setItem(THEME_STORAGE_KEY");
  });
});
