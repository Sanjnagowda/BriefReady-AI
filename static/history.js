'use strict';

const historyPanel = el('section', null, 'result-card');

historyPanel.style.cssText =
    'margin:24px 0;padding:24px;border-radius:16px;';

bridgePanel.before(historyPanel);

let historyGeneration = 0;

async function showProjectHistory(project) {
    if (!project) return;

    const current = ++historyGeneration;

    historyPanel.replaceChildren(
        el('h2', 'Project History'),
        el('p', 'Loading saved versions...')
    );

    try {
        const response = await fetch(
            '/api/projects/' +
            encodeURIComponent(project.project_id),
            {
                headers: {
                    'X-Project-Token':
                        project.access_token
                },
                cache: 'no-store',
                signal: AbortSignal.timeout(30000)
            }
        );

        if (!response.ok) {
            throw new Error('Unable to load history');
        }

        const history = await response.json();

        if (current !== historyGeneration) return;

        historyPanel.replaceChildren();

        historyPanel.append(
            el('h2', 'Project History'),
            el('p', 'Current version: V' +
                history.latest_version)
        );

        const privateLink = new URL(
            window.location.pathname,
            window.location.origin
        );

        privateLink.hash = new URLSearchParams({
            project: project.project_id,
            token: project.access_token
        }).toString();

        historyPanel.append(
            button('Copy Private Project Link', () =>
                copy(privateLink.href)
            ),
            el('p',
                'Keep this link private. Anyone with it can access this project.'
            ),
            el('h3', 'Readiness Evolution')
        );
        historyPanel.append(
    renderReadinessChart(history.versions)
);

        for (const v of history.versions) {
            const score = Math.max(0, Math.min(
                100,
                Number(v.analysis.metrics.readiness) || 0
            ));

            const card = el(
                'div', null, 'result-card'
            );

            card.append(
                el('strong',
                    `Version ${v.version} — ${score}%`
                ),
                el('p',
                    new Date(v.created_at).toLocaleString()
                )
            );

            const track = el('div');

            track.style.cssText =
                'height:10px;background:#e4e4e7;' +
                'border-radius:10px;overflow:hidden;';

            const bar = el('div');

            bar.style.cssText =
                `height:100%;width:${score}%;` +
                'background:#4f46e5;border-radius:10px;';

            track.append(bar);
            card.append(track);

            if (v.comparison) {
                const c = v.comparison;
                card.append(renderScopeRadar(c));

                card.append(
                    el('p',
                        `Readiness change: ${
                            c.score_change >= 0 ? '+' : ''
                        }${c.score_change} percentage points`
                    ),
                    el('p',
                        `Added: ${c.summary.added} | ` +
                        `Modified: ${c.summary.modified} | ` +
                        `Removed: ${c.summary.removed}`
                    )
                );

                for (const item of c.added) {
                    card.append(
                        el('p', 'Added: ' + item.title)
                    );
                }

                for (const item of c.modified) {
                    card.append(
                        el('p', 'Modified: ' + item.title)
                    );
                }

                for (const item of c.removed) {
                    card.append(
                        el('p', 'Removed: ' + item.title)
                    );
                }
            }

            card.append(
                button('View Saved Version', () => {
                    const preview = el('pre');

                    preview.style.cssText =
                        'white-space:pre-wrap;' +
                        'overflow-wrap:anywhere;';

                    preview.textContent =
                        v.analysis.brief || '';

                    card.append(preview);
                })
            );

            historyPanel.append(card);
        }

    } catch (e) {
        if (current !== historyGeneration) return;

        historyPanel.replaceChildren(
            el('h2', 'Project History'),
            el('p', e.message),
            button('Retry History', () =>
                showProjectHistory(project)
            )
        );
    }
}
async function reopenSavedProject() {
    const params = new URLSearchParams(
        window.location.hash.slice(1)
    );

    const projectId = params.get('project');
    const token = params.get('token');

    if (!projectId || !token) return;

    busy = true;
    syncButtons();

    statusText.textContent =
        'Reopening saved project...';

    try {
        const response = await fetch(
            '/api/projects/' +
            encodeURIComponent(projectId),
            {
                headers: {
                    'X-Project-Token': token
                },
                cache: 'no-store',
                signal: AbortSignal.timeout(30000)
            }
        );

        if (!response.ok) {
            throw new Error(
                'Project unavailable or access denied.'
            );
        }

        const saved = await response.json();

        const latest = saved.versions.find(
            v => v.version === saved.latest_version
        );

        if (!latest) {
            throw new Error('No saved version found.');
        }

        reset();

        analysis = {
            ...latest.analysis,
            project: {
                project_id: projectId,
                access_token: token,
                version: saved.latest_version
            }
        };

        requestInput.value =
            analysis.original_request;

        renderResults(analysis);

        await showProjectHistory(analysis.project);

        statusText.textContent =
            'Saved project reopened successfully.';

    } catch (e) {
        statusText.textContent = e.message;

    } finally {
        busy = false;
        syncButtons();
    }
}

reopenSavedProject();
function renderReadinessChart(versions) {
    const panel = el('div', null, 'evolution-chart');

    const points = [...versions]
        .sort((a, b) => a.version - b.version)
        .map(v => ({
            version: v.version,
            score: Math.max(0, Math.min(
                100,
                Number(v.analysis.metrics.readiness) || 0
            ))
        }));

    if (!points.length) {
        return el('p', 'No saved versions yet.');
    }

    const first = points[0].score;
    const latest = points[points.length - 1].score;
    const change = latest - first;

    const summary = el('div', null, 'chart-summary');

    summary.append(
        el('strong', latest + '%', 'chart-score'),
        el('span',
            `${change > 0 ? '+' : ''}${change} percentage points`,
            change > 0 ? 'chart-positive' :
            change < 0 ? 'chart-negative' : 'chart-neutral'
        )
    );

    panel.append(summary);

    const ns = 'http://www.w3.org/2000/svg';

    const width = Math.max(420, points.length * 65 + 80);
    const height = 220;
    const left = 42;
    const right = width - 25;
    const top = 25;
    const bottom = 175;

    const svg = document.createElementNS(ns, 'svg');

    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute(
        'aria-label',
        points.map(p => `Version ${p.version}: ${p.score}%`).join(', ')
    );

    svg.style.width = '100%';
    svg.style.minWidth = width + 'px';

    function draw(tag, attrs, content) {
        const node = document.createElementNS(ns, tag);

        for (const [key, value] of Object.entries(attrs)) {
            node.setAttribute(key, value);
        }

        if (content !== undefined) {
            node.textContent = content;
        }

        svg.appendChild(node);
        return node;
    }

    [0, 25, 50, 75, 100].forEach(value => {
        const y = bottom - (value / 100) * (bottom - top);

        draw('line', {
            x1: left,
            y1: y,
            x2: right,
            y2: y,
            stroke: '#d4d4d8',
            'stroke-dasharray': '4 4'
        });

        draw('text', {
            x: left - 8,
            y: y + 4,
            'text-anchor': 'end',
            fill: '#71717a',
            'font-size': 10
        }, value + '%');
    });

    const coords = points.map((p, i) => ({
        ...p,
        x: points.length === 1
            ? (left + right) / 2
            : left + i * (right - left) / (points.length - 1),
        y: bottom - (p.score / 100) * (bottom - top)
    }));

    const line = coords.map(
        (p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`
    ).join(' ');

    if (coords.length > 1) {
        draw('path', {
            d: line +
                ` L ${coords[coords.length - 1].x} ${bottom}` +
                ` L ${coords[0].x} ${bottom} Z`,
            fill: '#4f46e5',
            opacity: '0.08'
        });

        draw('path', {
            d: line,
            fill: 'none',
            stroke: '#4f46e5',
            'stroke-width': 3,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round'
        });
    }

    coords.forEach(p => {
        const dot = draw('circle', {
            cx: p.x,
            cy: p.y,
            r: 5,
            fill: '#4f46e5',
            stroke: '#ffffff',
            'stroke-width': 2
        });

        const tooltip = document.createElementNS(ns, 'title');

        tooltip.textContent =
            `Version ${p.version}: ${p.score}% readiness`;

        dot.appendChild(tooltip);

        draw('text', {
            x: p.x,
            y: p.y - 12,
            'text-anchor': 'middle',
            fill: '#18181b',
            'font-size': 12,
            'font-weight': 700
        }, p.score + '%');

        draw('text', {
            x: p.x,
            y: bottom + 24,
            'text-anchor': 'middle',
            fill: '#52525b',
            'font-size': 11
        }, 'V' + p.version);
    });

    const scroll = el('div', null, 'chart-scroll');

    scroll.append(svg);
    panel.append(scroll);

    panel.append(
        el('p',
            'Readiness across ' + points.length +
            ' saved version(s). Based on verified project data.'
        )
    );

    return panel;
}
