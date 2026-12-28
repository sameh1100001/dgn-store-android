(function (global) {
  'use strict';

  const STUDIO_KEY = 'dgn_studio_projects_v1';

  const TEMPLATES = {
    storefront: {
      label: 'متجر فرعي (Affiliate)',
      defaults: {
        amazonTag: 'dgnstore06-21',
        jumiaUrl: 'https://jforce.jumia.com.eg/',
        noonCodes: ['FTFTU', 'WOZXS', 'OMKJP']
      }
    },
    calculator: {
      label: 'أداة تسعير وعمولة',
      defaults: { feeRate: 5, currency: 'EGP' }
    },
    campaign: {
      label: 'قائمة توصية اجتماعية',
      defaults: { maxItems: 12, trackClicks: true }
    },
    widget: {
      label: 'تطبيق مصغّر / لعبة',
      defaults: { rewardCoins: 10, cooldownSec: 60 }
    }
  };

  function safeParse(raw) {
    try {
      const data = JSON.parse(raw);
      return Array.isArray(data) ? data : [];
    } catch (_) {
      return [];
    }
  }

  function loadProjects() {
    try {
      return safeParse(global.localStorage.getItem(STUDIO_KEY));
    } catch (_) {
      return [];
    }
  }

  function saveProjects(list) {
    try {
      global.localStorage.setItem(STUDIO_KEY, JSON.stringify(list.slice(0, 100)));
    } catch (_) {}
  }

  let projects = loadProjects();

  function findProject(id) {
    return projects.find((p) => p.id === id) || null;
  }

  const ProjectStudio = {
    version: '1.0.0',

    listTemplates() {
      return Object.keys(TEMPLATES).map((key) => ({
        id: key,
        label: TEMPLATES[key].label,
        defaults: Object.assign({}, TEMPLATES[key].defaults)
      }));
    },

    createProject(input) {
      const name = String(input && input.name ? input.name : '').trim();
      const templateId = TEMPLATES[input && input.template] ? input.template : 'storefront';
      if (!name) return { ok: false, error: 'missing_project_name' };

      const now = Date.now();
      const project = {
        id: 'prj_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
        name: name.slice(0, 80),
        template: templateId,
        status: 'draft',
        config: Object.assign({}, TEMPLATES[templateId].defaults, (input && input.config) || {}),
        metrics: { clicks: 0, conversions: 0, coins: 0 },
        createdAt: now,
        updatedAt: now
      };

      projects.unshift(project);
      saveProjects(projects);

      if (
        global.DGN_PLATFORM &&
        global.DGN_PLATFORM.builder &&
        typeof global.DGN_PLATFORM.builder.registerMiniApp === 'function'
      ) {
        global.DGN_PLATFORM.builder.registerMiniApp({
          id: project.id,
          name: project.name,
          type: project.template,
          config: project.config
        });
      }

      return { ok: true, project };
    },

    listProjects(filterStatus) {
      if (!filterStatus || filterStatus === 'all') return projects.slice();
      return projects.filter((p) => p.status === filterStatus);
    },

    setStatus(id, status) {
      const allowed = new Set(['draft', 'live', 'paused']);
      const project = findProject(id);
      if (!project || !allowed.has(status)) return { ok: false, error: 'invalid_project_or_status' };
      project.status = status;
      project.updatedAt = Date.now();
      saveProjects(projects);
      return { ok: true, project };
    },

    recordMetric(id, metric) {
      const project = findProject(id);
      if (!project) return { ok: false, error: 'not_found' };
      project.metrics.clicks += Number(metric && metric.clicks) || 0;
      project.metrics.conversions += Number(metric && metric.conversions) || 0;
      project.metrics.coins += Number(metric && metric.coins) || 0;
      project.updatedAt = Date.now();
      saveProjects(projects);
      return { ok: true, metrics: Object.assign({}, project.metrics) };
    },

    removeProject(id) {
      const before = projects.length;
      projects = projects.filter((p) => p.id !== id);
      saveProjects(projects);
      return { ok: projects.length < before, removedId: id };
    },

    auditStore(catalog, clicksMap) {
      const items = Array.isArray(catalog) ? catalog : [];
      const clicks = clicksMap && typeof clicksMap === 'object' ? clicksMap : {};
      const validPrices = items.filter(
        (x) => typeof x.price === 'number' && Number.isFinite(x.price) && x.price > 0
      );
      const totalClicks = Object.values(clicks).reduce((sum, v) => sum + (Number(v) || 0), 0);

      return {
        catalogCount: items.length,
        validPriceCount: validPrices.length,
        totalClicks,
        projectsCount: projects.length,
        liveProjects: projects.filter((p) => p.status === 'live').length,
        platformReady: Boolean(global.DGN_PLATFORM)
      };
    },

    exportSnapshot() {
      return JSON.stringify(
        {
          exportedAt: new Date().toISOString(),
          projects,
          platform: global.DGN_PLATFORM ? { version: global.DGN_PLATFORM.version } : null
        },
        null,
        2
      );
    },

    importSnapshot(jsonText) {
      try {
        const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
        const incoming = Array.isArray(parsed && parsed.projects) ? parsed.projects : [];
        const clean = incoming.filter((p) => p && p.id && p.name);
        projects = clean.slice(0, 100);
        saveProjects(projects);
        return { ok: true, count: projects.length };
      } catch (_) {
        return { ok: false, error: 'invalid_json' };
      }
    }
  };

  global.DGN_STUDIO = ProjectStudio;
})(window);
