'use strict';

const $ = id => document.getElementById(id);
const requestInput = $('request');
const analyzeBtn = $('analyzeBtn');
const statusText = $('status');
const bridgePanel = $('bridge');
const bridgeButton = bridgePanel.querySelector('button');

const bridgeDetails = document.createElement('div');
bridgeDetails.style.marginTop = '18px';
bridgePanel.appendChild(bridgeDetails);

let analysis = null;
let activeBridge = null;
let timer = null;
let busy = false;
let generation = 0;

const sample = 'We need an e-commerce website with user login, product search and online payments. It should be modern and very fast. Deliver it within 30 days, but launch it in two weeks. The budget is flexible.';

function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (text != null) n.textContent = String(text);
    if (cls) n.className = cls;
    return n;
}

function list(x) {
    return Array.isArray(x) ? x : [];
}

function button(label, fn) {
    const b = el('button', label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
}

async function api(url, data, token) {
    const headers = {};

    if ((url === '/api/create-bridge' || (url === '/api/analyze' && data && data.bridge_id)) && analysis && analysis.project) {
        headers['X-Project-ID'] = analysis.project.project_id;
        headers['X-Project-Token'] = analysis.project.access_token;
    }

    if (token) {
        headers['X-Owner-Token'] = token;
    }

    const opts = {
        headers,
        cache: 'no-store'
    };

    if (data !== undefined) {
        opts.method = 'POST';
        headers['Content-Type'] = 'application/json';
        opts.body = JSON.stringify(data);
    }

    opts.signal = AbortSignal.timeout(90000);
    const res = await fetch(url, opts);
    let result;

    try {
        result = await res.json();
    } catch {
        throw new Error('Server returned an invalid response.');
    }

    if (!res.ok) {
        throw new Error(result.error || 'Request failed: ' + res.status);
    }

    return result;
}

async function copy(text) {
    if (!text.trim()) {
        return alert('Nothing to copy yet.');
    }

    try {
        await navigator.clipboard.writeText(text);
        alert('Copied successfully!');
    } catch {
        window.prompt('Copy this text manually:', text);
    }
}

function syncButtons() {
    analyzeBtn.disabled = busy;

    bridgeButton.disabled =
        busy ||
        !!activeBridge ||
        !analysis ||
        !list(analysis.questions).length;

    $('demoBtn').disabled = busy;
    requestInput.readOnly = busy;

    copyQuestions.disabled =
        !analysis ||
        !list(analysis.questions).length;
}

function stopPolling() {
    clearTimeout(timer);
    timer = null;
}

function reset() {
    generation++;
    stopPolling();

    activeBridge = null;
    analysis = null;

    bridgeDetails.replaceChildren();

    bridgeButton.textContent = 'Generate Client Link';
    comparison.textContent = '';

    [
        'requirements',
        'conflicts',
        'questions',
        'checklist'
    ].forEach(id => {
        $(id).textContent = 'Analyze the request to see results.';
    });

    $('briefOutput').value = '';
    $('score').textContent = '0%';

    document.querySelector('.score-ring').style.background =
        'conic-gradient(#e4e4e7 360deg, #e4e4e7 0deg)';

    document.querySelector('.readiness > p').textContent =
        'Awaiting analysis';

    [
        'confirmedCount',
        'unclearCount',
        'missingCount',
        'conflictCount'
    ].forEach(id => {
        $(id).textContent = '0';
    });

    updateGate('Awaiting analysis');
    syncButtons();
}

const comparison = el('p', '');

comparison.style.cssText =
    'font-size:14px;margin-top:10px;color:#1d4ed8';

document.querySelector('.readiness').appendChild(comparison);

const copyQuestions = button(
    'Copy Clarification Questions',
    () => copy(
        list(analysis?.questions)
            .map((q, i) =>
                `${i + 1}. [${q.priority}] ${q.question}`
            )
            .join('\n')
    )
);

$('questions').after(copyQuestions);

function updateGate(value) {
    const gate = Array.from(
        document.querySelectorAll('.features .panel')
    ).find(p =>
        p.querySelector('h2')?.textContent.trim() ===
        'Approval Gate'
    );

    const target = gate?.querySelector('.empty');

    if (target) {
        target.textContent = value;
    }
}

function cards(id, items, build, empty) {
    const target = $(id);
    target.replaceChildren();

    if (!items.length) {
        target.textContent = empty;
    } else {
        items.forEach((item, i) => {
            target.appendChild(build(item, i));
        });
    }
}

function evidence(card, quote, source) {
    card.appendChild(
        el(
            'div',
            quote
                ? '"' + quote + '"'
                : 'No verified source evidence',
            'evidence'
        )
    );

    if (source) {
        card.appendChild(el('p', 'Source: ' + source));
    }
}

// Render analysis results

function renderResults(data) {
    renderApprovalGate(data);
    renderReadinessIntelligence(data);
    const m = data.metrics;

    const score = Math.max(
        0,
        Math.min(100, Number(m.readiness) || 0)
    );

    $('score').textContent = score + '%';

    document.querySelector('.score-ring').style.background =
        `conic-gradient(
            #4f46e5 ${score * 3.6}deg,
            #e4e4e7 0deg
        )`;

    document.querySelector('.readiness > p').textContent =
        data.approval;

    for (const [id, key] of [
        ['confirmedCount', 'confirmed'],
        ['unclearCount', 'unclear'],
        ['missingCount', 'missing'],
        ['conflictCount', 'conflicts']
    ]) {
        $(id).textContent = m[key];
    }

    // Requirement DNA

    cards(
        'requirements',
        list(data.requirements),
        r => {
            const c = el('div', null, 'result-card');
            const h = el('div', null, 'result-header');

            const s = [
                'Confirmed',
                'Unclear',
                'Missing'
            ].includes(r.status)
                ? r.status
                : 'Missing';

            h.append(
                el('strong', `${r.id} - ${r.title}`),
                el(
                    'span',
                    s,
                    'status-pill ' + s.toLowerCase()
                )
            );

            c.append(
                h,
                el('p', 'Category: ' + r.category),
                el('p', 'Priority: ' + r.priority)
            );

            evidence(c, r.evidence, r.evidence_source);

            c.appendChild(el('p', r.explanation));
            addReviewControls(c, r, 'requirement');

            return c;
        },
        'No requirements identified.'
    );

    // Smart Conflict Radar

    cards(
        'conflicts',
        list(data.conflicts),
        r => {
            const c = el(
                'div',
                null,
                'result-card conflict-card'
            );

            c.append(
                el('strong', r.title),
                el('p', r.description),
                el('p', 'Severity: ' + r.severity)
            );

            list(r.evidence).forEach((q, i) => {
                evidence(
                    c,
                    q,
                    list(r.evidence_sources)[i]
                );
            });

            c.appendChild(el('p', 'Conflict ID: ' + (r.id || 'Pending')));
            c.appendChild(el('strong', 'Status: ' + (r.status || 'Open')));
            if (r.resolution_verified === true) {
                c.appendChild(el('strong', 'Verified client clarification'));
                c.appendChild(el('p', r.resolution_evidence));
                c.appendChild(el('p', r.resolution_explanation));
                c.appendChild(el('p', r.status === 'Resolved' ? 'Resolution approved' : r.review_status === 'Rejected' ? 'Resolution rejected - further clarification required' : 'Resolution proposed - awaiting human approval'));
            }

            if (r.evidence_verified === false) {
                c.appendChild(
                    el(
                        'p',
                        'Evidence incomplete - human review required.'
                    )
                );
            }

            addReviewControls(c, r, 'conflict');
            return c;
        },
        'No potential conflicts detected by AI.'
    );

    // Clarification questions

    cards(
        'questions',
        list(data.questions),
        (r, i) => {
            const c = el('div', null, 'result-card');

            c.append(
                el('strong', `${i + 1}. ${r.question}`),
                el('p', 'Priority: ' + r.priority)
            );

            return c;
        },
        'No clarification questions generated.'
    );

    $('briefOutput').value = data.brief || '';

    // Deliverables checklist

    cards(
        'checklist',
        list(data.deliverables),
        r => {
            const c = el('div', null, 'result-card');

            const label = el(
                'label',
                null,
                'checklist-item'
            );

            const check = el('input');
            check.type = 'checkbox';

            label.append(
                check,
                el('strong', r.title)
            );

            c.append(label, el('p', r.status));

            if (r.evidence) {
                evidence(c, r.evidence, r.evidence_source);
            }

            return c;
        },
        'No deliverables identified.'
    );

    updateGate(data.approval);
    syncButtons();
}

// Request input

requestInput.addEventListener('input', () => {
    reset();
    statusText.textContent =
        'Request changed. Analyze again.';
});

$('demoBtn').addEventListener('click', () => {
    requestInput.value = sample;
    reset();

    statusText.textContent =
        'Sample loaded. Analyze the request.';
});

// Initial analysis

analyzeBtn.addEventListener('click', async () => {
    if (busy) return;

    const original = requestInput.value;

    if (!original.trim()) {
        statusText.textContent =
            'Please enter a project request first.';
        return;
    }

    if (
        activeBridge &&
        !confirm(
            'Start a new analysis? This disconnects the current client link from this dashboard.'
        )
    ) {
        return;
    }

    reset();

    busy = true;
    syncButtons();

    const analysisStarted = performance.now();
    analyzeBtn.classList.add('analyzing');
    const analysisTimer = setInterval(() => { analyzeBtn.textContent = 'Analyzing... ' + ((performance.now()-analysisStarted)/1000).toFixed(1) + 's'; }, 100);

    statusText.textContent =
        'AI is extracting requirements and verifying evidence...';

    try {
        analysis = await api(
            '/api/analyze',
            { request: original }
        );

        renderResults(analysis);
        showProjectHistory(analysis.project);

        statusText.textContent =
            'Analysis completed in ' + ((performance.now()-analysisStarted)/1000).toFixed(1) + ' seconds.';

    } catch (e) {
        analysis = null;
        statusText.textContent = e.message;

    } finally {
        clearInterval(analysisTimer);
        analyzeBtn.classList.remove('analyzing');
        busy = false;

        analyzeBtn.textContent =
            'Analyze Requirements';

        syncButtons();
    }
});

// Copy project brief

$('copyBtn').addEventListener('click', () => {
    copy($('briefOutput').value);
});

// Sidebar navigation

document.querySelectorAll('nav a').forEach(a => {
    a.addEventListener('click', () => {
        document.querySelectorAll('nav a').forEach(x => {
            x.classList.remove('active');
        });

        a.classList.add('active');
    });
});

// One-Click Client Bridge

bridgeButton.addEventListener('click', async () => {
    if (
        busy ||
        activeBridge ||
        !analysis ||
        !list(analysis.questions).length
    ) {
        return;
    }

    busy = true;
    syncButtons();

    bridgeButton.textContent = 'Generating link...';

    try {
        const data = await api(
            '/api/create-bridge',
            {
                original_request:
                    analysis.original_request ??
                    requestInput.value,

                questions: analysis.questions,

                previous_requirements:
                    analysis.requirements,
                previous_conflicts:
                    analysis.conflicts || []
            }
        );

        activeBridge = {
            ...data,

            initialScore:
                analysis.metrics.readiness,

            client_link:
                location.origin +
                '/client/' +
                encodeURIComponent(data.bridge_id)
        };

        renderBridge(activeBridge);

        poll(activeBridge, generation);

    } catch (e) {
        bridgeDetails.textContent = e.message;

    } finally {
        busy = false;

        bridgeButton.textContent =
            'Generate Client Link';

        syncButtons();
    }
});

// Display client link

function renderBridge(b) {
    bridgeDetails.replaceChildren();

    const status = el(
        'p',
        'Waiting for client responses'
    );

    status.id = 'bridgeStatus';
    status.style.color = '#92400e';

    const field = el('input');

    field.value = b.client_link;
    field.readOnly = true;

    field.style.cssText =
        'width:100%;padding:12px;background:#eff6ff;' +
        'color:#1d4ed8;border:1px solid #bfdbfe;' +
        'border-radius:8px;margin:12px 0';

    const open = el('a', 'Open Questionnaire');

    open.href = b.client_link;
    open.target = '_blank';
    open.rel = 'noopener noreferrer';

    open.style.cssText =
        'display:inline-block;color:#2563eb;margin:15px';

    const answers = el('div');

    answers.id = 'bridgeAnswers';

    bridgeDetails.append(
        status,
        field,
        button(
            'Copy Client Link',
            () => copy(b.client_link)
        ),
        open,
        answers
    );
}

// Automatic client response synchronization

async function poll(b, g) {
    if (
        activeBridge !== b ||
        generation !== g
    ) {
        return;
    }

    try {
        const data = await api(
            `/api/bridge/${encodeURIComponent(b.bridge_id)}/status`,
            undefined,
            b.owner_token
        );

        if (
            activeBridge !== b ||
            generation !== g
        ) {
            return;
        }

        if (data.status === 'Completed') {
            const status = $('bridgeStatus');

            status.textContent =
                'Client responses received';

            status.style.color = '#047857';

            displayAnswers(list(data.answers));

            await reanalyze(b, g);

            return;
        }

        $('bridgeStatus').textContent =
            'Waiting for client responses';

    } catch (e) {
        if (
            activeBridge !== b ||
            generation !== g
        ) {
            return;
        }

        $('bridgeStatus').textContent =
            'Connection issue. Retrying status check...';
    }

    if (
        activeBridge === b &&
        generation === g
    ) {
        timer = setTimeout(
            () => poll(b, g),
            5000
        );
    }
}

// Display client answers

function displayAnswers(answers) {
    const area = $('bridgeAnswers');

    area.replaceChildren(
        el('h3', 'Client Clarifications')
    );

    answers.forEach(r => {
        const c = el(
            'div',
            null,
            'result-card'
        );

        const a = el('p', r.answer);

        const uncertain =
            /^(not sure|unsure|i don.t know|i do not know|to be confirmed|unknown|tbd|undecided)/i
                .test(String(r.answer).trim());

        a.style.color = uncertain
            ? '#92400e'
            : '#047857';

        c.append(
            el('strong', r.question),
            a
        );

        area.appendChild(c);
    });
}

// Intelligent Re-analysis

async function reanalyze(b, g) {
    if (
        activeBridge !== b ||
        generation !== g
    ) {
        return;
    }

    if (busy) {
        timer = setTimeout(
            () => reanalyze(b, g),
            500
        );

        return;
    }

    busy = true;
    syncButtons();

    const status = $('bridgeStatus');

    status.textContent =
        'Client responses received. Re-analyzing...';

    statusText.textContent =
        'Updating requirements using client clarifications...';

    try {
        const result = await api(
            '/api/analyze',
            {
                bridge_id: b.bridge_id
            },
            b.owner_token
        );

        if (
            activeBridge !== b ||
            generation !== g
        ) {
            return;
        }

        renderResults(result);

        analysis = result;
        showProjectHistory(result.project);

        const delta =
            Number(result.metrics.readiness) -
            Number(b.initialScore);

        comparison.textContent =
            `Before: ${b.initialScore}% | ` +
            `After: ${result.metrics.readiness}% | ` +
            `Change: ${delta >= 0 ? '+' : ''}${delta} percentage points`;

        status.textContent =
            'Client responses incorporated. Re-analysis complete.';

        status.style.color = '#047857';

        statusText.textContent =
            'Intelligent re-analysis completed successfully.';

        activeBridge = null;
        clearTimeout(timer);
        timer = null;

    } catch (e) {
        if (
            activeBridge !== b ||
            generation !== g
        ) {
            return;
        }

        status.textContent =
            'Re-analysis failed: ' + e.message;

        status.style.color = '#92400e';

        statusText.textContent =
            'Original analysis retained. Retry re-analysis in Client Bridge.';

        const retry = button(
            'Retry Re-analysis',
            () => {
                retry.remove();
                reanalyze(b, g);
            }
        );

        bridgeDetails.appendChild(retry);

    } finally {
        busy = false;
        syncButtons();
    }
}

statusText.textContent =
    'Ready to analyze your project request.';

syncButtons();