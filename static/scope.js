'use strict';

function renderScopeRadar(comparison) {
    const panel = el('div', null, 'result-card');

    panel.style.cssText =
        'margin:16px 0;padding:20px;' +
        'border:1px solid #e2e8f0;border-radius:12px;';

    panel.append(
        el('h3', 'Scope Change Radar'),
        el('p', 'Detect potential changes to project scope.')
    );

    const radar = comparison.scope_radar;

    if (!radar) {
        panel.append(el('p',
            'Scope analysis is unavailable for this older version.'
        ));
        return panel;
    }

    const color = radar.risk_level === 'High'
        ? '#b91c1c'
        : radar.risk_level === 'Medium'
        ? '#b45309'
        : '#047857';

    const risk = el(
        'strong',
        'Scope Risk: ' + radar.risk_level
    );

    risk.style.color = color;

    panel.append(
        risk,
        el('p',
            'High: ' + radar.high +
            ' | Medium: ' + radar.medium +
            ' | Informational: ' + radar.informational
        ),
        el('p',
            'Readiness impact: ' +
            (radar.readiness_impact > 0 ? '+' : '') +
            radar.readiness_impact + ' percentage points'
        )
    );

    for (const event of radar.events || []) {
        const card = el('div');

        const border = event.risk === 'High'
            ? '#dc2626'
            : event.risk === 'Medium'
            ? '#d97706'
            : '#2563eb';

        card.style.cssText =
            'padding:14px;margin:12px 0;' +
            'background:#f8fafc;border-radius:8px;' +
            'border-left:4px solid ' + border + ';';

        card.append(
            el('strong', event.title),
            el('p', event.type + ' | ' + event.risk),
            el('p', event.description)
        );

        panel.append(card);
    }

    if (!(radar.events || []).length) {
        panel.append(el('p',
            'No requirement changes detected.'
        ));
    }

    panel.append(el('p',
        'Potential scope changes require human verification. ' +
        'They are not automatically treated as scope creep.'
    ));

    return panel;
}