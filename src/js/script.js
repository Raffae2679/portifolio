'use strict';

(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const headings = document.querySelectorAll('.section-heading');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        if (!reducedMotion.matches) entry.target.classList.add('chapter-arrival');
        observer.unobserve(entry.target);
      });
    }, { threshold: .15 });
    headings.forEach(heading => observer.observe(heading));
  }

  const copyButton = document.querySelector('[data-copy-email]');
  const copyStatus = document.querySelector('[data-copy-status]');
  if (copyButton && navigator.clipboard) {
    copyButton.hidden = false;
    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText('raffael.dutra23@gmail.com');
        copyStatus.textContent = 'E-mail copiado. Vamos conversar!';
      } catch {
        copyStatus.textContent = 'Não foi possível copiar. Selecione o endereço ou clique nele para abrir seu e-mail.';
      }
    });
  }

  // A deterministic, user-controlled explanation — never an inference.
  const flowButton = document.querySelector('[data-flow-play]');
  const flowNodes = [...document.querySelectorAll('[data-flow-node]')];
  const flowStatus = document.querySelector('[data-flow-status]');
  if (flowButton && flowStatus && flowNodes.length) {
    const explanations = [
      'Entrada: “Meu computador não liga.”',
      'TF-IDF: pesos de palavras e caracteres; não são probabilidades.',
      'LinearSVC: Hardware — computador é a categoria esperada neste exemplo.',
      'Motor de regras: orienta a verificação da alimentação elétrica.'
    ];
    let current = -1;
    flowButton.hidden = false;
    flowButton.addEventListener('click', () => {
      current = (current + 1) % flowNodes.length;
      flowNodes.forEach((node, index) => node.classList.toggle('flow-active', index === current));
      flowStatus.textContent = explanations[current];
      flowButton.firstChild.textContent = current === flowNodes.length - 1 ? 'Recomeçar o fluxo ' : 'Próxima etapa ';
    });
  }

  const filters = document.querySelector('.archive-filters');
  const archiveProjects = [...document.querySelectorAll('.archive-project')];
  const archive = document.querySelector('.project-archive');
  const filterStatus = document.querySelector('[data-filter-status]');
  if (filters && archiveProjects.length) {
    const buttons = [...filters.querySelectorAll('[data-filter]')];
    const valid = new Set(buttons.map(button => button.dataset.filter));
    const selectFilter = (category, updateURL = false) => {
      const selection = valid.has(category) ? category : 'todos';
      archiveProjects.forEach(project => {
        project.hidden = selection !== 'todos' && project.dataset.category !== selection;
      });
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === selection)));
      const count = archiveProjects.filter(project => !project.hidden).length;
      filterStatus.textContent = `${count} ${count === 1 ? 'projeto disponível' : 'projetos disponíveis'}.`;
      if (updateURL) {
        const url = new URL(location.href);
        if (selection === 'todos') url.searchParams.delete('area');
        else url.searchParams.set('area', selection);
        try { history.replaceState(null, '', url); } catch { /* file:// still works. */ }
      }
    };
    filters.hidden = false;
    selectFilter(new URL(location.href).searchParams.get('area'));
    filters.addEventListener('click', event => {
      const button = event.target.closest('[data-filter]');
      if (button) selectFilter(button.dataset.filter, true);
    });
    // The archive is secondary content; a direct link or filtered URL keeps it open.
    if (!location.hash.startsWith('#lab') && !new URL(location.href).searchParams.has('area')) {
      archive.open = false;
    }
    window.addEventListener('popstate', () => {
      selectFilter(new URL(location.href).searchParams.get('area'));
    });
  }
  document.querySelector('[data-print-cv]')?.addEventListener('click', () => window.print());
})();
