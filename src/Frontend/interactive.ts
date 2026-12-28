let offcanvasKeyBound = false;

function escapeSelectorId(id: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(id);
  }
  return id.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
}

export function initRagnamoxInteractive(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-rgmx-back-to-top="true"]').forEach((btn) => {
    if (btn.dataset.rgmxTopBound === '1') return;
    btn.dataset.rgmxTopBound = '1';
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  });

  root.querySelectorAll<HTMLElement>('[data-rgmx-toggle="true"]').forEach((btn) => {
    if (btn.dataset.rgmxToggleBound === '1') return;
    btn.dataset.rgmxToggleBound = '1';
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
      btn.classList.toggle('is-active', !expanded);
    });
  });

  root.querySelectorAll<HTMLElement>('[data-rgmx-dropdown="true"]').forEach((wrap) => {
    if (wrap.dataset.rgmxDropBound === '1') return;
    wrap.dataset.rgmxDropBound = '1';
    const trigger = wrap.querySelector<HTMLElement>('[data-rgmx-dropdown-trigger]');
    if (!trigger) return;
    const setOpen = (open: boolean) => {
      wrap.classList.toggle('is-open', open);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!wrap.classList.contains('is-open'));
    });
    document.addEventListener('click', (e) => {
      if (wrap.classList.contains('is-open') && !wrap.contains(e.target as Node)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wrap.classList.contains('is-open')) {
        setOpen(false);
        trigger.focus();
      }
    });
  });

  root.querySelectorAll<HTMLElement>('[data-rgmx-accordion="true"]').forEach((acc) => {
    if (acc.dataset.rgmxAccBound === '1') return;
    acc.dataset.rgmxAccBound = '1';
    acc.querySelectorAll<HTMLElement>('[data-rgmx-acc-trigger]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const item = trigger.closest('[data-rgmx-acc-item]');
        if (!item) return;
        const open = item.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  });

  root.querySelectorAll<HTMLElement>('[data-rgmx-tabs="true"]').forEach((tabs) => {
    if (tabs.dataset.rgmxTabsBound === '1') return;
    tabs.dataset.rgmxTabsBound = '1';
    const triggers = tabs.querySelectorAll<HTMLElement>('[data-rgmx-tab]');
    const panels = tabs.querySelectorAll<HTMLElement>('[data-rgmx-tab-panel]');
    triggers.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        triggers.forEach((t) => t.classList.remove('is-active'));
        panels.forEach((p) => p.classList.remove('is-active'));
        btn.classList.add('is-active');
        panels[idx]?.classList.add('is-active');
      });
    });
  });
  root.querySelectorAll<HTMLElement>('[data-rgmx-offcanvas-trigger]').forEach((trigger) => {
    if (trigger.dataset.rgmxOcTriggerBound === '1') return;
    trigger.dataset.rgmxOcTriggerBound = '1';
    trigger.addEventListener('click', () => {
      const targetId = trigger.getAttribute('data-rgmx-offcanvas-trigger');
      const panel = targetId ? document.getElementById(targetId) : null;
      if (!panel) return;
      const open = panel.getAttribute('aria-hidden') === 'true' || !panel.classList.contains('is-open');
      panel.classList.toggle('is-open', open);
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  root.querySelectorAll<HTMLElement>('[data-rgmx-offcanvas-close]').forEach((btn) => {
    if (btn.dataset.rgmxOcCloseBound === '1') return;
    btn.dataset.rgmxOcCloseBound = '1';
    btn.addEventListener('click', () => {
      const panel = btn.closest<HTMLElement>('[data-rgmx-offcanvas]');
      if (!panel) return;
      panel.classList.remove('is-open');
      panel.setAttribute('aria-hidden', 'true');
      const trigger = document.querySelector<HTMLElement>(`[data-rgmx-offcanvas-trigger="${escapeSelectorId(panel.id)}"]`);
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus();
      }
    });
  });

  if (!offcanvasKeyBound) {
    offcanvasKeyBound = true;
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      document.querySelectorAll<HTMLElement>('[data-rgmx-offcanvas].is-open').forEach((panel) => {
        panel.classList.remove('is-open');
        panel.setAttribute('aria-hidden', 'true');
        const trigger = document.querySelector<HTMLElement>(`[data-rgmx-offcanvas-trigger="${escapeSelectorId(panel.id)}"]`);
        if (trigger) {
          trigger.setAttribute('aria-expanded', 'false');
          trigger.focus();
        }
      });
    });
  }

  root.querySelectorAll<HTMLFormElement>('[data-rgmx-form]').forEach((form) => {
    if (form.dataset.rgmxBound === '1') return;
    form.dataset.rgmxBound = '1';
    form.addEventListener('submit', async (ev) => {
      const actionUrl = form.getAttribute('action');
      if (!actionUrl) return;
      ev.preventDefault();
      const status = form.querySelector<HTMLElement>('.rgmx-form-status');
      const submitBtn = form.querySelector<HTMLButtonElement>('[type="submit"]');
      const originalLabel = submitBtn?.textContent ?? '';
      const loadingLabel = submitBtn?.getAttribute('data-loading-text') || 'Sending...';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = loadingLabel;
      }
      if (status) {
        status.textContent = loadingLabel;
        status.className = 'rgmx-form-status is-loading';
      }
      try {
        const res = await fetch(actionUrl, {
          method: 'POST',
          body: new FormData(form),
          credentials: 'same-origin',
        });
        const json = (await res.json().catch(() => null)) as { success?: boolean; data?: { message?: string; redirect_url?: string } } | null;
        if (res.ok && json?.success) {
          form.reset();
          if (status) {
            status.textContent = json.data?.message || 'Form submitted successfully.';
            status.className = 'rgmx-form-status is-success';
          }
          if (json.data?.redirect_url) {
            window.location.href = json.data.redirect_url;
          }
        } else if (status) {
          status.textContent = json?.data?.message || 'Submission failed. Please try again.';
          status.className = 'rgmx-form-status is-error';
        }
      } catch {
        if (status) {
          status.textContent = 'Network error. Please try again.';
          status.className = 'rgmx-form-status is-error';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          if (originalLabel) submitBtn.textContent = originalLabel;
        }
      }
    });
  });
  root.querySelectorAll<HTMLElement>('[data-rgmx-interactions]').forEach((el) => {
    if (el.dataset.rgmxIntBound === '1') return;
    el.dataset.rgmxIntBound = '1';
    let rules: Array<{ trigger?: string; action?: string; target?: string; value?: string }> = [];
    try {
      const parsed = JSON.parse(el.getAttribute('data-rgmx-interactions') || '[]');
      if (Array.isArray(parsed)) rules = parsed;
    } catch {
      return;
    }

    const resolveTargets = (sel: string | undefined): HTMLElement[] => {
      if (!sel || sel === 'self') return [el];
      try {
        return Array.from(document.querySelectorAll<HTMLElement>(sel));
      } catch {
        return [];
      }
    };

    const runAction = (rule: { action?: string; target?: string; value?: string }) => {
      const targets = resolveTargets(rule.target);
      const val = (rule.value || '').trim();
      const classTokens = val
        .split(/\s+/)
        .map((c) => c.replace(/^\./, '').trim())
        .filter((c) => c !== '' && /^[a-zA-Z0-9_-]+$/.test(c));
      for (const target of targets) {
        if (rule.action === 'toggle_class' && classTokens.length > 0) classTokens.forEach((c) => target.classList.toggle(c));
        else if (rule.action === 'add_class' && classTokens.length > 0) target.classList.add(...classTokens);
        else if (rule.action === 'remove_class' && classTokens.length > 0) target.classList.remove(...classTokens);
        else if (rule.action === 'hide') target.style.display = 'none';
        else if (rule.action === 'show') target.style.display = '';
        else if (rule.action === 'toggle_display') target.style.display = target.style.display === 'none' ? '' : 'none';
        else if (rule.action === 'toggle_attribute' && val) {
          const lower = val.toLowerCase();
          if (!lower.startsWith('on') && !['src', 'href', 'srcdoc', 'action', 'formaction'].includes(lower)) {
            const cur = target.getAttribute(val);
            target.setAttribute(val, cur === 'true' ? 'false' : 'true');
          }
        } else if (rule.action === 'scroll_to') {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    };

    for (const rule of rules) {
      if (rule.trigger === 'click' || rule.trigger === 'mouseenter' || rule.trigger === 'mouseleave') {
        el.addEventListener(rule.trigger, () => runAction(rule));
      } else if (rule.trigger === 'scroll_into_view' && typeof IntersectionObserver !== 'undefined') {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            runAction(rule);
            io.disconnect();
          }
        }, { threshold: 0.15 });
        io.observe(el);
      }
    }
  });

  root.querySelectorAll<HTMLElement>('[data-rgmx-popup="true"]').forEach((popup) => {
    if (popup.dataset.rgmxPopupBound === '1') return;
    popup.dataset.rgmxPopupBound = '1';
    const open = () => {
      popup.classList.add('is-open');
      popup.setAttribute('aria-hidden', 'false');
    };
    const close = () => {
      popup.classList.remove('is-open');
      popup.setAttribute('aria-hidden', 'true');
    };
    popup.addEventListener('click', (e) => {
      if (e.target === popup) close();
    });
    popup.querySelectorAll<HTMLElement>('[data-rgmx-popup-close]').forEach((btn) => btn.addEventListener('click', close));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && popup.classList.contains('is-open')) close();
    });

    const trigger = popup.getAttribute('data-rgmx-popup-trigger') || 'click';
    const val = (popup.getAttribute('data-rgmx-popup-value') || '').trim();
    let fired = false;

    if (trigger === 'click' && val) {
      try {
        document.querySelectorAll<HTMLElement>(val).forEach((el) => el.addEventListener('click', (e) => {
          e.preventDefault();
          open();
        }));
      } catch {
        // invalid selector ignored
      }
    } else if (trigger === 'time_delay') {
      const ms = Math.max(500, (Number(val) || 3) * 1000);
      window.setTimeout(open, ms);
    } else if (trigger === 'exit_intent') {
      document.addEventListener('mouseleave', (e) => {
        if (!fired && e.clientY <= 0) {
          fired = true;
          open();
        }
      });
    } else if (trigger === 'scroll_percent') {
      const pct = Math.min(100, Math.max(1, Number(val) || 50));
      const onScroll = () => {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        if (!fired && docH > 0 && (window.scrollY / docH) * 100 >= pct) {
          fired = true;
          open();
          window.removeEventListener('scroll', onScroll);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState !== 'loading') {
    initRagnamoxInteractive();
  } else {
    document.addEventListener('DOMContentLoaded', () => initRagnamoxInteractive());
  }
}
