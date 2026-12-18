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
                'height:10px;background:#334155;' +
                'border-radius:10px;overflow:hidden;';

            const bar = el('div');

            bar.style.cssText =
                `height:100%;width:${score}%;` +
                'background:#14b8a6;border-radius:10px;';

            track.append(bar);
            card.append(track);

            if (v.comparison) {
                const c = v.comparison;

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