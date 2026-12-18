'use strict';

async function submitReview(type, id, decision) {
    if (!analysis || !analysis.project || busy) return;

    const project = analysis.project;

    busy = true;
    syncButtons();

    statusText.textContent = 'Saving review decision...';

    try {
        const response = await fetch(
            '/api/projects/' +
            encodeURIComponent(project.project_id) +
            '/review',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Project-Token': project.access_token
                },
                body: JSON.stringify({
                    type: type,
                    id: id,
                    decision: decision,
                    version: project.version
                }),
                signal: AbortSignal.timeout(30000)
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || 'Review failed'
            );
        }

        analysis = result;
        renderResults(analysis);
        await showProjectHistory(analysis.project);

        statusText.textContent =
            'Review saved successfully.';

    } catch (error) {
        statusText.textContent = error.message;

    } finally {
        busy = false;
        syncButtons();
    }
}


function addReviewControls(card, item, type) {
    if (!item.id) return;

    const controls = el('div');

    controls.style.cssText =
        'display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;';

    card.append(
        el('p', 'Review: ' +
            (item.review_status || 'Pending'))
    );

    const canApprove = type === 'conflict'
        ? item.resolution_verified === true &&
          item.status !== 'Resolved'
        : item.status === 'Confirmed' &&
          item.review_status !== 'Approved';

    if (canApprove) {
        const approve = button(
            type === 'conflict'
                ? 'Approve Resolution'
                : 'Approve Requirement',
            () => submitReview(type, item.id, 'approve')
        );

        approve.style.cssText =
            'background:#059669;color:white;padding:10px 16px;border-radius:8px;';

        controls.append(approve);
    }

    if (item.review_status !== 'Rejected') {
        const reject = button(
            'Reject / Needs Clarification',
            () => submitReview(type, item.id, 'reject')
        );

        reject.style.cssText =
            'background:#991b1b;color:white;padding:10px 16px;border-radius:8px;';

        controls.append(reject);
    }

    card.append(controls);
}
function renderApprovalGate(data) {
    const panel = $('approvalDetails');

    if (!panel) return;

    panel.replaceChildren();

    const metrics = data.metrics || {};
    const requirements = list(data.requirements);

    const pending = requirements.filter(
        r => r.review_status !== 'Approved'
    ).length;

    const blockers = [...list(metrics.blockers)];

    if (metrics.unclear || metrics.missing) {
        blockers.push('Unresolved requirements remain');
    }

    if (list(data.questions).length) {
        blockers.push('Outstanding clarification questions');
    }

    if (pending) {
        blockers.push(
            pending + ' requirements need human approval'
        );
    }

    if (data.final_approved && !blockers.length) {
        panel.append(
            el('h3', 'Project Approved'),
            el('p', 'All approval checks passed.')
        );

        panel.style.color = '#34d399';
        return;
    }

    panel.style.color = '';

    panel.append(
        el('h3', blockers.length
            ? 'Approval Blocked'
            : 'Ready for Final Approval')
    );

    for (const reason of blockers) {
        panel.append(el('p', '• ' + reason));
    }

    panel.append(
        el('p',
            'Requirements approved: ' +
            (requirements.length - pending) +
            ' / ' + requirements.length)
    );

    const approve = button(
        'Approve Final Project',
        () => submitReview('final', null, 'approve')
    );

    approve.disabled =
        blockers.length > 0 || !data.project;

    approve.style.cssText =
        'margin-top:16px;padding:12px 18px;' +
        'border-radius:10px;background:#059669;' +
        'color:white;';

    if (approve.disabled) {
        approve.style.opacity = '0.45';
        approve.style.cursor = 'not-allowed';
    }

    panel.append(approve);
}