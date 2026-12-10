window.initKeepTrackDeck = function initKeepTrackDeck({
  mergedSlides = {},
  sections = [],
  labelSkipExtra = '',
  onReady = null,
} = {}) {
  // A slide merged or moved keeps its old link: its hash opens the active slide.
  const linkedSlide = location.hash.split('/')[1];
  if (linkedSlide && Object.hasOwn(mergedSlides, linkedSlide)) {
    const target = mergedSlides[linkedSlide];
    if (target.includes('#/')) {
      window.location.replace(target);
      return;
    }
    history.replaceState(null, '', `#/${target}`);
  }

  Reveal.initialize({
    controls: true,
    progress: true,
    hash: true,
    slideNumber: 'c/t',
    transition: 'none',
    width: 1280,
    height: 760,
    margin: 0.06,
    plugins: [RevealHighlight, RevealNotes],
  }).then(() => {
    const position = document.querySelector('.research-position');
    const slides = Array.from(document.querySelectorAll('.slides > section'));
    function showResearchPosition() {
      const current = slides.indexOf(Reveal.getCurrentSlide());
      const stage = sections.findLast(([id]) => {
        const idx = slides.findIndex(slide => slide.id === id);
        return idx !== -1 && idx <= current;
      });
      position.hidden = !stage;
      position.textContent = stage ? `${stage[1]} · Map` : '';
    }
    Reveal.on('slidechanged', showResearchPosition);
    showResearchPosition();

    // Hover previews a code panel; a click or key press keeps it open until a
    // second click, Escape, an outside click or a slide change closes it.
    const references = Array.from(document.querySelectorAll('.code-reference'));
    function setOpen(reference, open) {
      reference.classList.toggle('open', open);
      // A panel closed under the pointer stays hidden until the pointer leaves.
      reference.classList.toggle('dismissed', !open && reference.matches(':hover'));
      reference.querySelector('button').setAttribute('aria-expanded', String(open));
    }
    for (const reference of references) {
      setOpen(reference, false);
      reference.addEventListener('mouseleave', () => reference.classList.remove('dismissed'));
      reference.querySelector('button').addEventListener('click', event => {
        event.stopPropagation();
        setOpen(reference, !reference.classList.contains('open'));
      });
    }
    document.addEventListener('click', event => {
      for (const reference of references) {
        if (reference.classList.contains('open') && !reference.contains(event.target)) {
          setOpen(reference, false);
        }
      }
    });
    // Capture keys before Reveal so Escape closes an open panel instead of opening overview.
    window.addEventListener('keydown', event => {
      if (event.defaultPrevented) return;
      const open = references.filter(reference => reference.classList.contains('open'));
      if (event.key === 'Escape' && open.length) {
        for (const reference of open) {
          const focusInside = reference.contains(document.activeElement);
          setOpen(reference, false);
          if (focusInside) reference.querySelector('button').focus();
        }
        event.preventDefault();
        event.stopImmediatePropagation();
      } else if ((event.key === ' ' || event.key === 'Enter') && document.activeElement?.closest('.code-reference')) {
        event.stopImmediatePropagation();
      }
    }, true);
    Reveal.on('slidechanged', () => {
      references.forEach(reference => setOpen(reference, false));
    });

    if (typeof onReady === 'function') {
      onReady(Reveal);
    }

    // Text nodes under the slides, except those inside an element matching `skip`.
    function textNodes(skip) {
      const walker = document.createTreeWalker(document.querySelector('.slides'), NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) {
        if (!walker.currentNode.parentElement.closest(skip)) nodes.push(walker.currentNode);
      }
      return nodes;
    }
    // Replace each matched word of a text node with a semantic mark.
    function mark(node, marks) {
      if (!marks.length) return;
      const fragment = document.createDocumentFragment();
      let end = 0;
      for (const {index, word, role, title} of marks) {
        fragment.append(node.textContent.slice(end, index));
        const span = document.createElement('span');
        span.className = `semantic-mark role-${role}`;
        span.title = title;
        span.textContent = word;
        fragment.append(span);
        end = index + word.length;
      }
      fragment.append(node.textContent.slice(end));
      node.replaceWith(fragment);
    }

    // Authored examples use a fixed vocabulary; roles follow each example.
    const words = /\b(?:Drug A|Drug C|Gene [BCD]|Truck T|Road R|subjects?|predicates?|objects?|relations?|blocks?|inhibits?|Accepted|Refusals?|Failures?|NOT|assay [XY])\b|(?<=does )not\b|(?<=[“"'])not(?=[”"'])|\bnever(?= inhibits|[”"'])/gi;
    for (const node of textNodes('.notes, script, style, math, svg, .no-marks')) {
      const block = node.parentElement.closest('tr, p, blockquote, li, pre, button, figcaption, h2') || node.parentElement;
      const reversed = /Gene B(?:\s+blocks\s+|,\s*blocks,\s*)Drug A|Gene B as subject/.test(block.textContent);
      const marks = [];
      for (const match of node.textContent.matchAll(words)) {
        const word = match[0];
        const lower = word.toLowerCase();
        let role;
        if (lower === 'accepted') role = 'accepted';
        else if (/^refusal/.test(lower)) role = 'refusal';
        else if (/^failure/.test(lower)) role = 'failure';
        else if (/^(subject|truck|drug)/.test(lower)) role = reversed && word === 'Drug A' ? 'object' : 'subject';
        else if (/^(object|gene|road)/.test(lower)) role = reversed && word === 'Gene B' ? 'subject' : 'object';
        else if (/^(predicate|block|inhibit)/.test(lower)) role = 'predicate';
        else if (/^relation/.test(lower)) role = 'relation';
        else if (/^assay/.test(lower)) role = 'context';
        else role = 'polarity';
        // Lowercase "not" in ordinary prose is not an annotation of source polarity.
        if (lower === 'not' && word !== 'NOT') {
          const before = node.textContent.slice(0, match.index);
          const after = node.textContent.slice(match.index + word.length);
          const quoted = /[“"']$/.test(before) && /^[”"']/.test(after);
          const sourceCue = /does $/.test(before) && /^\s+(?:block|inhibit)\b/.test(after);
          if (!quoted && !sourceCue) continue;
        }
        const title = role === 'polarity' ? 'Negation cue' : role[0].toUpperCase() + role.slice(1);
        marks.push({index: match.index, word, role, title});
      }
      mark(node, marks);
    }

    // A failure chart's counts are written once, as each row's data-n; the bar's length, the printed
    // count and the figure's description come from it.
    for (const chart of document.querySelectorAll('.failure-chart')) {
      const rows = Array.from(chart.querySelectorAll('.failure-row'), element => ({
        element,
        group: element.closest('.failure-group').firstElementChild.textContent,
        label: element.firstElementChild.textContent,
        count: Number(element.dataset.n),
      }));
      const most = Math.max(...rows.map(row => row.count));
      for (const row of rows) {
        const track = document.createElement('span');
        track.className = 'failure-track';
        track.style.setProperty('--share', row.count / most);
        const bar = document.createElement('i');
        const count = document.createElement('b');
        count.textContent = row.count;
        track.append(bar, count);
        row.element.append(track);
      }
      chart.setAttribute('aria-label', [chart.dataset.caption, ...rows.map(row => `${row.group}, ${row.label}: ${row.count}.`)].join(' '));
    }

    // BioRelFact relation labels are marked on every slide, outside notes, code blocks and verbatim proof steps.
    const labels = /\b(?:(?:DRUG|GENE|GENEVARIANT) : (?:DISEASE\/PHENOTYPE|DISEASE|GENE) - )?(?:THERAPEUTIC_USE|CAUSAL_EFFECT|ANTAGONIST|AGONIST|MODULATES|BIOMARKER|ASSOCIATION)\b|\bNO_RELATION\b/g;
    const labelSkip = '.notes, script, style, math, svg, pre, .semantic-mark' + (labelSkipExtra ? `, ${labelSkipExtra}` : '');
    for (const node of textNodes(labelSkip)) {
      mark(node, Array.from(node.textContent.matchAll(labels), match => ({
        index: match.index,
        word: match[0],
        role: 'relation',
        title: 'Relation label',
      })));
    }
    Reveal.layout();
  });
};
