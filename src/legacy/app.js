(function () {
      'use strict';

      // Public assets are copied to the build root by Vite. Using its base URL
      // keeps modal images working on both a custom domain and a GitHub Pages
      // project path (for example, /CV/).
      const assetUrl = (filename) => `${import.meta.env.BASE_URL}assets/${filename}`;
 
      /* =========================================
         1. VIEW SWITCHER (FADE-IN, NO SCROLLING) & MOBILE MENU
      ========================================= */
      const mobileMenuBtn = document.getElementById('mobileMenuBtn');
      const mobileDrawer = document.getElementById('mobileDrawer');
      const mobileNavItems = document.querySelectorAll('.mobile-nav-item');
      const viewPanels = document.querySelectorAll('.view-panel');
      const navLinks = document.querySelectorAll('.nav-links .nav-link');
      const validViews = new Set(Array.from(viewPanels).map((p) => p.dataset.view));
 
      function setDrawer(open) {
        mobileDrawer.classList.toggle('is-open', open);
        mobileMenuBtn.setAttribute('aria-expanded', String(open));
        mobileDrawer.setAttribute('aria-hidden', String(!open));
        document.body.style.overflow = open ? 'hidden' : '';
      }
 
      mobileMenuBtn.addEventListener('click', () => {
        const isOpen = mobileDrawer.classList.contains('is-open');
        setDrawer(!isOpen);
      });
 
      function switchView(viewId, updateHash = true) {
        const target = validViews.has(viewId) ? viewId : 'home';
 
        viewPanels.forEach((panel) => {
          const isMatch = panel.dataset.view === target;
          if (isMatch) {
            // Re-trigger fade-in cleanly
            panel.classList.remove('is-active');
            void panel.offsetWidth;
            panel.classList.add('is-active');
          } else {
            panel.classList.remove('is-active');
          }
        });
 
        navLinks.forEach((link) => {
          const linkTarget = (link.getAttribute('href') || '').replace('#', '') || 'home';
          link.classList.toggle('is-active', linkTarget === target);
        });
 
        mobileNavItems.forEach((item) => {
          const itemTarget = (item.getAttribute('href') || '').replace('#', '') || 'home';
          item.classList.toggle('is-active', itemTarget === target);
        });
 
        if (updateHash) {
          const nextHash = target === 'home' ? '#home' : `#${target}`;
          if (window.location.hash !== nextHash) {
            history.pushState(null, '', nextHash);
          }
        }
 
        setDrawer(false);
        window.scrollTo(0, 0);
        // Tell the 3D layer (src/animation/scroll.js) which view is showing.
        document.dispatchEvent(new CustomEvent('cv:viewchange', { detail: { view: target } }));
      }
 
      document.addEventListener('click', (e) => {
        const trigger = e.target.closest('a[href^="#"], [data-go-view]');
        if (!trigger) return;
        const rawTarget = trigger.dataset.goView || (trigger.getAttribute('href') || '').replace('#', '');
        const viewId = rawTarget === 'top' || rawTarget === '' ? 'home' : rawTarget;
        if (validViews.has(viewId)) {
          e.preventDefault();
          switchView(viewId, true);
        }
      });
 
      window.addEventListener('hashchange', () => {
        const hashView = window.location.hash.replace('#', '');
        const viewId = hashView === 'top' || hashView === '' ? 'home' : hashView;
        switchView(viewId, false);
      });
 
      const initialHash = window.location.hash.replace('#', '');
      const initialView = initialHash === 'top' || initialHash === '' ? 'home' : initialHash;
      switchView(validViews.has(initialView) ? initialView : 'home', false);
 
      /* =========================================
         2. PROJECT CASE STUDY MODAL
      ========================================= */
      const caseStudies = {
        pulse: {
          title: 'PulseBoard — Distributed Health & Latency Monitor',
          image: assetUrl('project-pulse.png'),
          role: 'Lead Full-Stack Engineer · 2025',
          problem:
            'Engineering teams running 20+ Go and Node microservices lacked lightweight real-time visibility into p95/p99 tail-latency regressions during deployments without paying for heavy enterprise APM agents.',
          architecture:
            'Built a concurrent Go telemetry collector that aggregates health pings over gRPC, computes sliding-window percentiles in memory, persists 1-minute rollups to PostgreSQL, and pushes live diffs over WebSockets to a React + Canvas dashboard.',
          outcome:
            'Sub-200ms end-to-end dashboard update latency at 5,000 events/sec with zero dropped WebSocket frames under simulated packet loss.'
        },
        ledger: {
          title: 'LedgerFlow — Double-Entry Expense & Reconciliation',
          image: assetUrl('project-ledger.png'),
          role: 'Creator & Architect · 2024',
          problem:
            'Independent contractors frequently lose hours reconciling multi-bank CSV exports against tax categories, often introducing silent rounding or duplicate-entry bugs in spreadsheets.',
          architecture:
            'Designed an immutable double-entry ledger schema in PostgreSQL via Prisma using integer-cent arithmetic. Implemented a deterministic CSV parser with SHA-256 row fingerprinting for idempotent bank statement imports in Next.js and TypeScript.',
          outcome:
            'Eliminated duplicate transaction imports and reduced monthly reconciliation time from ~3 hours to under 4 minutes across 1,200+ test ledger entries.'
        },
        query: {
          title: 'QueryForge — SQL Playground & Schema Visualizer',
          image: assetUrl('project-query.png'),
          role: 'Full-Stack Developer · 2024',
          problem:
            'Debugging complex multi-join queries and reading raw EXPLAIN ANALYZE output slows down backend onboarding and query optimization reviews.',
          architecture:
            'Created a split-pane TypeScript SQL editor backed by FastAPI and ephemeral Dockerized PostgreSQL containers. Execution plans are parsed into interactive cost-weighted trees and cached in Redis for instant side-by-side query comparison.',
          outcome:
            'Enabled instant visual identification of sequential scans and missing composite indexes across sample schemas with <120ms plan-tree rendering.'
        }
      };
 
      const modal = document.getElementById('caseStudyModal');
      const modalTitle = document.getElementById('modalTitle');
      const modalBody = document.getElementById('modalBody');
      const modalCloseBtn = document.getElementById('modalCloseBtn');
 
      function openCaseStudy(key) {
        const data = caseStudies[key];
        if (!data) return;
        modalTitle.textContent = data.title;
        modalBody.innerHTML = `
          <img src="${data.image}" alt="${data.title}" class="modal-shot" />
          <div style="font-family: var(--font-mono); font-size: 12px; color: var(--ink-muted);">${data.role}</div>
          <div>
            <div class="modal-section-label">Problem</div>
            <p class="modal-text">${data.problem}</p>
          </div>
          <div>
            <div class="modal-section-label">Architecture &amp; Engineering</div>
            <p class="modal-text">${data.architecture}</p>
          </div>
          <div>
            <div class="modal-section-label">Outcome</div>
            <p class="modal-text">${data.outcome}</p>
          </div>
        `;
        modal.classList.add('is-open');
        modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        modalCloseBtn.focus();
      }
 
      function closeCaseStudy() {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      }
 
      document.querySelectorAll('.open-case-study').forEach((btn) => {
        btn.addEventListener('click', () => openCaseStudy(btn.dataset.project));
      });
 
      modalCloseBtn.addEventListener('click', closeCaseStudy);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeCaseStudy();
      });
 
      /* =========================================
         3. TACTILE PRECISION CALCULATOR
      ========================================= */
      const calcExpressionEl = document.getElementById('calcExpression');
      const calcReadoutEl = document.getElementById('calcReadout');
      const calcSciGrid = document.getElementById('calcSciGrid');
      const modeStandardBtn = document.getElementById('modeStandardBtn');
      const modeSciBtn = document.getElementById('modeSciBtn');
      const calcModeLabel = document.getElementById('calcModeLabel');
      const angleToggleBtn = document.getElementById('angleToggle');
      const calcCopyBtn = document.getElementById('calcCopyBtn');
      const tapeListEl = document.getElementById('tapeList');
      const tapeEmptyEl = document.getElementById('tapeEmpty');
      const clearHistoryBtn = document.getElementById('clearHistoryBtn');
 
      const state = {
        tokens: [],       // expression tokens like ['12', '+', '(', '3', '*', '4', ')']
        currentInput: '0',
        justEvaluated: false,
        hasError: false,
        scientific: false,
        angleMode: 'DEG', // 'DEG' or 'RAD'
        history: []
      };
 
      const opSymbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };
 
      function formatNumber(num) {
        if (!Number.isFinite(num)) return 'Error';
        if (Math.abs(num) < 1e-12) num = 0;
        if (Math.abs(num) >= 1e12 || (num !== 0 && Math.abs(num) < 1e-7)) {
          return num.toExponential(6).replace(/\.?0+e/, 'e');
        }
        const rounded = Math.round(num * 1e10) / 1e10;
        return String(rounded);
      }
 
      function buildExpressionString() {
        const parts = state.tokens.map((t) => opSymbols[t] || t);
        if (!state.justEvaluated && state.currentInput !== '' && !state.hasError) {
          // Only append currentInput if last token wasn't a closing paren or pi
          const last = state.tokens[state.tokens.length - 1];
          if (last !== ')' && last !== 'π') {
            parts.push(state.currentInput);
          }
        }
        return parts.join(' ');
      }
 
      function renderDisplay() {
        if (state.hasError) {
          calcReadoutEl.textContent = 'Error';
          calcExpressionEl.textContent = state.tokens.map((t) => opSymbols[t] || t).join(' ') || '\u00A0';
          return;
        }
        calcReadoutEl.textContent = state.currentInput;
        const expr = state.tokens.length > 0
          ? state.tokens.map((t) => opSymbols[t] || t).join(' ')
          : '\u00A0';
        calcExpressionEl.textContent = expr;
      }
 
      function resetAll() {
        state.tokens = [];
        state.currentInput = '0';
        state.justEvaluated = false;
        state.hasError = false;
        renderDisplay();
      }
 
      function inputDigit(digit) {
        if (state.hasError) resetAll();
        if (state.justEvaluated) {
          state.tokens = [];
          state.currentInput = digit;
          state.justEvaluated = false;
          renderDisplay();
          return;
        }
        const last = state.tokens[state.tokens.length - 1];
        if (last === ')' || last === 'π') {
          state.tokens.push('*');
        }
        if (state.currentInput === '0') {
          state.currentInput = digit;
        } else if (state.currentInput.length < 16) {
          state.currentInput += digit;
        }
        renderDisplay();
      }
 
      function inputDecimal() {
        if (state.hasError) resetAll();
        if (state.justEvaluated) {
          state.tokens = [];
          state.currentInput = '0.';
          state.justEvaluated = false;
          renderDisplay();
          return;
        }
        if (!state.currentInput.includes('.')) {
          state.currentInput += '.';
        }
        renderDisplay();
      }
 
      function inputNegate() {
        if (state.hasError) return;
        if (state.currentInput === '0') return;
        if (state.currentInput.startsWith('-')) {
          state.currentInput = state.currentInput.slice(1);
        } else {
          state.currentInput = '-' + state.currentInput;
        }
        renderDisplay();
      }
 
      function inputPercent() {
        if (state.hasError) return;
        const val = parseFloat(state.currentInput);
        if (Number.isNaN(val)) return;
        state.currentInput = formatNumber(val / 100);
        renderDisplay();
      }
 
      function inputBackspace() {
        if (state.hasError) {
          resetAll();
          return;
        }
        if (state.justEvaluated) {
          state.tokens = [];
          state.justEvaluated = false;
        }
        if (state.currentInput.length <= 1 || (state.currentInput.length === 2 && state.currentInput.startsWith('-'))) {
          state.currentInput = '0';
        } else {
          state.currentInput = state.currentInput.slice(0, -1);
        }
        renderDisplay();
      }
 
      function isOperator(tok) {
        return tok === '+' || tok === '-' || tok === '*' || tok === '/';
      }
 
      function inputOperator(op) {
        if (state.hasError) return;
        if (state.justEvaluated) {
          state.tokens = [state.currentInput, op];
          state.currentInput = '0';
          state.justEvaluated = false;
          renderDisplay();
          return;
        }
        const last = state.tokens[state.tokens.length - 1];
        if (last === ')' || last === 'π') {
          state.tokens.push(op);
        } else if (isOperator(last) && state.currentInput === '0') {
          state.tokens[state.tokens.length - 1] = op;
        } else if (last === '(' && state.currentInput === '0') {
          // Ignore operator right after '(' unless negative handled via +/-
          return;
        } else {
          state.tokens.push(state.currentInput, op);
          state.currentInput = '0';
        }
        renderDisplay();
      }
 
      function inputParen(paren) {
        if (state.hasError) resetAll();
        if (state.justEvaluated) {
          state.tokens = [];
          state.justEvaluated = false;
        }
        const last = state.tokens[state.tokens.length - 1];
        if (paren === '(') {
          if (state.currentInput !== '0') {
            state.tokens.push(state.currentInput, '*', '(');
            state.currentInput = '0';
          } else if (last === ')' || last === 'π') {
            state.tokens.push('*', '(');
          } else {
            state.tokens.push('(');
          }
        } else {
          const openCount = state.tokens.filter((t) => t === '(').length;
          const closeCount = state.tokens.filter((t) => t === ')').length;
          if (openCount > closeCount) {
            if (last !== ')' && last !== 'π' && !isOperator(last)) {
              state.tokens.push(state.currentInput);
              state.currentInput = '0';
            } else if (isOperator(last)) {
              state.tokens.push(state.currentInput);
              state.currentInput = '0';
            }
            state.tokens.push(')');
          }
        }
        renderDisplay();
      }
 
      function inputConstant(name) {
        if (state.hasError) resetAll();
        if (state.justEvaluated) {
          state.tokens = [];
          state.justEvaluated = false;
        }
        if (name === 'pi') {
          state.currentInput = formatNumber(Math.PI);
        }
        renderDisplay();
      }
 
      function applyScientific(fn) {
        if (state.hasError) return;
        const val = parseFloat(state.currentInput);
        if (Number.isNaN(val)) return;
 
        const toRad = (deg) => (deg * Math.PI) / 180;
        const angleVal = state.angleMode === 'DEG' ? toRad(val) : val;
        let res;
        let label;
 
        switch (fn) {
          case 'sin':
            res = Math.sin(angleVal);
            label = `sin(${state.currentInput}${state.angleMode === 'DEG' ? '°' : ''})`;
            break;
          case 'cos':
            res = Math.cos(angleVal);
            label = `cos(${state.currentInput}${state.angleMode === 'DEG' ? '°' : ''})`;
            break;
          case 'tan':
            if (state.angleMode === 'DEG' && Math.abs(val % 180) === 90) {
              res = NaN;
            } else {
              res = Math.tan(angleVal);
            }
            label = `tan(${state.currentInput}${state.angleMode === 'DEG' ? '°' : ''})`;
            break;
          case 'sqrt':
            res = val < 0 ? NaN : Math.sqrt(val);
            label = `√(${state.currentInput})`;
            break;
          case 'sq':
            res = val * val;
            label = `(${state.currentInput})²`;
            break;
          case 'ln':
            res = val <= 0 ? NaN : Math.log(val);
            label = `ln(${state.currentInput})`;
            break;
          case 'log':
            res = val <= 0 ? NaN : Math.log10(val);
            label = `log(${state.currentInput})`;
            break;
          default:
            return;
        }
 
        if (!Number.isFinite(res)) {
          state.hasError = true;
          state.tokens = [label];
          renderDisplay();
          return;
        }
 
        const formatted = formatNumber(res);
        if (state.tokens.length === 0) {
          addHistory(label, formatted);
          state.tokens = [label, '='];
          state.currentInput = formatted;
          state.justEvaluated = true;
        } else {
          state.currentInput = formatted;
        }
        renderDisplay();
      }
 
      // Safe Shunting-Yard / RPN evaluator (no eval)
      function evaluateTokens(rawTokens) {
        const precedence = { '+': 1, '-': 1, '*': 2, '/': 2 };
        const output = [];
        const ops = [];
 
        for (const tok of rawTokens) {
          if (!Number.isNaN(Number(tok))) {
            output.push(Number(tok));
          } else if (isOperator(tok)) {
            while (
              ops.length > 0 &&
              isOperator(ops[ops.length - 1]) &&
              precedence[ops[ops.length - 1]] >= precedence[tok]
            ) {
              output.push(ops.pop());
            }
            ops.push(tok);
          } else if (tok === '(') {
            ops.push(tok);
          } else if (tok === ')') {
            while (ops.length > 0 && ops[ops.length - 1] !== '(') {
              output.push(ops.pop());
            }
            if (ops[ops.length - 1] === '(') ops.pop();
          }
        }
        while (ops.length > 0) {
          const top = ops.pop();
          if (top !== '(') output.push(top);
        }
 
        const stack = [];
        for (const item of output) {
          if (typeof item === 'number') {
            stack.push(item);
          } else {
            const b = stack.pop();
            const a = stack.pop();
            if (a === undefined || b === undefined) return NaN;
            if (item === '+') stack.push(a + b);
            else if (item === '-') stack.push(a - b);
            else if (item === '*') stack.push(a * b);
            else if (item === '/') {
              if (b === 0) return NaN;
              stack.push(a / b);
            }
          }
        }
        return stack.length === 1 ? stack[0] : NaN;
      }
 
      function evaluate() {
        if (state.hasError) return;
        if (state.justEvaluated) return;
 
        const evalTokens = [...state.tokens];
        const last = evalTokens[evalTokens.length - 1];
        if (last !== ')') {
          evalTokens.push(state.currentInput);
        }
 
        // Auto-close any unclosed parentheses
        const openCount = evalTokens.filter((t) => t === '(').length;
        const closeCount = evalTokens.filter((t) => t === ')').length;
        for (let i = 0; i < openCount - closeCount; i++) {
          evalTokens.push(')');
        }
 
        const exprLabel = evalTokens.map((t) => opSymbols[t] || t).join(' ');
        const result = evaluateTokens(evalTokens);
 
        if (!Number.isFinite(result)) {
          state.hasError = true;
          state.tokens = evalTokens;
          renderDisplay();
          return;
        }
 
        const formatted = formatNumber(result);
        addHistory(exprLabel, formatted);
        state.tokens = [...evalTokens, '='];
        state.currentInput = formatted;
        state.justEvaluated = true;
        renderDisplay();
      }
 
      function addHistory(expr, result) {
        state.history.unshift({ expr, result });
        if (state.history.length > 30) state.history.pop();
        renderHistory();
      }
 
      function renderHistory() {
        clearHistoryBtn.disabled = state.history.length === 0;
        if (state.history.length === 0) {
          tapeListEl.innerHTML = '';
          tapeListEl.appendChild(tapeEmptyEl);
          return;
        }
        tapeListEl.innerHTML = '';
        state.history.forEach((entry) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'tape-item';
          btn.setAttribute('aria-label', `Reload result ${entry.result} from ${entry.expr}`);
          btn.innerHTML = `
            <span class="tape-item-expr">${entry.expr} =</span>
            <span class="tape-item-res">${entry.result}</span>
          `;
          btn.addEventListener('click', () => {
            state.hasError = false;
            state.tokens = [];
            state.currentInput = entry.result;
            state.justEvaluated = false;
            renderDisplay();
          });
          tapeListEl.appendChild(btn);
        });
      }
 
      clearHistoryBtn.addEventListener('click', () => {
        state.history = [];
        renderHistory();
      });
 
      // Mode & Angle toggles
      function setSciMode(enabled) {
        state.scientific = enabled;
        calcSciGrid.classList.toggle('is-visible', enabled);
        calcSciGrid.setAttribute('aria-hidden', String(!enabled));
        modeStandardBtn.classList.toggle('is-active', !enabled);
        modeStandardBtn.setAttribute('aria-pressed', String(!enabled));
        modeSciBtn.classList.toggle('is-active', enabled);
        modeSciBtn.setAttribute('aria-pressed', String(enabled));
        calcModeLabel.textContent = enabled ? `SCIENTIFIC · ${state.angleMode}` : 'STANDARD';
      }
 
      modeStandardBtn.addEventListener('click', () => setSciMode(false));
      modeSciBtn.addEventListener('click', () => setSciMode(true));
 
      angleToggleBtn.addEventListener('click', () => {
        state.angleMode = state.angleMode === 'DEG' ? 'RAD' : 'DEG';
        angleToggleBtn.textContent = state.angleMode;
        if (state.scientific) {
          calcModeLabel.textContent = `SCIENTIFIC · ${state.angleMode}`;
        }
      });
 
      // Copy result button
      calcCopyBtn.addEventListener('click', async () => {
        const text = calcReadoutEl.textContent;
        try {
          await navigator.clipboard.writeText(text);
          calcCopyBtn.textContent = 'Copied!';
          calcCopyBtn.classList.add('is-copied');
          setTimeout(() => {
            calcCopyBtn.textContent = 'Copy';
            calcCopyBtn.classList.remove('is-copied');
          }, 1500);
        } catch {
          calcCopyBtn.textContent = 'Copied';
        }
      });
 
      // Keypad clicks
      function handleCalcButton(btn) {
        const action = btn.dataset.action;
        const val = btn.dataset.val;
        if (action === 'digit') inputDigit(val);
        else if (action === 'decimal') inputDecimal();
        else if (action === 'op') inputOperator(val);
        else if (action === 'equals') evaluate();
        else if (action === 'clear') resetAll();
        else if (action === 'backspace') inputBackspace();
        else if (action === 'negate') inputNegate();
        else if (action === 'percent') inputPercent();
        else if (action === 'paren') inputParen(val);
        else if (action === 'const') inputConstant(val);
        else if (action === 'sci') applyScientific(val);
      }
 
      document.querySelectorAll('.calc-key').forEach((btn) => {
        btn.addEventListener('click', () => handleCalcButton(btn));
      });
 
      // Keyboard support (global, except when typing in form inputs or modal open)
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('is-open')) {
          closeCaseStudy();
          return;
        }
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || modal.classList.contains('is-open')) {
          return;
        }
 
        let matched = true;
        let selectorKey = e.key;
 
        if (/^[0-9]$/.test(e.key)) {
          inputDigit(e.key);
        } else if (e.key === '.') {
          inputDecimal();
        } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
          inputOperator(e.key);
        } else if (e.key === '%') {
          inputPercent();
        } else if (e.key === '(' || e.key === ')') {
          inputParen(e.key);
        } else if (e.key === 'Enter' || e.key === '=') {
          e.preventDefault();
          evaluate();
          selectorKey = 'Enter';
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          inputBackspace();
        } else if (e.key === 'Escape') {
          resetAll();
        } else {
          matched = false;
        }
 
        if (matched) {
          const btn = document.querySelector(`.calc-key[data-key="${selectorKey}"]`);
          if (btn) {
            btn.classList.add('is-pressed');
            setTimeout(() => btn.classList.remove('is-pressed'), 120);
          }
        }
      });
 
      /* =========================================
         4. ROCK PAPER SCISSORS
      ========================================= */
      const rpsConsole = document.querySelector('.rps-console');
      const rpsButtons = document.querySelectorAll('.rps-move-button');
      const rpsPlayerGlyph = document.getElementById('rpsPlayerGlyph');
      const rpsComputerGlyph = document.getElementById('rpsComputerGlyph');
      const rpsPlayerLabel = document.getElementById('rpsPlayerLabel');
      const rpsComputerLabel = document.getElementById('rpsComputerLabel');
      const rpsVerdict = document.getElementById('rpsVerdict');
      const rpsAnnouncement = document.getElementById('rpsAnnouncement');
      const rpsReset = document.getElementById('rpsReset');
      const rpsScoreElements = {
        player: document.getElementById('rpsPlayerScore'),
        draw: document.getElementById('rpsDrawScore'),
        computer: document.getElementById('rpsComputerScore')
      };
      const rpsMoves = [
        { name: 'rock', label: 'Rock', glyph: '✊' },
        { name: 'paper', label: 'Paper', glyph: '✋' },
        { name: 'scissors', label: 'Scissors', glyph: '✌' }
      ];
      const rpsBeats = {
        rock: 'scissors',
        paper: 'rock',
        scissors: 'paper'
      };
      const rpsScore = { player: 0, draw: 0, computer: 0, rounds: 0 };
 
      function playRpsMove(playerMove) {
        const computerMove = rpsMoves[Math.floor(Math.random() * rpsMoves.length)];
        const outcome = playerMove.name === computerMove.name
          ? 'draw'
          : rpsBeats[playerMove.name] === computerMove.name ? 'win' : 'loss';
        const outcomeCopy = {
          win: 'You win this round.',
          draw: 'This round is a draw.',
          loss: 'The computer wins this round.'
        };
 
        rpsScore.rounds += 1;
        rpsScore[outcome === 'win' ? 'player' : outcome === 'loss' ? 'computer' : 'draw'] += 1;
        rpsPlayerGlyph.textContent = playerMove.glyph;
        rpsComputerGlyph.textContent = computerMove.glyph;
        rpsPlayerLabel.textContent = playerMove.label;
        rpsComputerLabel.textContent = computerMove.label;
        rpsConsole.dataset.result = outcome;
        rpsVerdict.textContent = outcome === 'win' ? 'YOU WIN' : outcome === 'draw' ? 'DRAW' : 'COMPUTER WINS';
        rpsScoreElements.player.textContent = String(rpsScore.player);
        rpsScoreElements.draw.textContent = String(rpsScore.draw);
        rpsScoreElements.computer.textContent = String(rpsScore.computer);
        rpsReset.disabled = false;
        rpsAnnouncement.textContent = `Round ${rpsScore.rounds}: You chose ${playerMove.label}; the computer chose ${computerMove.label}. ${outcomeCopy[outcome]}`;
      }
 
      rpsButtons.forEach((button) => {
        button.addEventListener('click', () => {
          const playerMove = rpsMoves.find((move) => move.name === button.dataset.rpsMove);
          if (playerMove) playRpsMove(playerMove);
        });
      });
 
      rpsReset.addEventListener('click', () => {
        const previousRounds = rpsScore.rounds;
        rpsScore.player = 0;
        rpsScore.draw = 0;
        rpsScore.computer = 0;
        rpsScore.rounds = 0;
        Object.values(rpsScoreElements).forEach((score) => {
          score.textContent = '0';
        });
        rpsPlayerGlyph.textContent = '—';
        rpsComputerGlyph.textContent = '—';
        rpsPlayerLabel.textContent = 'Ready';
        rpsComputerLabel.textContent = 'Waiting';
        rpsVerdict.textContent = 'Make the first move.';
        rpsAnnouncement.textContent = `Score reset after ${previousRounds} ${previousRounds === 1 ? 'round' : 'rounds'}. Choose your move to begin again.`;
        rpsConsole.removeAttribute('data-result');
        rpsReset.disabled = true;
      });
 
      document.addEventListener('keydown', (e) => {
        const shortcutMoves = { r: 'rock', p: 'paper', s: 'scissors' };
        const target = e.target;
        const isTyping = target instanceof HTMLElement
          && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
        if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || isTyping
          || modal.classList.contains('is-open')
          || !document.querySelector('[data-view="interactive"]').classList.contains('is-active')) {
          return;
        }
 
        const moveName = shortcutMoves[e.key.toLowerCase()];
        const playerMove = rpsMoves.find((move) => move.name === moveName);
        if (playerMove) {
          e.preventDefault();
          playRpsMove(playerMove);
        }
      });
 
      /* =========================================
         5. CONTACT FORM & COPY EMAIL
      ========================================= */
      const copyEmailBtn = document.getElementById('copyEmailBtn');
      const emailText = document.getElementById('emailText').textContent.trim();
 
      copyEmailBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(emailText);
        } catch {
          // Fallback if clipboard API blocked
        }
        copyEmailBtn.textContent = 'Copied!';
        setTimeout(() => {
          copyEmailBtn.textContent = 'Copy Email';
        }, 1800);
      });
 
      const contactForm = document.getElementById('contactForm');
      const nameInput = document.getElementById('contactName');
      const emailInput = document.getElementById('contactEmail');
      const messageInput = document.getElementById('contactMessage');
      const nameError = document.getElementById('nameError');
      const emailError = document.getElementById('emailError');
      const messageError = document.getElementById('messageError');
      const formSuccessBanner = document.getElementById('formSuccessBanner');
 
      function setFieldValidity(input, errorEl, isValid) {
        input.setAttribute('aria-invalid', String(!isValid));
        errorEl.classList.toggle('is-visible', !isValid);
      }
 
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameValid = nameInput.value.trim().length >= 2;
        const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim());
        const messageValid = messageInput.value.trim().length >= 10;
 
        setFieldValidity(nameInput, nameError, nameValid);
        setFieldValidity(emailInput, emailError, emailValid);
        setFieldValidity(messageInput, messageError, messageValid);
 
        if (nameValid && emailValid && messageValid) {
          formSuccessBanner.classList.add('is-visible');
          contactForm.reset();
        } else {
          formSuccessBanner.classList.remove('is-visible');
        }
      });
 
      [nameInput, emailInput, messageInput].forEach((input) => {
        input.addEventListener('input', () => {
          if (input.getAttribute('aria-invalid') === 'true') {
            input.setAttribute('aria-invalid', 'false');
          }
        });
      });
 
      renderDisplay();
 
      /* =========================================
         5. THEME TOGGLE, ROLE ROTATOR, PRINT & FILTERS
      ========================================= */
      const themeToggle = document.getElementById('themeToggle');
      const themeIconSun = document.getElementById('themeIconSun');
      const themeIconMoon = document.getElementById('themeIconMoon');
 
      function applyTheme(theme) {
        const isDark = theme === 'dark';
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        themeIconSun.style.display = isDark ? 'block' : 'none';
        themeIconMoon.style.display = isDark ? 'none' : 'block';
        themeToggle.setAttribute('aria-label', isDark ? 'Switch to warm paper light mode' : 'Switch to midnight ink dark mode');
      }
 
      const savedTheme = localStorage.getItem('cv-theme');
      if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        applyTheme('dark');
      } else {
        applyTheme('light');
      }
 
      themeToggle.addEventListener('click', () => {
        const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme);
        localStorage.setItem('cv-theme', nextTheme);
      });
 
      // Print / Save CV
      const printCvBtn = document.getElementById('printCvBtn');
      printCvBtn.addEventListener('click', () => window.print());
 
      // Rotating Role Subtitle (respects prefers-reduced-motion)
      const roleRotator = document.getElementById('roleRotator');
      const roles = [
        'Full-Stack Software Engineer',
        'Distributed Systems Builder',
        'TypeScript & Go Engineer',
        'Developer Tooling Crafter'
      ];
      let roleIdx = 0;
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReducedMotion && roleRotator) {
        setInterval(() => {
          roleRotator.classList.add('is-switching');
          setTimeout(() => {
            roleIdx = (roleIdx + 1) % roles.length;
            roleRotator.textContent = roles[roleIdx];
            roleRotator.classList.remove('is-switching');
          }, 220);
        }, 3400);
      }
 
      // Project Category Filtering
      const filterPills = document.querySelectorAll('.filter-pill');
      const projectCards = document.querySelectorAll('.project-card');
      filterPills.forEach((pill) => {
        pill.addEventListener('click', () => {
          const filter = pill.dataset.filter;
          filterPills.forEach((p) => {
            const active = p === pill;
            p.classList.toggle('is-active', active);
            p.setAttribute('aria-pressed', String(active));
          });
          projectCards.forEach((card) => {
            const match = filter === 'all' || card.dataset.category === filter;
            card.classList.toggle('is-hidden', !match);
          });
        });
      });
 
      /* =========================================
         6. SKILLS GRID CURSOR SPOTLIGHT
         Fine pointers only. Skipped for touch and prefers-reduced-motion.
      ========================================= */
      (function initSkillsSpotlight() {
        const grid = document.querySelector('.skills-grid');
        if (!grid) return;
 
        const cards = Array.from(grid.querySelectorAll('.skill-card'));
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
        const canSpotlight = () => !motionQuery.matches && finePointerQuery.matches;
 
        const target = { x: 0, y: 0 };
        const current = { x: 0, y: 0 };
        let active = false;
        let rafId = 0;
 
        // Write the pointer position into each card, relative to that card.
        function paint() {
          cards.forEach((card) => {
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--spot-x', `${current.x - rect.left}px`);
            card.style.setProperty('--spot-y', `${current.y - rect.top}px`);
          });
        }
 
        // Ease the glow toward the pointer so it feels soft, then stop.
        function tick() {
          rafId = 0;
          const dx = target.x - current.x;
          const dy = target.y - current.y;
          if (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1) {
            current.x = target.x;
            current.y = target.y;
            paint();
            return;
          }
          current.x += dx * 0.22;
          current.y += dy * 0.22;
          paint();
          rafId = requestAnimationFrame(tick);
        }
 
        function schedule() {
          if (!rafId) rafId = requestAnimationFrame(tick);
        }
 
        function start(e) {
          target.x = current.x = e.clientX;
          target.y = current.y = e.clientY;
          active = true;
          paint();
          grid.classList.add('is-spotlit');
        }
 
        function stop() {
          active = false;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          // Position stays put, so the glow fades out in place.
          grid.classList.remove('is-spotlit');
        }
 
        grid.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch' || !canSpotlight()) return;
          if (!active) start(e);
          target.x = e.clientX;
          target.y = e.clientY;
          schedule();
        });
 
        grid.addEventListener('pointerleave', stop);
        grid.addEventListener('pointercancel', stop);
 
        // Keep the glow under a stationary pointer while the page scrolls or resizes.
        window.addEventListener('scroll', () => { if (active) schedule(); }, { passive: true });
        window.addEventListener('resize', () => { if (active) schedule(); });
 
        // If reduced motion gets switched on mid-session, turn the effect off.
        motionQuery.addEventListener('change', () => { if (!canSpotlight()) stop(); });
      })();
 
      /* =========================================
         7. PROJECT SCREENSHOT TILT
         Fine pointers only. Skipped for touch and prefers-reduced-motion.
      ========================================= */
      (function initProjectTilt() {
        const MAX_TILT = 6; // degrees, toward the pointer
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
        const canTilt = () => !motionQuery.matches && finePointerQuery.matches;
 
        document.querySelectorAll('.project-media').forEach((media) => {
          const shot = media.querySelector('.project-shot');
          if (!shot) return;
          let rafId = 0;
          let last = null;
 
          function release() {
            media.classList.remove('is-tilting');
            media.style.setProperty('--tilt-x', '0deg');
            media.style.setProperty('--tilt-y', '0deg');
          }
 
          function apply() {
            rafId = 0;
            if (!last) return;
            // Hit-test against the image's flat (untransformed) box so its edges never flicker.
            const box = media.getBoundingClientRect();
            const x = (last.clientX - (box.left + media.clientLeft + shot.offsetLeft)) / shot.offsetWidth;
            const y = (last.clientY - (box.top + media.clientTop + shot.offsetTop)) / shot.offsetHeight;
            if (x < 0 || x > 1 || y < 0 || y > 1) { release(); return; }
            media.style.setProperty('--tilt-y', `${((x - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
            media.style.setProperty('--tilt-x', `${((0.5 - y) * 2 * MAX_TILT).toFixed(2)}deg`);
            media.classList.add('is-tilting');
          }
 
          media.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'touch' || !canTilt()) return;
            last = e;
            if (!rafId) rafId = requestAnimationFrame(apply);
          });
 
          const leave = () => {
            last = null;
            if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
            release();
          };
          media.addEventListener('pointerleave', leave);
          media.addEventListener('pointercancel', leave);
        });
      })();
 
      /* =========================================
         8. SCROLL REVEAL (blocks inside each view)
         Each block fades in whole as it scrolls into view. Blocks already on
         screen when a view opens are left alone (the view's own fade covers them).
         Skipped entirely for prefers-reduced-motion.
      ========================================= */
      (function initScrollReveal() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
 
        const SELECTOR = [
          '.section-header', '.about-grid', '.skills-grid', '.edu-layout', '.project-filters',
          '.project-card', '.endorsements-block', '.calc-workbench', '.rps-feature',
          '.contact-grid', '.section-pager'
        ].join(',');
 
        document.documentElement.classList.add('js-reveal');
 
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-revealed');
            io.unobserve(entry.target);
          });
        }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
 
        function arm(panel) {
          panel.querySelectorAll(SELECTOR).forEach((block) => {
            io.unobserve(block);
            block.classList.remove('reveal', 'is-revealed');
            if (block.getBoundingClientRect().top < window.innerHeight * 0.94) return;
            block.classList.add('reveal');
            io.observe(block);
          });
        }
 
        // Re-arm a view each time it becomes active.
        document.querySelectorAll('.view-panel').forEach((panel) => {
          new MutationObserver(() => {
            if (panel.classList.contains('is-active')) arm(panel);
          }).observe(panel, { attributes: true, attributeFilter: ['class'] });
          if (panel.classList.contains('is-active')) arm(panel);
        });
 
        // Never leave a focused control sitting in an invisible block.
        document.addEventListener('focusin', (e) => {
          const block = e.target.closest && e.target.closest('.reveal:not(.is-revealed)');
          if (block) {
            block.classList.add('is-revealed');
            io.unobserve(block);
          }
        });
      })();
 
      /* =========================================
         9. STICKY NAV: SHRINK + FROSTED GLASS
         Compact after ~48px of scroll, back to full below ~16px (a gap, so it never flickers).
      ========================================= */
      (function initNavCompact() {
        const root = document.documentElement;
        let ticking = false;
 
        function update() {
          ticking = false;
          const y = window.scrollY;
          const compact = root.classList.contains('nav-compact');
          if (!compact && y > 48) root.classList.add('nav-compact');
          else if (compact && y < 16) root.classList.remove('nav-compact');
        }
 
        window.addEventListener('scroll', () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
          }
        }, { passive: true });
        update();
      })();
 
      /* =========================================
         10. LIQUID CURSOR
         Gooey blob trail behind the real cursor. Fine pointers only.
         Skipped for touch and prefers-reduced-motion.
      ========================================= */
      (function initLiquidCursor() {
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
        const canShow = () => !motionQuery.matches && finePointerQuery.matches;
        if (!canShow()) return;
 
        const COUNT = 7;       // blobs in the trail
        const HEAD_SIZE = 22;  // px; the trail tapers from here
 
        // Goo filter: blur the blobs together, then snap the alpha edge back to sharp.
        const NS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('width', '0');
        svg.setAttribute('height', '0');
        svg.setAttribute('aria-hidden', 'true');
        svg.style.position = 'absolute';
        svg.innerHTML =
          '<filter id="liquid-goo" color-interpolation-filters="sRGB">' +
          '<feGaussianBlur in="SourceGraphic" stdDeviation="7" result="blur"/>' +
          '<feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"/>' +
          '</filter>';
 
        const layer = document.createElement('div');
        layer.className = 'liquid-cursor';
        layer.setAttribute('aria-hidden', 'true');
 
        const blobs = [];
        const points = [];
        for (let i = 0; i < COUNT; i++) {
          const blob = document.createElement('span');
          blob.className = 'liquid-blob';
          blob.style.setProperty('--d', `${(HEAD_SIZE - i * 2.2).toFixed(1)}px`);
          layer.appendChild(blob);
          blobs.push(blob);
          points.push({ x: 0, y: 0 });
        }
        document.body.append(svg, layer);
 
        const target = { x: 0, y: 0 };
        let rafId = 0;
        let shown = false;
 
        // Each blob chases the one in front of it, so the trail stretches and snaps back like liquid.
        function tick() {
          rafId = 0;
          let px = target.x;
          let py = target.y;
          let moving = false;
          points.forEach((p, i) => {
            const k = 0.42 - i * 0.045; // head is quickest, tail is lazy
            const dx = px - p.x;
            const dy = py - p.y;
            p.x += dx * k;
            p.y += dy * k;
            if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) moving = true;
            blobs[i].style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
            px = p.x;
            py = p.y;
          });
          if (moving) rafId = requestAnimationFrame(tick);
        }
 
        function show(x, y) {
          points.forEach((p, i) => {
            p.x = x;
            p.y = y;
            blobs[i].style.transform = `translate3d(${x}px, ${y}px, 0)`;
          });
          shown = true;
          layer.classList.add('is-visible');
        }
 
        function hide() {
          shown = false;
          layer.classList.remove('is-visible', 'is-pressable', 'is-down');
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        }
 
        document.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch' || !canShow()) return;
          target.x = e.clientX;
          target.y = e.clientY;
          if (!shown) show(target.x, target.y);
          const pressable = e.target.closest && e.target.closest('a, button, input, textarea, select, summary, label, [role="button"]');
          layer.classList.toggle('is-pressable', Boolean(pressable));
          if (!rafId) rafId = requestAnimationFrame(tick);
        });
 
        document.addEventListener('pointerdown', () => layer.classList.add('is-down'));
        document.addEventListener('pointerup', () => layer.classList.remove('is-down'));
        document.documentElement.addEventListener('mouseleave', hide);
        window.addEventListener('blur', hide);
        motionQuery.addEventListener('change', () => { if (!canShow()) hide(); });
      })();
 
      /* =========================================
         11. LIVING BACKGROUND: TELEMETRY FIELD
         Drifting signal traces, travelling pulses and grid pings on a canvas,
         over two CSS ambient glows. Capped at ~30fps, paused when the tab is
         hidden, single static frame for reduced motion / data-saver.
      ========================================= */
      (function initBackgroundField() {
        const root = document.documentElement;
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const smallQuery = window.matchMedia('(max-width: 768px)');
        const saveData = Boolean(navigator.connection && navigator.connection.saveData);
 
        const field = document.createElement('div');
        field.className = 'bg-field';
        field.setAttribute('aria-hidden', 'true');
        field.innerHTML = '<div class="bg-glow bg-glow--warm"></div><div class="bg-glow bg-glow--cool"></div><canvas class="bg-canvas"></canvas>';
        document.body.prepend(field);
        root.classList.add('has-bg-field');
 
        const canvas = field.querySelector('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
 
        const GRID = 48;
        // Each trace: baseline (fraction of height), amplitude, two wavelengths, two drift speeds, phase.
        const TRACES = [
          { y: 0.16, amp: 12, k: [0.0060, 0.0150], sp: [0.30, -0.45], ph: 0.0, accent: false, a: 0.10 },
          { y: 0.33, amp: 20, k: [0.0042, 0.0110], sp: [-0.28, 0.50], ph: 1.7, accent: true, a: 0.15, pulse: 64 },
          { y: 0.52, amp: 16, k: [0.0050, 0.0130], sp: [0.34, -0.26], ph: 3.1, accent: false, a: 0.10 },
          { y: 0.71, amp: 24, k: [0.0036, 0.0090], sp: [-0.20, 0.42], ph: 4.6, accent: true, a: 0.14, pulse: 48 },
          { y: 0.88, amp: 14, k: [0.0055, 0.0140], sp: [0.26, -0.34], ph: 2.2, accent: false, a: 0.09 }
        ];
 
        let w = 0, h = 0;
        let accent = [217, 78, 40];
        let ink = [110, 107, 98];
        let dark = false;
        const pings = [];
        let nextPing = 0.4;
        let t = 0;
        let last = 0;
        let rafId = 0;
        let isStatic = false;
        // While the WebGL layer runs (html.bg3d-active), this 2D canvas stays idle
        // and is hidden by CSS. If WebGL fails later, 'cv:bg3d-fallback' wakes it up.
        let suspended = root.classList.contains('bg3d-active');

        function readColors() {
          const cs = getComputedStyle(root);
          const rgb = (name, fallback) => {
            const v = cs.getPropertyValue(name).trim();
            const out = [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
            return out.some(Number.isNaN) ? fallback : out;
          };
          accent = rgb('--accent', accent);
          ink = rgb('--ink-muted', ink);
          dark = root.getAttribute('data-theme') === 'dark';
        }
 
        const rgba = (c, a) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a.toFixed(3)})`;
        const yAt = (tr, x, time) =>
          tr.y * h + tr.amp * (0.65 * Math.sin(x * tr.k[0] + time * tr.sp[0] + tr.ph) +
                               0.35 * Math.sin(x * tr.k[1] + time * tr.sp[1] + tr.ph * 1.3));
 
        function draw(time) {
          const small = smallQuery.matches;
          const boost = dark ? 1.6 : 1;
          const step = small ? 8 : 5;
          const traces = small ? [TRACES[1], TRACES[2], TRACES[3]] : TRACES;
          ctx.clearRect(0, 0, w, h);
          ctx.lineWidth = 1;
          ctx.lineJoin = 'round';
 
          traces.forEach((tr, idx) => {
            ctx.strokeStyle = rgba(tr.accent ? accent : ink, tr.a * boost);
            ctx.beginPath();
            for (let x = -step; x <= w + step; x += step) {
              const y = yAt(tr, x, time);
              if (x < 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
 
            // A pulse rides the trace: soft halo, bright core, short fading tail.
            if (tr.pulse) {
              const span = w + 240;
              const px = ((time * tr.pulse + idx * 310) % span) - 120;
              for (let i = 6; i >= 1; i--) {
                const x0 = px - i * 9, x1 = px - (i - 1) * 9;
                ctx.strokeStyle = rgba(accent, (0.34 - i * 0.045) * boost);
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(x0, yAt(tr, x0, time));
                ctx.lineTo(x1, yAt(tr, x1, time));
                ctx.stroke();
              }
              ctx.lineWidth = 1;
              const py = yAt(tr, px, time);
              const halo = ctx.createRadialGradient(px, py, 0, px, py, 16);
              halo.addColorStop(0, rgba(accent, 0.35 * boost));
              halo.addColorStop(1, rgba(accent, 0));
              ctx.fillStyle = halo;
              ctx.fillRect(px - 16, py - 16, 32, 32);
              ctx.fillStyle = rgba(accent, 0.7);
              ctx.beginPath();
              ctx.arc(px, py, 2, 0, Math.PI * 2);
              ctx.fill();
            }
          });
 
          // Grid pings: a ring spreads from a grid intersection, like a heartbeat in a cluster.
          if (!isStatic && time >= nextPing) {
            const cols = Math.max(2, Math.floor(w / GRID));
            const rows = Math.max(2, Math.floor(h / GRID));
            pings.push({
              x: (1 + Math.floor(Math.random() * (cols - 1))) * GRID + 0.5,
              y: (1 + Math.floor(Math.random() * (rows - 1))) * GRID + 0.5,
              t0: time
            });
            if (pings.length > 5) pings.shift();
            nextPing = time + (small ? 3.2 : 2.2) + Math.random();
          }
          for (let i = pings.length - 1; i >= 0; i--) {
            const p = pings[i];
            const prog = (time - p.t0) / 3.6;
            if (prog >= 1) { pings.splice(i, 1); continue; }
            const eased = 1 - Math.pow(1 - prog, 3);
            ctx.strokeStyle = rgba(accent, (1 - prog) * 0.28 * boost);
            ctx.beginPath();
            ctx.arc(p.x, p.y, eased * 170, 0, Math.PI * 2);
            ctx.stroke();
            if (prog < 0.33) {
              ctx.fillStyle = rgba(accent, (1 - prog * 3) * 0.5 * boost);
              ctx.beginPath();
              ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
 
        function frame(now) {
          rafId = requestAnimationFrame(frame);
          const dt = now - last;
          if (dt < 33) return;                     // ~30fps cap
          last = now;
          t += Math.min(dt, 100) / 1000;           // no jump after a pause
          draw(t);
        }
 
        function start() {
          if (rafId || isStatic || suspended || document.hidden) return;
          last = performance.now();
          rafId = requestAnimationFrame(frame);
        }
 
        function stop() {
          if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        }
 
        function resize() {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          w = window.innerWidth;
          h = window.innerHeight;
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          if (!rafId && !suspended) draw(isStatic ? 6 : t);
        }

        function applyMotionPreference() {
          isStatic = motionQuery.matches || saveData;
          field.classList.toggle('is-static', isStatic);
          stop();
          pings.length = 0;
          if (suspended) return;
          if (isStatic) draw(6); else start();      // one calm frame, or the live loop
        }

        document.addEventListener('cv:bg3d-fallback', () => {
          suspended = false;
          readColors();
          resize();
          applyMotionPreference();
        });
 
        let resizeTimer = 0;
        window.addEventListener('resize', () => {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(resize, 150);
        });
        document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
        motionQuery.addEventListener('change', applyMotionPreference);
 
        // Re-read colors when the theme toggle flips.
        new MutationObserver(() => {
          readColors();
          if (!rafId && !suspended) draw(isStatic ? 6 : t);
        }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
 
        readColors();
        resize();
        applyMotionPreference();
      })();
    })();
