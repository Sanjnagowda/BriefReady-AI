'use strict';

function renderReadinessIntelligence(data) {
    const m = data.metrics || {};
    const anchor = document.querySelector('.readiness');

    if (!anchor) return;

    let panel = document.getElementById('readinessIntelligence');

    if (!panel) {
        panel = document.createElement('section');
        panel.id = 'readinessIntelligence';
        panel.className = 'result-card';
        anchor.closest('.workspace-grid').after(panel);
    }

    panel.replaceChildren();

    panel.style.cssText =
        'margin-top:20px;padding:20px;text-align:left;' +
        'background:#ffffff;border:1px solid #e2e8f0;' +
        'border-radius:14px;color:#0f172a;';

    panel.append(
        el('h3', 'Readiness Intelligence'),
        el('p', 'Understand your project readiness score.')
    );

    const earned = Number(m.earned_weight) || 0;
    const total = Number(m.total_weight) || 0;

    const rawScore = total
        ? Math.floor(earned * 100 / total)
        : 0;

    const score = Number(m.readiness) || 0;

    const rows = [
        ['Weighted evidence score', earned + ' / ' + total],
        ['Evidence coverage', rawScore + '%'],
        ['Final readiness', score + '%'],
        ['Critical gaps', m.critical_gaps ?? 0],
        ['Unresolved conflicts', m.conflicts ?? 0],
        ['Resolved conflicts', m.resolved_conflicts ?? 0],
        ['Uncertain answers', m.uncertain_answers ?? 0]
    ];

    for (const [label, value] of rows) {
        const row = el('div');

        row.style.cssText =
            'display:flex;justify-content:space-between;' +
            'gap:12px;padding:10px 0;' +
            'border-bottom:1px solid #e2e8f0;';

        row.append(
            el('span', label),
            el('strong', String(value))
        );

        panel.append(row);
    }

    const formula = el(
        'p',
        'Priority weights: High = 3, Medium = 2, Low = 1. ' +
        'Only confirmed requirements with evidence earn points.'
    );

    formula.style.cssText =
        'font-size:12px;color:#64748b;margin:14px 0;';

    panel.append(formula);

    if (score < rawScore) {
        panel.append(el('p',
            'Readiness is capped because unresolved issues remain.'
        ));
    }

    panel.append(el('h3', 'Recommended Next Actions'));

    const actions = [];

    if (m.critical_gaps)
        actions.push('Resolve high-priority requirement gaps.');

    if (m.unclear)
        actions.push('Clarify ambiguous requirements.');

    if (m.missing)
        actions.push('Collect missing requirement evidence.');

    if (m.conflicts)
        actions.push('Review and resolve outstanding conflicts.');

    if (m.uncertain_answers)
        actions.push('Request definite client answers.');

    if (Array.isArray(data.questions) && data.questions.length)
        actions.push('Complete outstanding clarification questions.');

    const pending = (data.requirements || []).filter(
        r => r.review_status !== 'Approved'
    ).length;

    if (pending)
        actions.push('Complete human review of ' + pending + ' requirements.');

    if (!actions.length) {
        actions.push(data.final_approved
            ? 'Project approved.'
            : 'Complete final project approval.');
    }

    for (const action of actions) {
        const item = el('p', '\u2022 ' + action);

        item.style.cssText =
            'padding:8px 10px;margin:6px 0;' +
            'background:#f8fafc;border-radius:6px;';

        panel.append(item);
    }
}